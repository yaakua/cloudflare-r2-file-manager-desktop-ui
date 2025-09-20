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

      <!-- Bucket Selector -->
      <div v-if="r2Store.buckets.length > 0" class="mb-4">
        <select 
          v-model="selectedBucket" 
          @change="changeBucket"
          class="block w-full max-w-sm px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
          <option value="">选择存储桶</option>
          <option v-for="bucket in r2Store.buckets" :key="bucket.Name" :value="bucket.Name">
            {{ bucket.Name }}
          </option>
        </select>
      </div>

      <!-- Compact Controls -->
      <div v-if="totalItems > 0" class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4 p-3 bg-gray-50 rounded-lg border">
        <!-- Left: Selection Controls + View Info -->
        <div class="flex flex-wrap items-center gap-2">
          <button 
            @click="selectAll" 
            class="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors">
            全选
          </button>
          <button 
            @click="clearSelection" 
            :disabled="selectedItems.length === 0"
            class="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            取消选择
          </button>
          <button 
            @click="deleteBatch" 
            :disabled="selectedItems.length === 0"
            class="inline-flex items-center px-2 py-1 text-xs font-medium text-white bg-red-600 border border-transparent rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            删除选中 ({{ selectedItems.length }})
          </button>
          <span class="text-xs text-gray-600 ml-2">
            共 {{ totalItems }} 项{{ selectedItems.length > 0 ? `，已选择 ${selectedItems.length} 项` : '' }}
          </span>
        </div>
        
        <!-- Right: Pagination Controls -->
        <div class="flex items-center gap-2">
          <div class="flex items-center space-x-1">
            <label class="text-xs text-gray-700">每页:</label>
            <select 
              v-model="itemsPerPage" 
              @change="changeItemsPerPage(itemsPerPage)"
              class="text-xs border border-gray-300 rounded px-1 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
          <div v-if="totalPages > 1" class="flex items-center space-x-1">
            <button 
              @click="prevPage" 
              :disabled="currentPage === 1"
              class="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
              ‹
            </button>
            <span class="text-xs text-gray-700 px-1">
              {{ currentPage }}/{{ totalPages }}
            </span>
            <button 
              @click="nextPage" 
              :disabled="currentPage === totalPages"
              class="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
              ›
            </button>
          </div>
        </div>
      </div>

      <!-- File List Table -->
      <div v-if="totalItems > 0" class="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th scope="col" class="w-12 px-6 py-3 text-left">
                  <input 
                    type="checkbox" 
                    :checked="selectedItems.length === totalItems && totalItems > 0"
                    :indeterminate="selectedItems.length > 0 && selectedItems.length < totalItems"
                    @change="selectedItems.length === totalItems ? clearSelection() : selectAll()"
                    class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded">
                </th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  名称
                </th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  类型
                </th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  大小
                </th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  修改时间
                </th>
                <th scope="col" class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="item in paginatedItems" :key="item.type === 'folder' ? 'folder:' + (item as any).Prefix : 'file:' + (item as any).Key"
                  class="hover:bg-gray-50 transition-colors"
                  :class="{ 'bg-blue-50': isSelected((item.type === 'folder' ? 'folder:' + (item as any).Prefix : 'file:' + (item as any).Key)) }"
                  @click="handleItemClick($event, (item.type === 'folder' ? 'folder:' + (item as any).Prefix : 'file:' + (item as any).Key), item.type === 'folder' ? () => enterFolder((item as any).Prefix) : undefined)">
                
                <!-- Checkbox -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <input 
                    type="checkbox" 
                    :checked="isSelected(item.type === 'folder' ? 'folder:' + (item as any).Prefix : 'file:' + (item as any).Key)"
                    @click.stop
                    @change="toggleSelection(item.type === 'folder' ? 'folder:' + (item as any).Prefix : 'file:' + (item as any).Key)"
                    class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded">
                </td>
                
                <!-- Name with Icon -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center space-x-3">
                    <div class="text-2xl flex-shrink-0">
                      {{ item.type === 'folder' ? '📁' : '📄' }}
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-sm font-medium text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors">
                        {{ item.type === 'folder' ? getFolderName((item as any).Prefix) : getFileName((item as any).Key) }}
                      </div>
                    </div>
                  </div>
                </td>
                
                <!-- Type -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                        :class="item.type === 'folder' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'">
                    {{ item.type === 'folder' ? '文件夹' : '文件' }}
                  </span>
                </td>
                
                <!-- Size -->
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ item.type === 'folder' ? '-' : formatFileSize((item as any).Size) }}
                </td>
                
                <!-- Last Modified -->
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ item.type === 'folder' ? '-' : formatDate((item as any).LastModified) }}
                </td>
                
                <!-- Actions -->
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div class="flex justify-end space-x-2">
                    <button v-if="item.type === 'file'" 
                            @click.stop="downloadFile(item as any)" 
                            class="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 border border-transparent rounded hover:bg-gray-200 transition-colors">
                      下载
                    </button>
                    <button @click.stop="item.type === 'folder' ? deleteFolder((item as any).Prefix) : deleteFile((item as any).Key)" 
                            class="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 border border-transparent rounded hover:bg-red-200 transition-colors">
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <!-- Pagination Footer -->
        <div v-if="totalPages > 1" class="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center text-sm text-gray-700">
              显示第 {{ (currentPage - 1) * itemsPerPage + 1 }} - {{ Math.min(currentPage * itemsPerPage, totalItems) }} 项，共 {{ totalItems }} 项
            </div>
            <div class="flex items-center space-x-2">
              <button 
                @click="goToPage(1)" 
                :disabled="currentPage === 1"
                class="px-2 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                首页
              </button>
              <button 
                @click="prevPage" 
                :disabled="currentPage === 1"
                class="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                上一页
              </button>
              
              <!-- Page numbers -->
              <div class="flex space-x-1">
                <button 
                  v-for="page in Math.min(5, totalPages)" 
                  :key="page"
                  v-show="page >= Math.max(1, currentPage - 2) && page <= Math.min(totalPages, currentPage + 2)"
                  @click="goToPage(page)"
                  :class="page === currentPage ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'"
                  class="px-3 py-1 text-sm border border-gray-300 rounded transition-colors">
                  {{ page }}
                </button>
              </div>
              
              <button 
                @click="nextPage" 
                :disabled="currentPage === totalPages"
                class="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                下一页
              </button>
              <button 
                @click="goToPage(totalPages)" 
                :disabled="currentPage === totalPages"
                class="px-2 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                尾页
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-else class="text-center py-12">
        <div class="text-gray-500 text-lg">
          此位置没有文件或文件夹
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
import { ref, onMounted, computed, watch } from 'vue'
import { useR2Store, type R2Object } from '../stores/r2'

