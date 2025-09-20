const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { S3Client, ListBucketsCommand, ListObjectsV2Command, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

// MIME type mapping for common file extensions
const mimeTypes = {
  // Images
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.tiff': 'image/tiff',
  '.tif': 'image/tiff',
  
  // Videos
  '.mp4': 'video/mp4',
  '.avi': 'video/x-msvideo',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.webm': 'video/webm',
  '.flv': 'video/x-flv',
  '.wmv': 'video/x-ms-wmv',
  
  // Audio
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.m4a': 'audio/mp4',
  
  // Documents
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  
  // Text
  '.txt': 'text/plain',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.xml': 'text/xml',
  '.csv': 'text/csv',
  '.md': 'text/markdown',
  '.yml': 'text/yaml',
  '.yaml': 'text/yaml',
  
  // Code
  '.py': 'text/x-python',
  '.java': 'text/x-java-source',
  '.cpp': 'text/x-c++src',
  '.c': 'text/x-csrc',
  '.h': 'text/x-chdr',
  '.php': 'text/x-php',
  '.rb': 'text/x-ruby',
  '.go': 'text/x-go',
  '.rs': 'text/x-rust',
  '.ts': 'text/typescript',
  '.tsx': 'text/typescript',
  '.jsx': 'text/javascript',
  '.vue': 'text/x-vue',
  
  // Archives
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.bz2': 'application/x-bzip2',
  
  // Fonts
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.eot': 'application/vnd.ms-fontobject'
};

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  return mimeTypes[ext] || 'application/octet-stream';
}

// Add global error handler for IPC
process.on('uncaughtException', (error) => {
  console.error('[GLOBAL] Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[GLOBAL] Unhandled Rejection at:', promise, 'reason:', reason);
});

let mainWindow;
let s3Client;
let configsPath;
let lastConnectionPath;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Forward console logs from main process to renderer process
  const originalConsoleLog = console.log;
  const originalConsoleError = console.error;
  
  console.log = (...args) => {
    originalConsoleLog(...args);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('main-process-log', 'log', args);
    }
  };
  
  console.error = (...args) => {
    originalConsoleError(...args);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('main-process-log', 'error', args);
    }
  };

  const isDev = process.argv.includes('--dev');
  
  if (isDev) {
    // 检查Vue服务器是否运行
    const http = require('http');
    const checkVueServer = () => {
      return new Promise((resolve) => {
        const req = http.get('http://localhost:5173', (res) => {
          resolve(true);
        });
        req.on('error', () => {
          resolve(false);
        });
        req.setTimeout(1000, () => {
          req.destroy();
          resolve(false);
        });
      });
    };

    checkVueServer().then((isVueRunning) => {
      if (isVueRunning) {
        console.log('Vue开发服务器正在运行，加载Vue应用...');
        mainWindow.loadURL('http://localhost:5173');
      } else {
        console.log('Vue开发服务器未运行，加载完整演示版本...');
        mainWindow.loadFile(path.join(__dirname, 'full-demo.html'));
      }
    });
    
    mainWindow.webContents.openDevTools();
  } else {
    // 生产模式：优先加载构建版本，否则加载独立版本
    const distIndexPath = path.join(__dirname, 'dist/index.html');
    if (fs.existsSync(distIndexPath)) {
      mainWindow.loadFile(distIndexPath);
    } else {
      mainWindow.loadFile(path.join(__dirname, 'full-demo.html'));
    }
  }
}

