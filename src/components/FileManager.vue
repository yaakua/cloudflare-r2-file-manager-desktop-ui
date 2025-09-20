<template>
  <div class="w-full min-h-screen bg-gray-50">
    <!-- Header Toolbar -->
    <div class="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <!-- Breadcrumb -->
        <div class="flex items-center gap-3">
          <button 
            @click="r2Store.navigateUp()" 
            :disabled="!r2Store.currentPrefix"
            class="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            ← 返回上级
          </button>
          <span class="text-sm text-gray-600 bg-gray-100 px-3 py-2 rounded-md font-mono">
            / {{ r2Store.currentBucket }} / {{ r2Store.currentPrefix }}
          </span>
        </div>
        
        <!-- Actions -->
        <div class="flex flex-wrap gap-2">
          <button 
            @click="selectAndUploadFiles" 
            :disabled="r2Store.loading"
            class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            上传文件
          </button>
          <button 
            @click="selectAndUploadFolder" 
            :disabled="r2Store.loading"
            class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            上传文件夹
          </button>
          <button 
            @click="refreshObjects" 
            :disabled="r2Store.loading"
            class="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            刷新
          </button>
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div class="max-w-none mx-auto px-6 py-6">
      <!-- Selection tools -->
      <div v-if="r2Store.objects.length > 0 || r2Store.folders.length > 0" class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div class="flex flex-wrap gap-2">
            <button 
              @click="selectAll" 
              class="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
              全选
            </button>
            <button 
              @click="clearSelection" 
              :disabled="selectedItems.length === 0"
              class="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              取消选择
            </button>
            <button 
              @click="deleteBatch" 
              :disabled="selectedItems.length === 0"
              class="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              删除选中 ({{ selectedItems.length }})
            </button>
          </div>
          <div v-if="selectedItems.length > 0" class="text-sm text-blue-700 font-medium">
            已选择 {{ selectedItems.length }} 项
          </div>
        </div>
      </div>

      <!-- Bucket Selector -->
      <div v-if="r2Store.buckets.length > 0" class="mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">选择存储桶:</label>
        <select 
          v-model="selectedBucket" 
          @change="changeBucket"
          class="block w-full max-w-sm px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
          <option value="">请选择存储桶</option>
          <option v-for="bucket in r2Store.buckets" :key="bucket.Name" :value="bucket.Name">
            {{ bucket.Name }}
          </option>
        </select>
      </div>

      <!-- Loading State -->
      <div v-if="r2Store.loading && !r2Store.uploadProgress && !r2Store.deleteProgress" class="flex items-center justify-center py-12">
        <div class="flex items-center space-x-2 text-gray-600">
          <svg class="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>加载中...</span>
        </div>
      </div>

      <!-- Upload Progress -->
      <div v-if="r2Store.uploadProgress" class="bg-white border border-blue-200 rounded-lg p-6 mb-6 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <h4 class="text-lg font-medium text-gray-900">
            {{ r2Store.uploadProgress.status === 'uploading' ? '正在上传' : 
               r2Store.uploadProgress.status === 'completed' ? '上传完成' : '上传失败' }}
          </h4>
          <div class="text-sm font-medium text-gray-600">
            {{ r2Store.uploadProgress.completed }} / {{ r2Store.uploadProgress.total }} 文件
          </div>
        </div>
        
        <div class="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            class="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
            :style="{ width: r2Store.uploadProgress.total > 0 ? 
              (r2Store.uploadProgress.completed / r2Store.uploadProgress.total * 100) + '%' : '0%' }">
          </div>
        </div>
        
        <div v-if="r2Store.uploadProgress.currentFile" class="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-md mb-4 font-mono">
          当前文件: {{ r2Store.uploadProgress.currentFile }}
        </div>
        
        <div class="max-h-32 overflow-y-auto bg-gray-50 rounded-md p-3">
          <div v-for="(log, index) in r2Store.uploadProgress.logs.slice(-5)" 
               :key="index" class="text-sm text-gray-700 mb-1 last:mb-0 font-mono">
            {{ log }}
          </div>
        </div>
      </div>

      <!-- Delete Progress -->
      <div v-if="r2Store.deleteProgress" class="bg-white border border-red-200 rounded-lg p-6 mb-6 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <h4 class="text-lg font-medium text-gray-900">
            {{ r2Store.deleteProgress.status === 'deleting' ? '正在删除' : 
               r2Store.deleteProgress.status === 'completed' ? '删除完成' : '删除失败' }}
          </h4>
          <div class="text-sm font-medium text-gray-600">
            {{ r2Store.deleteProgress.completed }} / {{ r2Store.deleteProgress.total }} 项
          </div>
        </div>
        
        <div class="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            class="bg-red-600 h-2 rounded-full transition-all duration-300 ease-out"
            :style="{ width: r2Store.deleteProgress.total > 0 ? 
              (r2Store.deleteProgress.completed / r2Store.deleteProgress.total * 100) + '%' : '0%' }">
          </div>
        </div>
        
        <div v-if="r2Store.deleteProgress.currentItem" class="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-md mb-4 font-mono">
          当前项目: {{ r2Store.deleteProgress.currentItem }}
        </div>
        
        <div class="max-h-32 overflow-y-auto bg-gray-50 rounded-md p-3">
          <div v-for="(log, index) in r2Store.deleteProgress.logs.slice(-5)" 
               :key="index" class="text-sm text-gray-700 mb-1 last:mb-0 font-mono">
            {{ log }}
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else-if="!r2Store.currentBucket" class="text-center py-12">
        <div class="text-gray-500 text-lg">
          请选择一个存储桶开始管理文件
        </div>
      </div>

      <!-- File List -->
      <div v-else class="space-y-6">
        <!-- Folders -->
        <div v-if="r2Store.folders.length > 0">
          <h4 class="text-lg font-medium text-gray-900 mb-4">文件夹</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            <div v-for="folder in r2Store.folders" :key="folder.Prefix" 
                 class="relative bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                 :class="{ 'ring-2 ring-blue-500 border-blue-500 bg-blue-50': isSelected('folder:' + folder.Prefix) }"
                 @click="handleItemClick($event, 'folder:' + folder.Prefix, () => enterFolder(folder.Prefix))">
              <div class="absolute top-3 left-3">
                <input type="checkbox" 
                       :checked="isSelected('folder:' + folder.Prefix)"
                       @click.stop
                       @change="toggleSelection('folder:' + folder.Prefix)"
                       class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded">
              </div>
              <div class="flex items-center space-x-3 ml-6">
                <div class="text-2xl">📁</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium text-gray-900 truncate">{{ getFolderName(folder.Prefix) }}</div>
                  <div class="text-xs text-gray-500">文件夹</div>
                </div>
              </div>
              <div class="mt-3 flex justify-end">
                <button @click.stop="deleteFolder(folder.Prefix)" 
                        class="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 border border-transparent rounded hover:bg-red-200 transition-colors">
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Files -->
        <div v-if="r2Store.objects.length > 0">
          <h4 class="text-lg font-medium text-gray-900 mb-4">文件</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            <div v-for="object in r2Store.objects" :key="object.Key" 
                 class="relative bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all"
                 :class="{ 'ring-2 ring-blue-500 border-blue-500 bg-blue-50': isSelected('file:' + object.Key) }"
                 @click="handleItemClick($event, 'file:' + object.Key)">
              <div class="absolute top-3 left-3">
                <input type="checkbox" 
                       :checked="isSelected('file:' + object.Key)"
                       @click.stop
                       @change="toggleSelection('file:' + object.Key)"
                       class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded">
              </div>
              <div class="flex items-start space-x-3 ml-6">
                <div class="text-2xl flex-shrink-0">📄</div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium text-gray-900 break-words">{{ getFileName(object.Key) }}</div>
                  <div class="text-xs text-gray-500 mt-1">
                    {{ formatFileSize(object.Size) }} | {{ formatDate(object.LastModified) }}
                  </div>
                </div>
              </div>
              <div class="mt-3 flex justify-end space-x-2">
                <button @click.stop="downloadFile(object)" 
                        class="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 border border-transparent rounded hover:bg-gray-200 transition-colors">
                  下载
                </button>
                <button @click.stop="deleteFile(object.Key)" 
                        class="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 border border-transparent rounded hover:bg-red-200 transition-colors">
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty state -->
        <div v-if="r2Store.folders.length === 0 && r2Store.objects.length === 0" class="text-center py-12">
          <div class="text-gray-500 text-lg">
            此位置没有文件或文件夹
          </div>
        </div>
      </div>
    </div>

    <!-- Error Display -->
    <div v-if="r2Store.error" class="fixed bottom-4 right-4 max-w-sm bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg">
      <div class="flex items-center justify-between">
        <span class="text-sm">{{ r2Store.error }}</span>
        <button @click="r2Store.clearError()" class="ml-2 text-red-700 hover:text-red-900">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useR2Store, type R2Object } from '../stores/r2'

