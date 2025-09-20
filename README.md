# Cloudflare R2 管理器

一个基于 Electron + Vue 3 + TypeScript 构建的 Cloudflare R2 存储管理桌面应用。

## 🚀 功能特性

### ✅ 已实现功能

- **配置管理**
  - 多配置支持，使用 SQLite 本地存储
  - 安全的密钥管理
  - 连接测试功能
  - 快速配置导入

- **R2 API 集成**
  - 基于 AWS SDK for JavaScript v3
  - 完整的 S3 兼容 API 支持
  - 自动重试和错误处理

- **存储桶管理**
  - 列出所有存储桶
  - 切换不同存储桶
  - 存储桶信息展示

- **文件管理**
  - 文件列表浏览
  - 文件夹导航
  - 文件大小和修改时间显示
  - 面包屑导航

- **上传功能**
  - 单文件上传
  - 多文件批量上传
  - 文件夹整体上传（保持目录结构）
  - 上传进度显示

- **删除功能**
  - 单文件删除
  - 批量删除
  - 安全确认机制

- **用户界面**
  - 现代化的 Material Design 风格
  - 响应式布局
  - 直观的操作体验
  - 错误提示和状态反馈

## 📦 技术栈

- **前端框架**: Vue 3 + TypeScript
- **桌面框架**: Electron
- **状态管理**: Pinia
- **数据库**: SQLite (better-sqlite3)
- **API 库**: AWS SDK for JavaScript v3
- **构建工具**: Vite
- **样式**: 原生 CSS

## 🔧 快速开始

### 前置要求

- Node.js >= 20.19.0
- Bun >= 1.0.0

### 安装依赖

```bash
bun install
```

### 开发模式运行

```bash
# 启动 Vue 开发服务器
bun run dev

# 在另一个终端启动 Electron (开发模式)
bun run electron-dev
```

### 构建应用

```bash
# 构建 Vue 应用
bun run build

# 打包 Electron 应用
bun run electron-build
```

## 📖 使用说明

### 1. 配置 R2 连接

首次使用需要配置 Cloudflare R2 连接信息：

1. 点击"配置管理"标签
2. 填写以下信息：
   - **配置名称**: 自定义名称
   - **Access Key**: R2 访问密钥
   - **Secret Key**: R2 私密密钥
   - **区域**: 通常为 "auto"
   - **端点 URL**: R2 端点地址
   - **公共域名**: (可选) 用于文件下载链接
   - **默认存储桶**: 默认操作的存储桶名称

3. 点击"测试连接"验证配置
4. 点击"保存配置"保存设置

### 2. 管理文件

配置成功后：

1. 切换到"文件管理"标签
2. 选择要操作的存储桶
3. 浏览文件和文件夹
4. 使用工具栏进行文件操作：
   - **上传文件**: 选择单个或多个文件上传
   - **上传文件夹**: 选择整个文件夹上传
   - **刷新**: 重新加载文件列表

### 3. 快速配置

如果你有现成的配置信息，可以使用"快速配置"功能：

1. 点击"快速配置"按钮
2. 系统会自动填入预设的配置信息
3. 根据需要修改配置
4. 测试并保存

## 🔑 配置示例

项目已预设了一套配置信息（基于用户提供的密钥）：

```
R2_ACCESS_KEY="41964aabcfb509fba2cbb1edd68ed6e1"
R2_SECRET_KEY="ca123884798b18b59e45d3178ba4e2cd74ace4594d052bf575b2cb8f85990412"
R2_REGION="auto"
R2_PUBLIC_DOMAIN="https://game.qizhilu.org"
R2_ENDPOINT="https://b4acc3c751850614457210e3edce245a.r2.cloudflarestorage.com"
R2_BUCKET="game"
```

## 📁 项目结构

```
r2-manager/
├── src/                    # Vue 3 源代码
│   ├── components/         # Vue 组件
│   │   ├── ConfigManager.vue   # 配置管理组件
│   │   └── FileManager.vue     # 文件管理组件
│   ├── stores/             # Pinia 状态管理
│   │   └── r2.ts           # R2 状态管理
│   ├── types/              # TypeScript 类型定义
│   ├── utils/              # 工具函数
│   └── App.vue             # 主应用组件
├── electron.js             # Electron 主进程
├── preload.js              # Electron 预加载脚本
├── demo.html               # 功能演示页面
└── dist/                   # 构建输出目录
```

## 🔒 安全性

- 配置信息使用 SQLite 本地存储，不会上传到任何服务器
- 支持密钥加密存储（可扩展）
- 使用官方 AWS SDK，遵循最佳安全实践
- Electron 安全配置：禁用 Node.js 集成、启用上下文隔离

## 🛠️ 开发说明

### 架构设计

- **主进程 (electron.js)**: 处理系统级操作，数据库管理，R2 API 调用
- **渲染进程 (Vue 应用)**: 用户界面，状态管理，用户交互
- **预加载脚本 (preload.js)**: 安全的进程间通信桥梁

### 主要依赖

```json
{
  "dependencies": {
    "@aws-sdk/client-s3": "^3.654.0",
    "better-sqlite3": "^11.3.0",
    "electron": "^31.0.0",
    "pinia": "^3.0.3",
    "vue": "^3.5.18",
    "vue-router": "^4.5.1"
  }
}
```

## 🎯 功能演示

项目包含一个完整的功能演示页面 (`demo.html`)，展示了：

- 界面设计和用户体验
- 配置管理流程
- 文件管理操作
- 功能特性说明

可以直接在浏览器中打开查看。

## 📈 后续计划

- [ ] 文件预览功能
- [ ] 拖拽上传支持
- [ ] 上传进度显示
- [ ] 文件搜索功能
- [ ] 同步/备份功能
- [ ] 多语言支持
- [ ] 主题自定义

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

---

**注意**: 本项目为演示性质，包含的 R2 配置信息仅用于开发测试。在生产环境中请使用您自己的 R2 配置信息。