function initConfigStorage() {
  const userDataPath = app.getPath('userData');
  configsPath = path.join(userDataPath, 'r2-configs.json');
  lastConnectionPath = path.join(userDataPath, 'r2-last-connection.json');
  
  console.log('[CONFIG] User data path:', userDataPath);
  console.log('[CONFIG] Config file path:', configsPath);
  console.log('[CONFIG] Last connection file path:', lastConnectionPath);
  
  // 如果配置文件不存在，创建一个空的
  if (!fs.existsSync(configsPath)) {
    console.log('[CONFIG] Config file does not exist, creating empty config');
    fs.writeFileSync(configsPath, JSON.stringify([]));
  } else {
    console.log('[CONFIG] Config file exists, checking contents...');
    try {
      const existingConfigs = JSON.parse(fs.readFileSync(configsPath, 'utf8'));
      console.log('[CONFIG] Found', existingConfigs.length, 'existing configurations');
    } catch (err) {
      console.error('[CONFIG] Error reading existing config:', err.message);
    }
  }
  
  // Check if last connection file exists
  if (!fs.existsSync(lastConnectionPath)) {
    console.log('[CONFIG] Last connection file does not exist, creating empty state');
    fs.writeFileSync(lastConnectionPath, JSON.stringify({}));
  }
}

