import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface R2Config {
  id?: number
  name: string
  access_key: string
  secret_key: string
  region: string
  endpoint: string
  public_domain: string
  bucket: string
  created_at?: string
}

export interface R2Object {
  Key: string
  LastModified: string
  Size: number
  ETag: string
}

export interface R2Folder {
  Prefix: string
}

export interface UploadProgress {
  total: number
  completed: number
  currentFile: string
  status: 'uploading' | 'completed' | 'error'
  logs: string[]
}

export interface DeleteProgress {
  total: number
  completed: number
  currentItem: string
  status: 'deleting' | 'completed' | 'error'
  logs: string[]
}

export const useR2Store = defineStore('r2', () => {
  const configs = ref<R2Config[]>([])
  const currentConfig = ref<R2Config | null>(null)
  const buckets = ref<any[]>([])
  const currentBucket = ref<string>('')
  const objects = ref<R2Object[]>([])
  const folders = ref<R2Folder[]>([])
  const currentPrefix = ref<string>('')
  const loading = ref(false)
  const error = ref<string>('')
  const uploadProgress = ref<UploadProgress | null>(null)
  const deleteProgress = ref<DeleteProgress | null>(null)
  const autoConnected = ref(false)

  const isConnected = computed(() => currentConfig.value !== null)

  async function loadConfigs() {
    try {
      const result = await (window as any).electronAPI.getConfigs()
      if (result.success) {
        configs.value = result.configs
        
        // Try to restore previous connection if not already auto-connected
        if (!autoConnected.value) {
          await tryRestoreConnection()
        }
      } else {
        error.value = result.error
      }
    } catch (err) {
      error.value = (err as Error).message
    }
  }

  async function tryRestoreConnection() {
    try {
      // Get the last used connection from localStorage or electron store
      const lastConnectionResult = await (window as any).electronAPI.getLastConnection()
      
      if (lastConnectionResult.success && lastConnectionResult.config) {
        console.log('[STORE] Attempting to restore last connection:', lastConnectionResult.config.name)
        
        // Find the config in our current configs
        const savedConfig = configs.value.find(c => c.id === lastConnectionResult.config.id)
        if (savedConfig) {
          const result = await connectWithConfig(savedConfig, false) // silent connection attempt
          if (result.success) {
            console.log('[STORE] Successfully restored connection to:', savedConfig.name)
            autoConnected.value = true
            
            // If a bucket was previously selected, restore it
            if (lastConnectionResult.bucket) {
              await loadObjects(lastConnectionResult.bucket, lastConnectionResult.prefix || '')
            }
          } else {
            console.log('[STORE] Failed to restore connection:', result.error)
          }
        }
      }
    } catch (err) {
      console.log('[STORE] Error restoring connection:', err)
      // Silently fail - this is optional functionality
    }
  }

  async function saveConnectionState() {
    try {
      if (currentConfig.value) {
        await (window as any).electronAPI.saveLastConnection({
          config: {
            id: currentConfig.value.id,
            name: currentConfig.value.name
          },
          bucket: currentBucket.value,
          prefix: currentPrefix.value
        })
      }
    } catch (err) {
      console.log('[STORE] Error saving connection state:', err)
      // Silently fail - this is optional functionality
    }
  }

  async function saveConfig(config: R2Config) {
    try {
      loading.value = true
      
      // Convert to plain object to avoid serialization issues
      const plainConfig = {
        name: config.name,
        access_key: config.access_key,
        secret_key: config.secret_key,
        region: config.region,
        endpoint: config.endpoint,
        public_domain: config.public_domain,
        bucket: config.bucket,
        id: config.id,
        created_at: config.created_at
      }
      
      const result = await (window as any).electronAPI.saveConfig(plainConfig)
      if (result.success) {
        await loadConfigs()
        return result
      } else {
        error.value = result.error
        return result
      }
    } catch (err) {
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function deleteConfig(id: number) {
    try {
      loading.value = true
      const result = await (window as any).electronAPI.deleteConfig(id)
      if (result.success) {
        await loadConfigs()
        if (currentConfig.value?.id === id) {
          currentConfig.value = null
        }
      } else {
        error.value = result.error
      }
      return result
    } catch (err) {
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function testConnection(config: R2Config) {
    console.log('[FRONTEND] testConnection called with:', config)
    try {
      loading.value = true
      
      // Convert to plain object to avoid serialization issues
      const plainConfig = {
        name: config.name,
        access_key: config.access_key,
        secret_key: config.secret_key,
        region: config.region,
        endpoint: config.endpoint,
        public_domain: config.public_domain,
        bucket: config.bucket,
        id: config.id,
        created_at: config.created_at
      }
      
      console.log('[FRONTEND] serialized config:', plainConfig)
      console.log('[FRONTEND] calling electronAPI.testConnection...')
      
      const result = await (window as any).electronAPI.testConnection(plainConfig)
      console.log('[FRONTEND] testConnection result:', result)
      if (!result.success) {
        error.value = result.error
      }
      return result
    } catch (err) {
      console.error('[FRONTEND] testConnection error:', err)
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function connectWithConfig(config: R2Config, showErrors = true) {
    try {
      loading.value = true
      
      // Convert to plain object to avoid serialization issues
      const plainConfig = {
        name: config.name,
        access_key: config.access_key,
        secret_key: config.secret_key,
        region: config.region,
        endpoint: config.endpoint,
        public_domain: config.public_domain,
        bucket: config.bucket,
        id: config.id,
        created_at: config.created_at
      }
      
      const result = await testConnection(plainConfig)
      if (result.success) {
        currentConfig.value = plainConfig
        await loadBuckets()
        
        // Save connection state for future restoration
        await saveConnectionState()
      } else if (showErrors) {
        error.value = result.error
      }
      return result
    } catch (err) {
      const errorMsg = (err as Error).message
      if (showErrors) {
        error.value = errorMsg
      }
      return { success: false, error: errorMsg }
    } finally {
      loading.value = false
    }
  }

  async function loadBuckets() {
    try {
      loading.value = true
      const result = await (window as any).electronAPI.listBuckets()
      if (result.success) {
        buckets.value = result.buckets
      } else {
        // Check if this is a permission error
        if (result.error && result.error.includes('Access denied')) {
          console.warn('ListBuckets permission denied, using configured bucket instead')
          // If we can't list buckets, use the configured bucket
          if (currentConfig.value?.bucket) {
            buckets.value = [{ Name: currentConfig.value.bucket, CreationDate: new Date().toISOString() }]
            return { success: true, buckets: buckets.value }
          }
        }
        error.value = result.error
      }
      return result
    } catch (err) {
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function loadObjects(bucketName: string, prefix: string = '') {
    try {
      loading.value = true
      currentBucket.value = bucketName
      currentPrefix.value = prefix
      
      const result = await (window as any).electronAPI.listObjects(bucketName, prefix)
      if (result.success) {
        objects.value = result.objects || []
        folders.value = result.folders || []
        
        // Save current navigation state
        await saveConnectionState()
      } else {
        error.value = result.error
      }
      return result
    } catch (err) {
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function uploadFiles(files: string[]) {
    try {
      loading.value = true
      uploadProgress.value = {
        total: files.length,
        completed: 0,
        currentFile: '',
        status: 'uploading',
        logs: [`开始上传 ${files.length} 个文件...`]
      }
      
      const results = []
      
      for (let i = 0; i < files.length; i++) {
        const filePath = files[i]
        const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || 'unknown'
        const key = currentPrefix.value ? `${currentPrefix.value}${fileName}` : fileName
        
        uploadProgress.value.currentFile = fileName
        uploadProgress.value.logs.push(`正在上传: ${fileName}`)
        
        const result = await (window as any).electronAPI.uploadFile(currentBucket.value, key, filePath)
        results.push(result)
        
        if (result.success) {
          uploadProgress.value.completed++
          uploadProgress.value.logs.push(`✅ ${fileName} 上传成功`)
        } else {
          uploadProgress.value.logs.push(`❌ ${fileName} 上传失败: ${result.error}`)
        }
      }
      
      const allSuccess = results.every(r => r.success)
      uploadProgress.value.status = allSuccess ? 'completed' : 'error'
      uploadProgress.value.logs.push(allSuccess ? '✅ 所有文件上传完成' : '❌ 部分文件上传失败')
      
      if (allSuccess) {
        await loadObjects(currentBucket.value, currentPrefix.value)
      } else {
        error.value = 'Some files failed to upload'
      }
      
      // 3秒后清除进度信息
      setTimeout(() => {
        uploadProgress.value = null
      }, 3000)
      
      return { success: allSuccess }
    } catch (err) {
      if (uploadProgress.value) {
        uploadProgress.value.status = 'error'
        uploadProgress.value.logs.push(`❌ 上传错误: ${(err as Error).message}`)
      }
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function uploadFolder(folderPath: string) {
    try {
      loading.value = true
      uploadProgress.value = {
        total: 0,
        completed: 0,
        currentFile: '正在扫描文件夹...',
        status: 'uploading',
        logs: [`开始上传文件夹: ${folderPath.split('/').pop() || folderPath.split('\\').pop()}`]
      }
      
      // Listen for progress updates from main process
      const progressHandler = (event: any, progress: any) => {
        if (uploadProgress.value) {
          uploadProgress.value.total = progress.total
          uploadProgress.value.completed = progress.completed
          uploadProgress.value.currentFile = progress.currentFile || ''
          uploadProgress.value.status = progress.status
          
          if (progress.currentFile) {
            uploadProgress.value.logs.push(`正在上传: ${progress.currentFile}`)
          }
        }
      }
      
      // Add event listener
      ;(window as any).electronAPI.onUploadProgress(progressHandler)
      
      const result = await (window as any).electronAPI.uploadFolder(
        currentBucket.value,
        folderPath,
        currentPrefix.value
      )
      
      // Remove event listener
      ;(window as any).electronAPI.removeUploadProgressListener(progressHandler)
      
      if (uploadProgress.value) {
        if (result.success) {
          uploadProgress.value.status = 'completed'
          uploadProgress.value.logs.push(`✅ 文件夹上传完成! 成功上传 ${result.uploaded}/${result.total} 个文件`)
        } else {
          uploadProgress.value.status = 'error'
          uploadProgress.value.logs.push(`❌ 文件夹上传失败: ${result.error}`)
        }
      }
      
      if (result.success) {
        await loadObjects(currentBucket.value, currentPrefix.value)
      } else {
        error.value = result.error
      }
      
      // 3秒后清除进度信息
      setTimeout(() => {
        uploadProgress.value = null
      }, 3000)
      
      return result
    } catch (err) {
      if (uploadProgress.value) {
        uploadProgress.value.status = 'error'
        uploadProgress.value.logs.push(`❌ 上传错误: ${(err as Error).message}`)
      }
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function deleteObject(key: string) {
    try {
      loading.value = true
      
      // Show single file deletion progress
      deleteProgress.value = {
        total: 1,
        completed: 0,
        currentItem: key.split('/').pop() || key,
        status: 'deleting',
        logs: [`正在删除文件: ${key.split('/').pop() || key}`]
      }
      
      const result = await (window as any).electronAPI.deleteObject(currentBucket.value, key)
      
      if (result.success) {
        deleteProgress.value.completed = 1
        deleteProgress.value.status = 'completed'
        deleteProgress.value.logs.push(`✅ 文件删除成功`)
        
        await loadObjects(currentBucket.value, currentPrefix.value)
      } else {
        deleteProgress.value.status = 'error'
        deleteProgress.value.logs.push(`❌ 删除失败: ${result.error}`)
        error.value = result.error
      }
      
      // Clear progress after 2 seconds
      setTimeout(() => {
        deleteProgress.value = null
      }, 2000)
      
      return result
    } catch (err) {
      if (deleteProgress.value) {
        deleteProgress.value.status = 'error'
        deleteProgress.value.logs.push(`❌ 删除错误: ${(err as Error).message}`)
      }
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  async function deleteFolder(prefix: string) {
    try {
      loading.value = true
      
      const folderName = prefix.split('/').filter(p => p).pop() || prefix
      
      // Initialize delete progress
      deleteProgress.value = {
        total: 0,
        completed: 0,
        currentItem: `正在扫描文件夹: ${folderName}`,
        status: 'deleting',
        logs: [`开始删除文件夹: ${folderName}`]
      }
      
      // Set up progress listener
      const progressHandler = (event: any, progress: any) => {
        if (deleteProgress.value) {
          deleteProgress.value.total = progress.total
          deleteProgress.value.completed = progress.completed
          deleteProgress.value.currentItem = progress.currentItem
          deleteProgress.value.status = progress.status
          
          if (progress.log) {
            deleteProgress.value.logs.push(progress.log)
          }
        }
      }
      
      // Add event listener
      ;(window as any).electronAPI.onDeleteProgress(progressHandler)
      
      const result = await (window as any).electronAPI.deleteFolder(currentBucket.value, prefix)
      
      // Remove event listener
      ;(window as any).electronAPI.removeDeleteProgressListener(progressHandler)
      
      if (deleteProgress.value) {
        if (result.success) {
          deleteProgress.value.status = 'completed'
          deleteProgress.value.logs.push(`✅ 文件夹删除完成! 共删除 ${result.deletedCount || 0} 个文件`)
        } else {
          deleteProgress.value.status = 'error'
          deleteProgress.value.logs.push(`❌ 文件夹删除失败: ${result.error}`)
        }
      }
      
      if (result.success) {
        await loadObjects(currentBucket.value, currentPrefix.value)
      } else {
        error.value = result.error
      }
      
      // Clear progress after 3 seconds
      setTimeout(() => {
        deleteProgress.value = null
      }, 3000)
      
      return result
    } catch (err) {
      if (deleteProgress.value) {
        deleteProgress.value.status = 'error'
        deleteProgress.value.logs.push(`❌ 删除错误: ${(err as Error).message}`)
      }
      error.value = (err as Error).message
      return { success: false, error: (err as Error).message }
    } finally {
      loading.value = false
    }
  }

  function clearError() {
    error.value = ''
  }

  function navigateToFolder(folderPrefix: string) {
    loadObjects(currentBucket.value, folderPrefix)
  }

  function navigateUp() {
    const parts = currentPrefix.value.split('/').filter(p => p)
    if (parts.length > 0) {
      parts.pop()
      const newPrefix = parts.length > 0 ? parts.join('/') + '/' : ''
      loadObjects(currentBucket.value, newPrefix)
    }
  }

  return {
    configs,
    currentConfig,
    buckets,
    currentBucket,
    objects,
    folders,
    currentPrefix,
    loading,
    error,
    uploadProgress,
    deleteProgress,
    autoConnected,
    isConnected,
    loadConfigs,
    saveConfig,
    deleteConfig,
    testConnection,
    connectWithConfig,
    loadBuckets,
    loadObjects,
    uploadFiles,
    uploadFolder,
    deleteObject,
    deleteFolder,
    clearError,
    navigateToFolder,
    navigateUp,
    saveConnectionState
  }
})