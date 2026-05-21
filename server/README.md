# AI 后端代理

这个目录是商业化架构的最小后端骨架。模型 API Key 只放在服务器环境变量里，前端只调用后台接口。

## 本地启动

1. 复制 `.env.example` 为 `.env`，填写后端环境变量。
2. 在当前目录运行：

```bash
npm run dev
```

启动后打开后台：

```text
http://localhost:8787/admin
```

默认管理密码来自 `server/.env` 的 `ADMIN_PASSWORD`。如果没有配置，本地开发默认是 `admin123`。正式部署必须修改。

前端 `.env` 配置：

```bash
VITE_AI_BACKEND_URL=http://localhost:8787
```

## 接口

- `POST /api/analyze-question`：错题分析，后端调用 DeepSeek。
- `POST /api/ocr`：OCR 识别预留接口。生产环境应接独立 OCR 服务，例如云 OCR、自建 PaddleOCR、RapidOCR 服务等。

当前前端在未配置 `VITE_AI_BACKEND_URL` 时，会使用模拟分析和本地 Tesseract OCR 作为开发降级能力。

## OCR 配置入口

入口不是用户前端页面，而是后端管理页：

```text
http://localhost:8787/admin
```

在后台输入 DeepSeek Key、OCR Key、模型名后点击保存，会写入 `server/config.local.json` 并立即生效，不需要重启服务。这个文件已经加入忽略列表，不应提交到代码仓库。

### 方案 A：MiniMax CLI OCR

MiniMax 中国版图片理解按官方文档应走 MCP/CLI 工具链。本项目后端已支持调用本机 `mmx vision describe`。

后台选择：

```text
OCR 模式：MiniMax CLI OCR
区域：中国版 cn
```

然后填入 MiniMax API Key 保存即可。

### 方案 B：接已有 OCR 服务

如果你已经有一个 OCR HTTP 服务，配置：

```bash
OCR_API_URL=https://your-ocr-service.example.com/api/ocr
OCR_API_KEY=your_ocr_service_key_here
```

后端会把图片转发给这个服务。该服务最好返回：

```json
{ "text": "识别出的题目文字" }
```

或：

```json
{ "result": "识别出的题目文字" }
```

### 方案 C：接视觉模型 API

如果你使用支持 `image_url` 的 OpenAI-compatible 视觉模型，配置：

```bash
OCR_VISION_BASE_URL=https://api.minimaxi.com/v1
OCR_VISION_API_KEY=your_vision_model_key_here
OCR_VISION_MODEL=MiniMax-M2.7
```

也可以换成其他兼容 `/chat/completions` 的视觉模型服务地址和模型名。MiniMax 中国版 Token Plan 的 Base URL 使用 `https://api.minimaxi.com/v1`。

### 前端连接后端

前端项目根目录 `.env` 配置：

```bash
VITE_AI_BACKEND_URL=http://localhost:8787
```

然后分别启动：

```bash
cd server
npm run dev
```

```bash
npm run dev
```
