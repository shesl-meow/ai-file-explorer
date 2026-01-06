# AI File Explorer

一个使用 Electron + TypeScript + React + Tailwind CSS 构建的跨平台文件管理器，具备 AI 助手功能。

## 功能特性

### 基础功能
- 📁 浏览本地磁盘文件
- 🏠 启动后默认进入用户主目录 (`~`)
- 📋 支持文件/文件夹的创建、重命名、删除操作
- 📂 支持拷贝、剪切、粘贴操作

### 视图模式
- 🖼️ 图标视图 (Command+1)
- 📋 列表视图 (Command+2)
- 📊 分栏视图 (Command+3)

### 标签页与窗口
- 📑 Command+T 新建标签页
- 🪟 Command+N 新建窗口
- ❌ 关闭标签页

### 远程连接
- 🌐 Command+K 打开连接对话框
- 支持 FTP、SFTP、SMB 协议

### AI 助手
- ✨ 右侧 AI 助手面板
- 📊 行为追踪（窗口大小为 10）
- 💡 智能提示（目前为占位符）

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| ⌘+N | 新建窗口 |
| ⌘+T | 新建标签页 |
| ⌘+W | 关闭标签页/窗口 |
| ⌘+K | 连接服务器 |
| ⌘+1 | 图标视图 |
| ⌘+2 | 列表视图 |
| ⌘+3 | 分栏视图 |
| ⌘+Shift+N | 新建文件夹 |
| ⌘+Shift+F | 新建文件 |
| ⌘+[ | 后退 |
| ⌘+] | 前进 |
| ⌘+Shift+H | 前往个人文件夹 |
| ⌘+Shift+D | 前往桌面 |
| ⌘+Shift+L | 前往下载 |
| ⌘+Shift+O | 前往文稿 |
| Delete/⌘+⌫ | 删除文件 |
| Enter | 重命名 |

## 开发

### 环境要求
- Node.js 18+
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建

```bash
npm run build
```

### 打包

打包为当前平台:
```bash
npm run dist
```

仅打包 macOS DMG:
```bash
npm run dist:mac
```

## 项目结构

```
ai-file-explorer/
├── src/
│   ├── main/           # Electron 主进程
│   │   ├── main.ts     # 主进程入口
│   │   └── preload.ts  # 预加载脚本
│   └── renderer/       # 渲染进程 (React)
│       ├── components/ # React 组件
│       ├── store/      # Zustand 状态管理
│       ├── types/      # TypeScript 类型定义
│       ├── utils/      # 工具函数
│       ├── styles/     # CSS 样式
│       ├── App.tsx     # 主应用组件
│       ├── main.tsx    # 渲染进程入口
│       └── index.html  # HTML 模板
├── assets/             # 应用图标资源
├── dist/               # 构建输出
├── release/            # 打包输出
└── package.json
```

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **TypeScript** - 类型安全的 JavaScript
- **React** - UI 框架
- **Tailwind CSS** - 原子化 CSS 框架
- **HeroUI** - React UI 组件库
- **Zustand** - 轻量级状态管理
- **Vite** - 快速构建工具
- **Framer Motion** - 动画库

## 许可证

MIT