const r2Store = useR2Store()
const selectedItems = ref<string[]>([])
const selectedBucket = ref('')

// Pagination state
const currentPage = ref(1)
const itemsPerPage = ref(20)
const showViewOptions = ref(false)

// Computed pagination for folders
const paginatedFolders = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return r2Store.folders.slice(start, end)
})

// Computed pagination for files
const paginatedFiles = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return r2Store.objects.slice(start, end)
})

// Total items and pages
const totalItems = computed(() => r2Store.folders.length + r2Store.objects.length)
const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value))

// Combined paginated items for unified pagination
const allItems = computed(() => [...r2Store.folders.map(f => ({...f, type: 'folder'})), ...r2Store.objects.map(o => ({...o, type: 'file'}))])
const paginatedItems = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return allItems.value.slice(start, end)
})

onMounted(() => {
  if (r2Store.buckets.length > 0 && r2Store.currentConfig?.bucket) {
    selectedBucket.value = r2Store.currentConfig.bucket
    changeBucket()
  }
})

// Watch for bucket changes and reset pagination
watch(() => r2Store.currentBucket, () => {
  clearSelection()
  currentPage.value = 1
})

function changeBucket() {
  if (selectedBucket.value) {
    r2Store.loadObjects(selectedBucket.value, '')
    clearSelection()
    currentPage.value = 1
  }
}


function refreshObjects() {
  if (r2Store.currentBucket) {
    r2Store.loadObjects(r2Store.currentBucket, r2Store.currentPrefix)
    clearSelection() // Clear selection when refreshing
    currentPage.value = 1 // Reset to first page
  }
}

function enterFolder(prefix: string) {
  r2Store.navigateToFolder(prefix)
  clearSelection() // Clear selection when navigating
  currentPage.value = 1 // Reset to first page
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

// Pagination functions
function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
  }
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

function changeItemsPerPage(newSize: number) {
  itemsPerPage.value = newSize
  currentPage.value = 1 // Reset to first page
}

function handleItemClick(event: MouseEvent, itemId: string, action?: () => void) {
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