const r2Store = useR2Store()
const selectedBucket = ref('')
const selectedItems = ref<string[]>([])

onMounted(() => {
  if (r2Store.buckets.length > 0 && r2Store.currentConfig?.bucket) {
    selectedBucket.value = r2Store.currentConfig.bucket
    changeBucket()
  }
})

function changeBucket() {
  if (selectedBucket.value) {
    r2Store.loadObjects(selectedBucket.value, '')
    clearSelection() // Clear selection when changing bucket
  }
}

function refreshObjects() {
  if (r2Store.currentBucket) {
    r2Store.loadObjects(r2Store.currentBucket, r2Store.currentPrefix)
    clearSelection() // Clear selection when refreshing
  }
}

function enterFolder(prefix: string) {
  r2Store.navigateToFolder(prefix)
  clearSelection() // Clear selection when navigating
}

function getFolderName(prefix: string) {
  const parts = prefix.split('/').filter(p => p)
  return parts[parts.length - 1] || prefix
}

function getFileName(key: string) {
  return key.split('/').pop() || key
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString()
}

async function selectAndUploadFiles() {
  const result = await (window as any).electronAPI.selectFiles()
  if (result.success && result.paths) {
    await r2Store.uploadFiles(result.paths)
  }
}

async function selectAndUploadFolder() {
  const result = await (window as any).electronAPI.selectFolder()
  if (result.success && result.path) {
    await r2Store.uploadFolder(result.path)
  }
}

