import { useR2Store, type R2Config } from '../stores/r2'

export function createQuickConfig(): R2Config {
  return {
    name: '默认R2配置',
    access_key: '',
    secret_key: '',
    region: 'auto',
    endpoint: '',
    public_domain: '',
    bucket: ''
  }
}

export async function setupQuickConfig() {
  const r2Store = useR2Store()
  const config = createQuickConfig()
  
  try {
    const result = await r2Store.saveConfig(config)
    if (result.success) {
      console.log('快速配置创建成功')
      return config
    } else {
      console.error('快速配置创建失败:', result.error)
      return null
    }
  } catch (error) {
    console.error('快速配置创建失败:', error)
    return null
  }
}