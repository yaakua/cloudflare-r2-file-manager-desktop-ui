export interface ElectronAPI {
  saveConfig: (config: any) => Promise<any>
  getConfigs: () => Promise<any>
  deleteConfig: (id: number) => Promise<any>
  testConnection: (config: any) => Promise<any>
  listBuckets: () => Promise<any>
  listObjects: (bucketName: string, prefix?: string) => Promise<any>
  uploadFile: (bucketName: string, key: string, filePath: string) => Promise<any>
  uploadFolder: (bucketName: string, folderPath: string, prefix?: string) => Promise<any>
  deleteObject: (bucketName: string, key: string) => Promise<any>
  selectFolder: () => Promise<any>
  selectFiles: () => Promise<any>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}