function loadConfigs() {
  try {
    const data = fs.readFileSync(configsPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading configs:', error);
    return [];
  }
}

function saveConfigs(configs) {
  try {
    fs.writeFileSync(configsPath, JSON.stringify(configs, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving configs:', error);
    return false;
  }
}

function initS3Client(config) {
  console.log('[S3] Initializing S3 client with config:', {
    region: config.region || 'auto',
    endpoint: config.endpoint,
    accessKeyId: config.access_key ? `${config.access_key.substring(0, 8)}...` : 'MISSING',
    secretAccessKey: config.secret_key ? `${config.secret_key.substring(0, 8)}...` : 'MISSING',
    forcePathStyle: true,
  });
  
  s3Client = new S3Client({
    region: config.region || 'auto',
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.access_key,
      secretAccessKey: config.secret_key,
    },
    forcePathStyle: true,
  });
  
  console.log('[S3] S3 client initialized successfully');
}

// IPC handlers
ipcMain.handle('save-config', async (event, config) => {
  console.log('[IPC] save-config called with:', JSON.stringify(config, null, 2));
  try {
    const configs = loadConfigs();
    const now = new Date().toISOString();
    
    // 查找是否已存在相同名称的配置
    const existingIndex = configs.findIndex(c => c.name === config.name);
    
    const newConfig = {
      ...config,
      id: existingIndex >= 0 ? configs[existingIndex].id : Date.now(),
      created_at: existingIndex >= 0 ? configs[existingIndex].created_at : now,
      updated_at: now
    };
    
    if (existingIndex >= 0) {
      configs[existingIndex] = newConfig;
    } else {
      configs.push(newConfig);
    }
    
    if (saveConfigs(configs)) {
      initS3Client(config);
      const result = { success: true, id: newConfig.id };
      console.log('[IPC] save-config result:', result);
      return result;
    } else {
      const result = { success: false, error: 'Failed to save config' };
      console.log('[IPC] save-config result:', result);
      return result;
    }
  } catch (error) {
    console.error('[IPC] save-config error:', error);
    const result = { success: false, error: error.message };
    console.log('[IPC] save-config error result:', result);
    return result;
  }
});

ipcMain.handle('get-configs', async () => {
  try {
    const configs = loadConfigs();
    return { success: true, configs };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-config', async (event, id) => {
  try {
    const configs = loadConfigs();
    const filteredConfigs = configs.filter(c => c.id !== id);
    
    if (saveConfigs(filteredConfigs)) {
      return { success: true };
    } else {
      return { success: false, error: 'Failed to delete config' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-last-connection', async (event, connectionState) => {
  try {
    console.log('[IPC] save-last-connection called with:', connectionState);
    fs.writeFileSync(lastConnectionPath, JSON.stringify(connectionState, null, 2));
    return { success: true };
  } catch (error) {
    console.error('[IPC] save-last-connection error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-last-connection', async () => {
  try {
    if (!fs.existsSync(lastConnectionPath)) {
      return { success: true, config: null };
    }
    
    const data = fs.readFileSync(lastConnectionPath, 'utf8');
    const connectionState = JSON.parse(data);
    
    console.log('[IPC] get-last-connection returning:', connectionState);
    return { success: true, ...connectionState };
  } catch (error) {
    console.error('[IPC] get-last-connection error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('test-connection', async (event, config) => {
  console.log('[IPC] test-connection called with:', JSON.stringify(config, null, 2));
  
  // First, test basic network connectivity
  try {
    console.log('[IPC] test-connection: testing basic network connectivity...');
    const url = new URL(config.endpoint);
    const https = require('https');
    
    await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: url.hostname,
        port: url.port || 443,
        path: '/',
        method: 'HEAD',
        timeout: 5000
      }, (res) => {
        console.log('[IPC] Basic network test - Status:', res.statusCode);
        resolve(res);
      });
      
      req.on('error', reject);
      req.on('timeout', () => reject(new Error('Network timeout')));
      req.end();
    });
    
    console.log('[IPC] Basic network connectivity: OK');
  } catch (networkError) {
    console.error('[IPC] Basic network connectivity failed:', networkError.message);
    return { success: false, error: `Network connectivity failed: ${networkError.message}` };
  }
  
  // Test S3 API directly with bucket access
  try {
    console.log('[IPC] test-connection: initializing S3 client...');
    initS3Client(config);
    console.log('[IPC] test-connection: S3 client initialized');
    
    if (!config.bucket) {
      return { success: false, error: 'No bucket specified for testing' };
    }
    
    // Test authentication and bucket access directly
    console.log('[IPC] test-connection: testing bucket access for bucket:', config.bucket);
    const listObjectsCommand = new ListObjectsV2Command({
      Bucket: config.bucket,
      MaxKeys: 1  // Only fetch 1 object to minimize data transfer
    });
    const objectsResponse = await s3Client.send(listObjectsCommand);
    console.log('[IPC] test-connection: Bucket access successful, bucket contains', objectsResponse.KeyCount || 0, 'objects');
    
    const result = { 
      success: true, 
      message: `Connection and bucket access verified successfully for "${config.bucket}"` 
    };
    console.log('[IPC] test-connection result:', result);
    return result;
  } catch (error) {
    console.error('[IPC] test-connection error details:', {
      name: error.name,
      message: error.message,
      code: error.Code || error.code,
      statusCode: error.$metadata?.httpStatusCode,
      requestId: error.$metadata?.requestId,
      cfRay: error.$metadata?.extendedRequestId,
      errorType: error.constructor.name,
      stack: error.stack?.split('\n').slice(0, 3)
    });
    
    // Provide more specific error messages
    let errorMessage = error.message;
    if (error.name === 'NoSuchBucket') {
      errorMessage = `Bucket "${config.bucket}" does not exist or is not accessible`;
    } else if (error.name === 'AccessDenied') {
      errorMessage = 'Access denied - check your API keys and permissions';
    } else if (error.name === 'InvalidAccessKeyId') {
      errorMessage = 'Invalid Access Key ID';
    } else if (error.name === 'SignatureDoesNotMatch') {
      errorMessage = 'Invalid Secret Key or signature mismatch';
    }
    
    const result = { success: false, error: errorMessage };
    console.log('[IPC] test-connection error result:', result);
    return result;
  }
});

ipcMain.handle('list-buckets', async () => {
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    const command = new ListBucketsCommand({});
    const response = await s3Client.send(command);
    // Convert AWS objects to plain objects to avoid cloning issues
    const buckets = response.Buckets ? response.Buckets.map(bucket => ({
      Name: bucket.Name,
      CreationDate: bucket.CreationDate
    })) : [];
    return { success: true, buckets };
  } catch (error) {
    if (error.name === 'AccessDenied') {
      return { 
        success: false, 
        error: 'Access denied: insufficient permissions to list buckets. This R2 token may be restricted to specific buckets only.' 
      };
    }
    return { success: false, error: error.message };
  }
});

ipcMain.handle('list-objects', async (event, bucketName, prefix = '') => {
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    const command = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix,
      Delimiter: '/'
    });
    
    const response = await s3Client.send(command);
    
    // Convert AWS objects to plain objects to avoid cloning issues
    const objects = response.Contents ? response.Contents.map(obj => ({
      Key: obj.Key,
      LastModified: obj.LastModified,
      Size: obj.Size,
      ETag: obj.ETag
    })) : [];
    
    const folders = response.CommonPrefixes ? response.CommonPrefixes.map(prefix => ({
      Prefix: prefix.Prefix
    })) : [];
    
    return {
      success: true,
      objects,
      folders
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('upload-file', async (event, bucketName, key, filePath) => {
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    const fileContent = fs.readFileSync(filePath);
    const mimeType = getMimeType(filePath);
    
    console.log('[IPC] upload-file: uploading', key, 'with MIME type:', mimeType);
    
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: fileContent,
      ContentType: mimeType,
    });
    
    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('upload-folder', async (event, bucketName, folderPath, prefix = '') => {
  console.log('[IPC] upload-folder called with:', { bucketName, folderPath, prefix });
  
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    // Get folder name from path
    const folderName = path.basename(folderPath);
    console.log('[IPC] upload-folder: folder name =', folderName);
    
    // Create the base prefix including the folder name
    const basePrefix = prefix ? `${prefix}${folderName}/` : `${folderName}/`;
    console.log('[IPC] upload-folder: base prefix =', basePrefix);
    
    // Collect all files first
    const filesToUpload = [];
    
    function collectFiles(dirPath, currentPrefix) {
      const items = fs.readdirSync(dirPath, { withFileTypes: true });
      
      for (const item of items) {
        // Skip hidden files and directories (starting with .)
        if (item.name.startsWith('.')) {
          console.log(`[IPC] upload-folder: skipping hidden file/directory: ${item.name}`);
          continue;
        }
        
        const fullPath = path.join(dirPath, item.name);
        
        if (item.isDirectory()) {
          // For subdirectories, append directory name and slash
          const subPrefix = `${currentPrefix}${item.name}/`;
          collectFiles(fullPath, subPrefix);
        } else {
          // For files, add to upload list
          const key = `${currentPrefix}${item.name}`;
          filesToUpload.push({
            localPath: fullPath,
            key: key,
            fileName: item.name,
            relativePath: key.replace(basePrefix, '')
          });
        }
      }
    }
    
    collectFiles(folderPath, basePrefix);
    console.log('[IPC] upload-folder: found', filesToUpload.length, 'files to upload');
    
    if (filesToUpload.length === 0) {
      return { success: false, error: 'No files found in folder' };
    }
    
    // Upload files one by one with progress reporting
    const results = [];
    let uploaded = 0;
    
    for (const file of filesToUpload) {
      try {
        console.log(`[IPC] upload-folder: uploading ${file.relativePath} (${uploaded + 1}/${filesToUpload.length})`);
        
        // Send progress update to renderer
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('upload-progress', {
            total: filesToUpload.length,
            completed: uploaded,
            currentFile: file.relativePath,
            status: 'uploading'
          });
        }
        
        const fileContent = fs.readFileSync(file.localPath);
        const mimeType = getMimeType(file.localPath);
        
        console.log(`[IPC] upload-folder: uploading ${file.relativePath} with MIME type: ${mimeType}`);
        
        const command = new PutObjectCommand({
          Bucket: bucketName,
          Key: file.key,
          Body: fileContent,
          ContentType: mimeType,
        });
        
        await s3Client.send(command);
        uploaded++;
        console.log(`[IPC] upload-folder: ✅ ${file.relativePath} uploaded successfully`);
        
        results.push({ success: true, file: file.relativePath });
      } catch (fileError) {
        console.error(`[IPC] upload-folder: ❌ ${file.relativePath} failed:`, fileError.message);
        results.push({ success: false, file: file.relativePath, error: fileError.message });
      }
    }
    
    // Send final progress update
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('upload-progress', {
        total: filesToUpload.length,
        completed: uploaded,
        currentFile: '',
        status: uploaded === filesToUpload.length ? 'completed' : 'error'
      });
    }
    
    const allSuccess = results.every(r => r.success);
    console.log('[IPC] upload-folder: completed.', `${uploaded}/${filesToUpload.length} files uploaded successfully`);
    
    return { 
      success: allSuccess, 
      uploaded: uploaded,
      total: filesToUpload.length,
      results: results
    };
  } catch (error) {
    console.error('[IPC] upload-folder error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-object', async (event, bucketName, key) => {
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    
    await s3Client.send(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-folder', async (event, bucketName, prefix) => {
  console.log('[IPC] delete-folder called with:', { bucketName, prefix });
  
  try {
    if (!s3Client) {
      return { success: false, error: 'No S3 client initialized' };
    }
    
    // First, list all objects with the given prefix
    const listCommand = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix
    });
    
    const listResponse = await s3Client.send(listCommand);
    const objects = listResponse.Contents || [];
    
    console.log('[IPC] delete-folder: found', objects.length, 'objects to delete');
    
    if (objects.length === 0) {
      console.log('[IPC] delete-folder: no objects found, folder may be empty or not exist');
      return { success: true, deletedCount: 0 };
    }
    
    // Send initial progress
    event.sender.send('delete-progress', {
      total: objects.length,
      completed: 0,
      currentItem: `发现 ${objects.length} 个文件`,
      status: 'deleting'
    });
    
    // Delete all objects with concurrent processing
    let deletedCount = 0;
    const errors = [];
    const concurrencyLimit = 10; // Process up to 10 files simultaneously
    
    // Process files in batches for better performance and progress tracking
    for (let i = 0; i < objects.length; i += concurrencyLimit) {
      const batch = objects.slice(i, i + concurrencyLimit);
      
      // Process batch concurrently
      const batchPromises = batch.map(async (object) => {
        const fileName = object.Key.split('/').pop() || object.Key;
        
        try {
          // Send progress update for current file
          event.sender.send('delete-progress', {
            total: objects.length,
            completed: deletedCount,
            currentItem: fileName,
            status: 'deleting'
          });
          
          const deleteCommand = new DeleteObjectCommand({
            Bucket: bucketName,
            Key: object.Key,
          });
          
          await s3Client.send(deleteCommand);
          console.log('[IPC] delete-folder: deleted', object.Key);
          
          return { success: true, fileName, key: object.Key };
        } catch (deleteError) {
          console.error('[IPC] delete-folder: failed to delete', object.Key, deleteError.message);
          return { 
            success: false, 
            fileName, 
            key: object.Key, 
            error: deleteError.message 
          };
        }
      });
      
      // Wait for batch completion and update progress
      const batchResults = await Promise.all(batchPromises);
      
      for (const result of batchResults) {
        if (result.success) {
          deletedCount++;
          event.sender.send('delete-progress', {
            total: objects.length,
            completed: deletedCount,
            currentItem: result.fileName,
            status: 'deleting',
            log: `✅ ${result.fileName} 删除成功`
          });
        } else {
          errors.push(`Failed to delete ${result.key}: ${result.error}`);
          event.sender.send('delete-progress', {
            total: objects.length,
            completed: deletedCount,
            currentItem: result.fileName,
            status: 'deleting',
            log: `❌ ${result.fileName} 删除失败: ${result.error}`
          });
        }
      }
    }
    
    if (errors.length > 0) {
      console.log('[IPC] delete-folder: completed with errors. Deleted', deletedCount, 'of', objects.length, 'objects');
      return { 
        success: false, 
        error: `Deleted ${deletedCount}/${objects.length} objects. Errors: ${errors.join('; ')}`,
        deletedCount,
        totalCount: objects.length
      };
    }
    
    console.log('[IPC] delete-folder: successfully deleted all', deletedCount, 'objects');
    return { success: true, deletedCount, totalCount: objects.length };
  } catch (error) {
    console.error('[IPC] delete-folder error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('select-folder', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory']
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return { success: true, path: result.filePaths[0] };
    }
    
    return { success: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('select-files', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections']
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return { success: true, paths: result.filePaths };
    }
    
    return { success: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

app.whenReady().then(() => {
  console.log('[ELECTRON] App ready, initializing...');
  initConfigStorage();
  createWindow();
  console.log('[ELECTRON] Window created, app initialized successfully');

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});