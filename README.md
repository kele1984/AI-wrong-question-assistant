# AI错题智能归纳助手

一站式智能错题整理系统，用 AI 替代学生手动抄录、分类、分析错题的全流程。

## 项目状态

🚧 **开发中** - 基础框架已搭建完成，正在持续开发中...

## 功能特性

- **本地优先**：数据完全存储在本地，隐私安全有保障
- **AI 驱动**：利用 DeepSeek API 进行智能错题分析
- **教材关联**：支持定位到具体教材章节（如：人教版数学必修一 / 第3章 / 第2节）
- **遗忘曲线**：科学的复习计划
- **一键导出**：支持 PDF 导出错题本

## 技术栈

- **前端**：React 18 + TypeScript + Vite
- **桌面框架**：Tauri 2.0
- **后端**：Rust
- **数据库**：SQLite
- **AI 服务**：DeepSeek API

## 项目结构

```
ai-wrong-question-assistant/
├── src/                          # 前端源码
│   ├── components/               # React 组件
│   ├── pages/                    # 页面组件
│   ├── types.ts                  # 类型定义
│   ├── App.tsx                   # 主应用组件
│   └── main.tsx                  # 入口文件
├── src-tauri/                    # Tauri 后端（Rust）
│   ├── src/
│   │   ├── main.rs               # 主入口
│   │   ├── db.rs                 # 数据库操作
│   │   └── commands.rs           # Tauri 命令
│   └── Cargo.toml
├── package.json
└── README.md
```

## 开发指南

### 前置条件

1. 安装 **Node.js** (推荐 LTS 版本)
   - 下载地址：https://nodejs.org/
2. 安装 **Rust**
   - Windows 用户：下载并安装 https://www.rust-lang.org/tools/install
   - Mac/Linux 用户：`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
3. 安装 **Tauri 前置依赖**
   - 请参考：https://tauri.app/v1/guides/getting-started/prerequisites

### 安装步骤

1. 安装前端依赖：
   ```bash
   npm install
   ```

2. 启动开发服务器：
   ```bash
   npm run tauri dev
   ```

### 开发

- 前端开发：修改 `src/` 下的文件
- 后端开发：修改 `src-tauri/src/` 下的文件
- 数据库：SQLite 数据库将自动创建在用户数据目录下

## 设计文档

完整设计文档见：[DESIGN_DOC.md](./DESIGN_DOC.md)

## 项目计划

### Phase 1: 核心 MVP ✅ (进行中)
- [x] 项目框架搭建
- [ ] 错题录入界面
- [ ] AI 分析集成
- [ ] 本地数据库存储
- [ ] 错题列表展示

### Phase 2: 体验优化
- [ ] 拍照 OCR 识别
- [ ] 遗忘曲线复习
- [ ] PDF 导出
- [ ] 错题去重

### Phase 3: 商业化
- [ ] 微信小程序
- [ ] 学情报告
- [ ] 精准复习指引
- [ ] 付费会员

## 许可证

MIT