async function deleteFile(key: string) {
  if (confirm(`确定要删除文件 "${getFileName(key)}" 吗？`)) {
    await r2Store.deleteObject(key)
  }
}

function downloadFile(object: R2Object) {
  if (r2Store.currentConfig?.public_domain) {
    const url = `${r2Store.currentConfig.public_domain}/${object.Key}`
    window.open(url, '_blank')
  } else {
    alert('需要配置公共域名才能下载文件')
  }
}

// Selection functions
function isSelected(itemId: string): boolean {
  return selectedItems.value.includes(itemId)
}

function toggleSelection(itemId: string) {
  const index = selectedItems.value.indexOf(itemId)
  if (index >= 0) {
    selectedItems.value.splice(index, 1)
  } else {
    selectedItems.value.push(itemId)
  }
}

function selectAll() {
  selectedItems.value = []
  // Add all folders
  r2Store.folders.forEach(folder => {
    selectedItems.value.push('folder:' + folder.Prefix)
  })
  // Add all files
  r2Store.objects.forEach(object => {
    selectedItems.value.push('file:' + object.Key)
  })
}

function clearSelection() {
  selectedItems.value = []
}

function handleItemClick(event: Event, itemId: string, action?: () => void) {
  if (event.ctrlKey || event.metaKey) {
    // Multi-select mode
    toggleSelection(itemId)
  } else if (action) {
    // Single click action (for folders)
    action()
  }
}

async function deleteBatch() {
  if (selectedItems.value.length === 0) return
  
  const fileCount = selectedItems.value.filter(id => id.startsWith('file:')).length
  const folderCount = selectedItems.value.filter(id => id.startsWith('folder:')).length
  
  let confirmMsg = '确定要删除选中的 '
  if (fileCount > 0) confirmMsg += `${fileCount} 个文件`
  if (folderCount > 0) {
    if (fileCount > 0) confirmMsg += ' 和 '
    confirmMsg += `${folderCount} 个文件夹（包含其中的所有文件）`
  }
  confirmMsg += ' 吗？'
  
  if (!confirm(confirmMsg)) return
  
  // Initialize batch deletion progress
  r2Store.deleteProgress = {
    total: selectedItems.value.length,
    completed: 0,
    currentItem: '',
    status: 'deleting',
    logs: [`开始批量删除 ${selectedItems.value.length} 项...`]
  }
  
  for (let i = 0; i < selectedItems.value.length; i++) {
    const itemId = selectedItems.value[i]
    
    if (itemId.startsWith('file:')) {
      const key = itemId.substring(5)
      const fileName = key.split('/').pop() || key
      
      r2Store.deleteProgress.currentItem = fileName
      r2Store.deleteProgress.logs.push(`正在删除文件: ${fileName}`)
      
      const result = await (window as any).electronAPI.deleteObject(r2Store.currentBucket, key)
      if (result.success) {
        r2Store.deleteProgress.logs.push(`✅ ${fileName} 删除成功`)
      } else {
        r2Store.deleteProgress.logs.push(`❌ ${fileName} 删除失败: ${result.error}`)
      }
    } else if (itemId.startsWith('folder:')) {
      const prefix = itemId.substring(7)
      const folderName = prefix.split('/').filter(p => p).pop() || prefix
      
      r2Store.deleteProgress.currentItem = folderName
      r2Store.deleteProgress.logs.push(`正在删除文件夹: ${folderName}`)
      
      const result = await (window as any).electronAPI.deleteFolder(r2Store.currentBucket, prefix)
      if (result.success) {
        r2Store.deleteProgress.logs.push(`✅ ${folderName} 删除成功 (${result.deletedCount || 0} 个文件)`)
      } else {
        r2Store.deleteProgress.logs.push(`❌ ${folderName} 删除失败: ${result.error}`)
      }
    }
    
    r2Store.deleteProgress.completed = i + 1
  }
  
  r2Store.deleteProgress.status = 'completed'
  r2Store.deleteProgress.logs.push(`✅ 批量删除完成!`)
  
  // Refresh the file list
  await r2Store.loadObjects(r2Store.currentBucket, r2Store.currentPrefix)
  
  // Clear selection and progress after 3 seconds
  clearSelection()
  setTimeout(() => {
    r2Store.deleteProgress = null
  }, 3000)
}

async function deleteFolder(prefix: string) {
  const folderName = getFolderName(prefix)
  if (!confirm(`确定要删除文件夹 "${folderName}" 及其中的所有文件吗？`)) {
    return
  }
  
  await r2Store.deleteFolder(prefix)
}
</script>

<style scoped>
/* Custom styles for transitions and specific behaviors */
</style>