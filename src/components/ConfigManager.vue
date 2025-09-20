<template>
  <div class="w-full min-h-screen bg-gray-50">
    <div class="max-w-6xl mx-auto px-6 py-8">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-4 sm:mb-0">R2 配置管理</h2>
        <div class="flex gap-3">
          <button 
            @click="createQuickConfig" 
            class="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
            快速配置
          </button>
          <button 
            @click="showAddForm = true" 
            class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors">
            添加配置
          </button>
        </div>
      </div>

      <!-- Add/Edit Config Form -->
      <div v-if="showAddForm" class="bg-white rounded-lg shadow-sm p-6 mb-8">
        <h3 class="text-lg font-medium text-gray-900 mb-6">{{ editingConfig ? '编辑配置' : '添加新配置' }}</h3>
        <form @submit.prevent="saveConfig" class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">配置名称:</label>
              <input 
                v-model="form.name" 
                type="text" 
                required 
                placeholder="例如: 我的R2配置"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Access Key:</label>
              <input 
                v-model="form.access_key" 
                type="text" 
                required
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Secret Key:</label>
              <input 
                v-model="form.secret_key" 
                type="password" 
                required
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">区域:</label>
              <input 
                v-model="form.region" 
                type="text" 
                placeholder="auto"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700 mb-2">端点 URL:</label>
              <input 
                v-model="form.endpoint" 
                type="text" 
                required 
                placeholder="https://xxx.r2.cloudflarestorage.com"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">公共域名:</label>
              <input 
                v-model="form.public_domain" 
                type="text" 
                placeholder="https://your-domain.com"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">默认存储桶:</label>
              <input 
                v-model="form.bucket" 
                type="text" 
                placeholder="my-bucket"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            </div>
          </div>
          <div class="flex flex-wrap gap-3 pt-4">
            <button 
              type="button" 
              @click="testConfig" 
              :disabled="r2Store.loading"
              class="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              测试连接
            </button>
            <button 
              type="submit" 
              :disabled="r2Store.loading"
              class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              保存配置
            </button>
            <button 
              type="button" 
              @click="cancelEdit"
              class="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
              取消
            </button>
          </div>
        </form>
      </div>

      <!-- Config List -->
      <div>
        <div v-if="r2Store.configs.length === 0" class="text-center py-12">
          <div class="text-gray-500 text-lg">暂无配置，请添加一个R2配置开始使用</div>
        </div>
        <div v-else class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <div v-for="config in r2Store.configs" :key="config.id" class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div class="flex-1 mb-4">
              <h4 class="text-lg font-medium text-gray-900 mb-3">{{ config.name }}</h4>
              <div class="space-y-2 text-sm text-gray-600">
                <p class="truncate">
                  <span class="font-medium">端点:</span> {{ config.endpoint }}
                </p>
                <p>
                  <span class="font-medium">存储桶:</span> {{ config.bucket || '未设置' }}
                </p>
                <p>
                  <span class="font-medium">创建时间:</span> {{ formatDate(config.created_at || '') }}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button 
                @click="connectConfig(config)" 
                :disabled="r2Store.loading"
                class="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                连接
              </button>
              <button 
                @click="editConfig(config)" 
                class="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
                编辑
              </button>
              <button 
                @click="deleteConfigItem(config.id!)" 
                class="inline-flex items-center px-3 py-2 text-sm font-medium text-red-700 bg-red-100 border border-transparent rounded-md hover:bg-red-200 transition-colors">
                删除
              </button>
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

      <!-- Loading -->
      <div v-if="r2Store.loading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg p-6 flex items-center space-x-3">
          <svg class="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span class="text-gray-700">连接中...</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useR2Store, type R2Config } from '../stores/r2'
import { createQuickConfig as createQuickConfigUtil } from '../utils/quickSetup'

const r2Store = useR2Store()

const showAddForm = ref(false)
const editingConfig = ref<R2Config | null>(null)

const form = reactive<R2Config>({
  name: '',
  access_key: '',
  secret_key: '',
  region: 'auto',
  endpoint: '',
  public_domain: '',
  bucket: ''
})

const emit = defineEmits<{
  connected: [config: R2Config]
}>()

onMounted(() => {
  r2Store.loadConfigs()
})

function resetForm() {
  Object.assign(form, {
    name: '',
    access_key: '',
    secret_key: '',
    region: 'auto',
    endpoint: '',
    public_domain: '',
    bucket: ''
  })
}

function editConfig(config: R2Config) {
  editingConfig.value = config
  Object.assign(form, config)
  showAddForm.value = true
}

function cancelEdit() {
  showAddForm.value = false
  editingConfig.value = null
  resetForm()
}

async function testConfig() {
  const result = await r2Store.testConnection(form)
  if (result.success) {
    alert('连接测试成功！')
  } else {
    alert(`连接测试失败: ${result.error}`)
  }
}

async function saveConfig() {
  const result = await r2Store.saveConfig({ ...form })
  if (result.success) {
    showAddForm.value = false
    editingConfig.value = null
    resetForm()
  }
}

async function deleteConfigItem(id: number) {
  if (confirm('确定要删除这个配置吗？')) {
    await r2Store.deleteConfig(id)
  }
}

async function connectConfig(config: R2Config) {
  const result = await r2Store.connectWithConfig(config)
  if (result.success) {
    emit('connected', config)
  }
}

async function createQuickConfig() {
  const config = createQuickConfigUtil()
  const result = await r2Store.saveConfig(config)
  if (result.success) {
    alert('快速配置创建成功！')
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString()
}
</script>

<style scoped>
/* Custom styles for transitions and specific behaviors */
</style>