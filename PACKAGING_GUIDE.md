# AI错题智能归纳助手 - 打包和分享指南

## 📦 分享方式汇总

这个项目有多种分享方式：

1. **打包成桌面应用（推荐）** - 无需安装环境，双击即用
2. **部署为网页应用** - 通过浏览器访问
3. **分享源代码** - 让其他开发者自己运行

---

## 方法一：打包成桌面应用（Tauri）

### 前置条件
确保以下工具已安装：
- [Node.js](https://nodejs.org/) (v18 或更高)
- [Rust](https://www.rust-lang.org/tools/install) (最新稳定版)

### 打包步骤

#### 1. 安装项目依赖
```bash
npm install
```

#### 2. 初始化 Tauri（如果尚未初始化）
```bash
npm run tauri init
```

按照提示填写：
- 应用名称：`AI错题智能归纳助手`
- 窗口标题：`AI错题智能归纳助手`
- 前端开发服务器：`http://localhost:5173`
- 前端构建命令：`npm run build`
- 前端输出目录：`../dist`

#### 3. 生成图标（可选但推荐）
```bash
cd src-tauri
cargo install tauri-icon
tauri-icon /path/to/your/icon.png  # 使用 1024x1024 PNG
```

#### 4. 构建生产版本
```bash
npm run tauri build
```

#### 5. 找到打包文件
打包完成后，可在以下位置找到安装包：

**Windows:**
```
src-tauri/target/release/bundle/msi/AI错题智能归纳助手_0.1.0_x64_en-US.msi
src-tauri/target/release/ai-wrong-question-assistant.exe
```

**macOS:**
```
src-tauri/target/release/bundle/dmg/AI错题智能归纳助手_0.1.0_x64.dmg
src-tauri/target/release/bundle/macos/AI错题智能归纳助手.app
```

**Linux:**
```
src-tauri/target/release/bundle/appimage/ai-wrong-question-assistant_0.1.0_amd64.AppImage
src-tauri/target/release/ai-wrong-question-assistant
```

### 分享给他人
- **Windows 用户：** 发送 `.msi` 安装包
- **macOS 用户：** 发送 `.dmg` 镜像或 `.app` 应用包
- **Linux 用户：** 发送 `.AppImage` 文件
- **所有用户：** 也可以直接发送 `target/release/` 下的可执行文件

---

## 方法二：部署为纯网页应用（移除 Tauri）

### 1. 修改代码以移除 Tauri 依赖

#### 更新 `src/App.tsx`
```tsx
import { useState } from 'react'
import QuestionInput from './components/QuestionInput/QuestionInput'
import AddQuestionPage from './pages/AddQuestionPage'
import QuestionListPage from './pages/QuestionListPage'
import ReviewPage from './pages/ReviewPage'
import ReportPage from './pages/ReportPage'
import SettingsPage from './pages/SettingsPage'
import './App.css'

type Page = 'input' | 'questions' | 'review' | 'report' | 'settings'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('input')
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_DEEPSEEK_API_KEY || '')

  return (
    <div className="app">
      <nav className="nav-bar">
        <button 
          className={`nav-btn ${currentPage === 'input' ? 'active' : ''}`}
          onClick={() => setCurrentPage('input')}
        >
          📝 录入错题
        </button>
        <button 
          className={`nav-btn ${currentPage === 'questions' ? 'active' : ''}`}
          onClick={() => setCurrentPage('questions')}
        >
          📚 错题本
        </button>
        <button 
          className={`nav-btn ${currentPage === 'review' ? 'active' : ''}`}
          onClick={() => setCurrentPage('review')}
        >
          📖 复习
        </button>
        <button 
          className={`nav-btn ${currentPage === 'report' ? 'active' : ''}`}
          onClick={() => setCurrentPage('report')}
        >
          📊 报告
        </button>
        <button 
          className={`nav-btn ${currentPage === 'settings' ? 'active' : ''}`}
          onClick={() => setCurrentPage('settings')}
        >
          ⚙️ 设置
        </button>
      </nav>

      <main className="main-content">
        {currentPage === 'input' && <QuestionInput apiKey={apiKey} />}
        {currentPage === 'questions' && <QuestionListPage />}
        {currentPage === 'review' && <ReviewPage />}
        {currentPage === 'report' && <ReportPage />}
        {currentPage === 'settings' && <SettingsPage apiKey={apiKey} setApiKey={setApiKey} />}
      </main>
    </div>
  )
}

export default App
```

#### 更新 `src/components/AnalysisResult.tsx`
移除 Tauri 相关代码，使用 localStorage 存储数据。

#### 更新 `src/pages/SettingsPage.tsx`
使用 localStorage 存储 API Key，移除 Tauri 依赖。

### 2. 构建纯网页版本
```bash
npm run build
```

### 3. 部署到免费平台

#### 部署到 Vercel（推荐）
1. 访问 https://vercel.com
2. 使用 GitHub/GitLab 账号登录
3. 导入项目仓库
4. 等待部署完成

#### 部署到 Netlify
1. 访问 https://netlify.com
2. 拖拽 `dist` 文件夹到网站
3. 等待部署完成

#### 部署到 GitHub Pages
```bash
# 在项目根目录
npm install -g gh-pages
gh-pages -d dist
```

### 4. 注意事项
- 纯网页版本的数据存储在浏览器 localStorage 中
- 需要注意跨域问题（CORS）
- API Key 会保存在用户浏览器本地，请提醒用户安全使用

---

## 方法三：分享源代码

### 准备压缩包
```bash
# 压缩整个项目（推荐）
zip -r ai-wrong-question-assistant.zip . \
  -x "node_modules/*" \
  -x "src-tauri/target/*" \
  -x ".git/*" \
  -x ".env"
```

### 使用指南
在压缩包中附上 `README.md`，说明：
1. 安装 Node.js 和 Rust
2. 运行 `npm install`
3. 运行 `npm run tauri dev` 开发模式
4. 或运行 `npm run tauri build` 打包

---

## 🔐 API Key 安全注意事项

当您分享应用时，请注意：

### 1. 不要硬编码 API Key
- ✅ 使用环境变量
- ✅ 让用户在应用中自己输入
- ❌ 不要把 API Key 打包到可执行文件中

### 2. 生产环境部署建议
考虑使用代理服务器转发 API 请求：
- 保护 API Key
- 控制调用频率
- 监控使用情况

---

## 📝 配置调整

### 修改应用信息
编辑 `src-tauri/tauri.conf.json`：
```json
{
  "productName": "AI错题智能归纳助手",
  "version": "0.1.0",
  "identifier": "com.yourname.ai-wrong-question-assistant"
}
```

### 修改应用图标
1. 准备一张 1024x1024 像素的 PNG 图片
2. 使用 `tauri-icon` 生成各种尺寸
3. 替换 `src-tauri/icons/` 目录下的图标文件

---

## 🚀 快速启动脚本

创建 `package-now.bat` (Windows):
```batch
@echo off
echo ========================================
echo AI错题智能归纳助手 - 打包脚本
echo ========================================

echo [1/4] 检查 Node.js...
node --version
if errorlevel 1 (
    echo 错误: 未找到 Node.js
    pause
    exit /b 1
)

echo [2/4] 检查 Rust...
cargo --version
if errorlevel 1 (
    echo 错误: 未找到 Rust
    pause
    exit /b 1
)

echo [3/4] 安装依赖...
call npm install

echo [4/4] 开始打包...
call npm run tauri build

echo.
echo ========================================
echo 打包完成！
echo ========================================
echo 输出位置: src-tauri\target\release\bundle\
echo.
pause
```

---

## 🎓 下一步

1. **测试打包文件** - 在不同设备上测试应用
2. **准备使用说明** - 创建简单的使用教程
3. **设置更新机制** - 考虑使用 Tauri 的自动更新功能
4. **收集反馈** - 改进应用功能

有问题请参考：
- [Tauri 文档](https://tauri.app/v1/guides/)
- [React 文档](https://react.dev/)
