<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useR2Store, type R2Config } from './stores/r2'
import ConfigManager from './components/ConfigManager.vue'
import FileManager from './components/FileManager.vue'

const r2Store = useR2Store()
const currentView = ref<'config' | 'files'>('config')

onMounted(() => {
  r2Store.loadConfigs()
})

function onConnected(config: R2Config) {
  currentView.value = 'files'
}

function goToConfig() {
  currentView.value = 'config'
}
</script>

<template>
  <div class="w-full min-h-screen flex flex-col">
    <header class="bg-slate-800 text-white shadow-lg">
      <div class="px-6 py-5">
        <h1 class="text-2xl font-bold mb-4">Cloudflare R2 管理器</h1>
        <nav class="flex gap-3 mb-3">
          <button 
            @click="currentView = 'config'" 
            :class="currentView === 'config' ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'"
            class="px-4 py-2 rounded-md text-sm font-medium transition-colors">
            配置管理
          </button>
          <button 
            @click="currentView = 'files'" 
            :class="currentView === 'files' ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'"
            :disabled="!r2Store.isConnected"
            class="px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            文件管理
          </button>
        </nav>
        <div v-if="r2Store.isConnected" class="text-sm text-slate-200">
          已连接: {{ r2Store.currentConfig?.name }}
          <span v-if="r2Store.currentBucket" class="ml-2">
            | 存储桶: {{ r2Store.currentBucket }}
          </span>
        </div>
      </div>
    </header>

    <main class="flex-1 bg-gray-50">
      <ConfigManager 
        v-if="currentView === 'config'" 
        @connected="onConnected" 
      />
      <FileManager 
        v-else-if="currentView === 'files' && r2Store.isConnected" 
      />
      <div v-else class="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-5">
        <div class="text-lg text-gray-600">请先配置并连接到R2服务</div>
        <button 
          @click="goToConfig" 
          class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 transition-colors">
          前往配置
        </button>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* Custom styles for transitions and specific behaviors */
</style>
