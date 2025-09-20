import { useR2Store, type R2Config } from '../stores/r2'

export function createQuickConfig(): R2Config {
  return {
    name: '默认R2配置',
    access_key: '41964aabcfb509fba2cbb1edd68ed6e1',
    secret_key: 'ca123884798b18b59e45d3178ba4e2cd74ace4594d052bf575b2cb8f85990412',
    region: 'auto',
    endpoint: 'https://b4acc3c751850614457210e3edce245a.r2.cloudflarestorage.com',
    public_domain: 'https://game.qizhilu.org',
    bucket: 'game'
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