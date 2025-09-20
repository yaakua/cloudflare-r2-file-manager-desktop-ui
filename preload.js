const { contextBridge, ipcRenderer } = require('electron');

// Listen for main process logs and forward to console
ipcRenderer.on('main-process-log', (event, type, args) => {
  const prefix = '[MAIN-PROCESS]';
  if (type === 'error') {
    console.error(prefix, ...args);
  } else {
    console.log(prefix, ...args);
  }
});

// Add wrapper function with error logging
const wrapIPCCall = (channel, ...args) => {
  console.log(`[PRELOAD] Calling ${channel} with args:`, args);
  return ipcRenderer.invoke(channel, ...args)
    .then(result => {
      console.log(`[PRELOAD] ${channel} result:`, result);
      return result;
    })
    .catch(error => {
      console.error(`[PRELOAD] ${channel} error:`, error);
      throw error;
    });
};

contextBridge.exposeInMainWorld('electronAPI', {
  // Config management
  saveConfig: (config) => wrapIPCCall('save-config', config),
  getConfigs: () => wrapIPCCall('get-configs'),
  deleteConfig: (id) => wrapIPCCall('delete-config', id),
  testConnection: (config) => wrapIPCCall('test-connection', config),
  
  // Connection state management
  saveLastConnection: (connectionState) => wrapIPCCall('save-last-connection', connectionState),
  getLastConnection: () => wrapIPCCall('get-last-connection'),
  
  // R2 operations
  listBuckets: () => wrapIPCCall('list-buckets'),
  listObjects: (bucketName, prefix) => wrapIPCCall('list-objects', bucketName, prefix),
  uploadFile: (bucketName, key, filePath) => wrapIPCCall('upload-file', bucketName, key, filePath),
  uploadFolder: (bucketName, folderPath, prefix) => wrapIPCCall('upload-folder', bucketName, folderPath, prefix),
  deleteObject: (bucketName, key) => wrapIPCCall('delete-object', bucketName, key),
  deleteFolder: (bucketName, prefix) => wrapIPCCall('delete-folder', bucketName, prefix),
  
  // File dialogs
  selectFolder: () => wrapIPCCall('select-folder'),
  selectFiles: () => wrapIPCCall('select-files'),
  
  // Progress monitoring
  onUploadProgress: (callback) => {
    ipcRenderer.on('upload-progress', callback);
  },
  removeUploadProgressListener: (callback) => {
    ipcRenderer.removeListener('upload-progress', callback);
  },
  onDeleteProgress: (callback) => {
    ipcRenderer.on('delete-progress', callback);
  },
  removeDeleteProgressListener: (callback) => {
    ipcRenderer.removeListener('delete-progress', callback);
  }
});