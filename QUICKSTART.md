# AI错题归纳助手 - 快速开始指南

🎉 **恭喜！您的项目已经准备好了！**

## 前置条件检查

| 软件 | 状态 | 安装链接 |
|------|------|----------|
| Node.js (LTS) | ⚠️ 需要安装 | https://nodejs.org/ |
| Rust | ⚠️ 需要安装 | https://www.rust-lang.org/tools/install |

---

## 🚀 5步快速启动

### 第 1 步：安装 Node.js

1. 访问：https://nodejs.org/
2. 下载 **LTS 版本**（推荐 18.x 或 20.x）
3. 运行安装程序，一路「下一步」
4. **重启电脑**（或者重启终端）

### 第 2 步：安装 Rust

1. 访问：https://www.rust-lang.org/tools/install
2. 下载 **Windows 安装程序**（rustup-init.exe）
3. 运行并按提示安装
4. **重启终端**

### 第 3 步：安装项目依赖

打开新的终端（PowerShell），运行：

```powershell
cd "C:\Users\wugen\Documents\trae solo\AI错题归纳助手"
npm install
```

### 第 4 步：初始化 Tauri 项目

```powershell
npx tauri init
```

（一路按回车使用默认值即可）

### 第 5 步：启动！

```powershell
npm run tauri dev
```

🚀 恭喜！应用现在应该已经启动了！

---

## 📝 已为您准备好的

| 项目 | 状态 | 说明 |
|------|------|------|
| DeepSeek API Key | ✅ 已保存 | 在 .env 文件中 |
| 教材数据 | ✅ 已准备 | 人教版高中数学、语文 |
| 项目代码 | ✅ 完整 | 前端 + 后端全准备好了 |
| 安装脚本 | ✅ 已创建 | setup.ps1 (可选) |

---

## 📞 遇到问题？

检查以下几点：

1. **重启终端**：安装 Node.js 或 Rust 后必须重启！
2. **检查版本**：
   ```powershell
   node --version
   rustc --version
   ```
3. **清除缓存**：
   ```powershell
   Remove-Item -Recurse -Force node_modules
   npm install
   ```

---

## 💡 下一步做什么？

启动应用后，您可以：

1. 点击「✏️ 录入错题」添加您的第一题
2. 在「⚙️ 设置」中确认 API Key 已配置
3. 查看「📚 教材」中的章节（已预置人教版）

祝学习进步！✨
