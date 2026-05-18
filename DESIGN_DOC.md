# AI错题智能归纳助手 — 可落地框架设计文档

---

## 目录
1. [产品概述与目标](#1-产品概述与目标)
2. [核心功能矩阵](#2-核心功能矩阵)
3. [系统架构设计](#3-系统架构设计)
4. [技术选型与理由](#4-技术选型与理由)
5. [数据库设计](#5-数据库设计)
6. [API 接口设计](#6-api-接口设计)
7. [LLM 提示词工程](#7-llm-提示词工程)
8. [分阶段实施路线图](#8-分阶段实施路线图)
9. [风险与应对](#9-风险与应对)

---

## 1. 产品概述与目标

### 1.1 一句话定位
一站式智能错题整理系统，用 AI 替代学生手动抄录、分类、分析错题的全流程。

### 1.2 目标用户
| 阶段 | 用户 | 规模 |
|------|------|------|
| Phase 1 MVP | 开发者女儿（个人使用） | 1人 |
| Phase 2 内测 | 同班同学/家长群 | 10-50人 |
| Phase 3 商业化 | 微信小程序公开用户 | 千人+ |

### 1.3 核心价值主张
- **省时**：拍照即录入，告别手抄错题本
- **精准**：AI 定位错误根因（粗心/知识漏洞/思路错误），不是笼统的"做错了"
- **闭环**：分析 → 同类题强化 → 遗忘曲线复习 → 薄弱点报告，完整学习闭环
- **指引**：精准定位教材章节（具体到第X册、第X单元、第X节），告别盲目复习

---

## 2. 核心功能矩阵

| 编号 | 功能 | 输入 | 输出 | Phase |
|------|------|------|------|-------|
| F1 | 文字录入错题 | 题目文本 + 错误答案 | 结构化错题记录 | P1 |
| F2 | 拍照OCR录入 | 题目照片 | 识别文本 + 错题记录 | P2 |
| F3 | 智能错因分析 | 错题记录 | 错因分类 + 详细解析 | P1 |
| F4 | 考点拆解 | 错题记录 | 考点标签 + 解题步骤 | P1 |
| F5 | 自动打标签 | 错题记录 | 学科/题型/知识点/难度标签 | P1 |
| F6 | 同类题推荐 | 错题记录 | 3道同类练习题 | P2 |
| F7 | 遗忘曲线复习 | 错题库 | 每日复习任务列表 | P2 |
| F8 | 导出错题本 | 筛选条件 | PDF（无答案版/完整版） | P2 |
| F9 | 学情报告 | 时间范围 | 薄弱点雷达图 + 建议 | P3 |
| F10 | 批量整卷导入 | 多道错题 | 批量错题记录 | P3 |
| F11 | 人工修正 | AI分析结果 | 可编辑修正的解析、考点、标签 | P1 |
| F12 | 错题去重 | 重复题目 | 自动检测并提示合并 | P2 |
| F13 | 数据备份 | 全部数据 | 一键备份/恢复 SQLite 文件 | P1 |
| F14 | 精准复习指引 | 薄弱点分析 | 具体教材章节定位 + 复习路径 | P3 |

---

## 3. 系统架构设计

### 3.1 Phase 1 架构（桌面版 MVP）

```
┌─────────────────────────────────────────────────────┐
│                    Desktop App                        │
│              (Tauri + React + TypeScript)             │
│                                                       │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │ 录入模块  │  │ 分析引擎  │  │ 错题本管理         │  │
│  │ 文字输入  │  │ LLM调用  │  │ 查看/搜索/筛选/导出 │  │
│  │ 草稿保存  │  │ 异常处理  │  │                   │  │
│  └──────────┘  └────┬─────┘  └───────────────────┘  │
│                     │                                 │
│              本地 SQLite                              │
│           (加密存储 API Key)                          │
└─────────────────────┼─────────────────────────────────┘
                      │ HTTPS
┌─────────────────────▼─────────────────────────────────┐
│                  External APIs                         │
│  ┌──────────────┐  ┌──────────────────────────────┐  │
│  │ DeepSeek API  │  │ 百度OCR API（Phase 2 接入）   │  │
│  │ 错因分析      │  │ 拍照识别                      │  │
│  │ 考点拆解      │  │                              │  │
│  │ 同类题生成    │  │                              │  │
│  │ 重试+降级    │  │                              │  │
│  └──────────────┘  └──────────────────────────────┘  │
└───────────────────────────────────────────────────────┘
```

**选择 Tauri 而非 Electron 的理由：**
- 安装包体积小（~5MB vs ~120MB）
- 内存占用低，适合学生电脑
- Rust 后端性能好，适合本地数据处理
- 前端代码（React）100% 可复用到 Phase 2 的 Web 版

**API Key 安全存储方案：**
- 应用首次启动引导用户输入 API Key
- Key 存储在加密的本地配置文件（使用系统级加密）
- 不在编译二进制中硬编码任何密钥

### 3.2 Phase 3 架构（商业化在线版）

```
┌──────────────────────────────────────────────────┐
│                 前端层                             │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐ │
│  │ 微信小程序  │  │  Web App   │  │  管理后台   │ │
│  │ (Taro)     │  │ (React)    │  │ (React)    │ │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘ │
└────────┼───────────────┼───────────────┼─────────┘
         └───────────────┼───────────────┘
                         │ HTTPS
┌────────────────────────▼──────────────────────────┐
│                   API Gateway                       │
│              (Nginx / Kong / Traefik)               │
└────────────────────────┬──────────────────────────┘
                         │
┌────────────────────────▼──────────────────────────┐
│                   核心服务层                         │
│                                                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │ 用户服务  │ │ 错题服务  │ │ AI 分析服务       │  │
│  │ - 登录   │ │ - CRUD   │ │ - LLM 调度        │  │
│  │ - 权限   │ │ - 搜索   │ │ - 提示词管理       │  │
│  │ - 会员   │ │ - 去重   │ │ - 结果缓存         │  │
│  │ - 数据迁移│ │ - 标签   │ │ - 降级策略         │  │
│  └──────────┘ └──────────┘ └──────────────────┘  │
│                                                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │ 题库服务  │ │ 复习服务  │ │ 导出服务          │  │
│  │ - 题目库 │ │ - 遗忘曲线│ │ - PDF 生成        │  │
│  │ - 相似题 │ │ - 精准指引│ │ - Word 生成       │  │
│  │ - 知识点 │ │ - 推送   │ │ - 排版引擎        │  │
│  │ - 教材库 │ │ - 统计   │ │                  │  │
│  └──────────┘ └──────────┘ └──────────────────┘  │
│                                                    │
│  ┌──────────────────────────────────────────────┐  │
│  │              报表服务                          │  │
│  │  - 学情分析 - 薄弱点识别 - 趋势图              │  │
│  │  - 精准复习路径 - 教材章节关联                │  │
│  └──────────────────────────────────────────────┘  │
└────────────────────────┬──────────────────────────┘
                         │
┌────────────────────────▼──────────────────────────┐
│                    数据层                           │
│  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │
│  │PostgreSQL │  │  Redis    │  │  OSS 对象存储   │  │
│  │ 主数据库  │  │ 缓存+队列 │  │  图片/文件导出  │  │
│  └──────────┘  └──────────┘  └────────────────┘  │
└───────────────────────────────────────────────────┘
```

---

## 4. 技术选型与理由

### 4.1 前端

| 技术 | 用途 | Phase 1 | Phase 3 | 理由 |
|------|------|---------|---------|------|
| React 18 | UI 框架 | ✅ | ✅ | 生态最大，Taro 兼容 |
| TypeScript | 类型安全 | ✅ | ✅ | 减少运行时错误 |
| TailwindCSS | 样式 | ✅ | ✅ | 快速开发，响应式 |
| Zustand | 状态管理 | ✅ | ✅ | 比 Redux 轻量 |
| Tauri | 桌面壳 | ✅ | ❌ | 轻量跨平台桌面端 |
| Taro | 小程序框架 | ❌ | ✅ | React 语法写小程序 |
| React-PDF | PDF 预览 | ✅ | ✅ | 错题本预览 |
| KaTeX | 数学公式渲染 | ✅ | ✅ | 轻量级公式渲染 |

### 4.2 后端

| 技术 | 用途 | Phase 1 | Phase 3 | 理由 |
|------|------|---------|---------|------|
| SQLite | 本地存储 | ✅ | ❌ | 零配置，单文件，适合个人 |
| **sqlx** (Rust) | ORM | ✅ | ❌ | 类型安全 SQL，Phase1 使用 |
| Go + Gin | API 服务 | ❌ | ✅ | 高性能，部署简单，学习成本低 |
| **GORM** (Go) | ORM | ❌ | ✅ | Go 生态主流 ORM |
| PostgreSQL | 生产数据库 | ❌ | ✅ | 稳定，支持全文搜索 |
| Redis | 缓存/队列 | ❌ | ✅ | LLM结果缓存，复习任务队列 |

### 4.3 AI / 外部服务

| 服务 | 用途 | 价格 | 备注 |
|------|------|------|------|
| **DeepSeek V3** | 核心 LLM（错因分析、考点拆解、同类题生成） | ¥1/百万token 输入，¥2/百万token 输出 | 性价比极高，中文能力一流 |
| **百度OCR** | 拍照识别题目 | 每日500次免费 | 准确率高，支持公式识别 |
| **通义千问** | 备用 LLM | 有免费额度 | 稳定性备份，降级使用 |

### 4.4 LLM 异常处理配置

```typescript
interface LLMConfig {
  timeout: 30000,                    // 超时30秒
  maxRetries: 3,                     // 最多重试3次
  retryDelay: 1000,                  // 重试间隔1秒（指数退避：1s, 2s, 4s）
  fallbackLLM: 'qwen',               // 降级到通义千问
  cacheResults: true,                // 缓存已分析结果，避免重复调用
}
```

### 4.5 LLM + OCR 成本估算

```
按每次错题分析计算：
  输入：题目 + 错误答案 ≈ 500 tokens
  输出：分析 + 解析 + 同类题 ≈ 1500 tokens
  单次成本：(500×1 + 1500×2) / 1000000 = ¥0.0035

一个学生每天处理10道错题：
  日成本：¥0.035
  月成本：≈ ¥1
  年成本：≈ ¥12

OCR 成本（Phase 2）：
  每天拍照10张 → 免费额度内（500次/天）
  超出部分：¥5/1000次

商业化后（1000用户，每人每天10题）：
  LLM 日成本：¥35
  OCR 日成本：≈ ¥0（免费额度内）
  月成本：≈ ¥1000
```

---

## 5. 数据库设计

### 5.1 核心表结构（优化版）

#### 错此题主表 `wrong_questions`

```sql
CREATE TABLE wrong_questions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,  -- 自增整数主键，性能更好
    uuid            TEXT UNIQUE NOT NULL,              -- 外部引用的UUID
    user_id         TEXT NOT NULL DEFAULT 'local',     -- 用户ID，Phase1本地单用户填'local'

    subject         TEXT NOT NULL,                     -- 学科：math/chinese/english/physics/chemistry/biology/politics/history/geography
    question_text   TEXT NOT NULL,                     -- 原题内容（文本）
    question_images TEXT,                               -- 原题图片URL列表，JSON数组
    wrong_answer    TEXT NOT NULL,                     -- 学生的错误答案
    correct_answer  TEXT,                               -- 正确答案（AI分析后填充）

    -- AI 分析结果（支持人工修正）
    error_type      TEXT,                               -- 错因类型：careless/knowledge_gap/thinking_error/other
    error_detail    TEXT,                               -- 错因详细说明
    error_modified  INTEGER DEFAULT 0,                   -- 人工修正标志：0=AI分析, 1=已人工修正
    knowledge_points TEXT,                              -- 考点标签，JSON数组
    difficulty      TEXT,                               -- 难度：easy/medium/hard

    -- 解析内容（支持人工修正）
    solution_steps  TEXT,                              -- 解题步骤，JSON数组 [{step_num, content, key_point}]
    solution_modified INTEGER DEFAULT 0,                -- 人工修正标志
    tips            TEXT,                               -- 答题技巧与避坑要点
    tips_modified   INTEGER DEFAULT 0,                  -- 人工修正标志

    -- 教材章节映射（新增）
    textbook_id     TEXT,                               -- 关联教材表
    chapter_path    TEXT,                               -- 章节路径，如："第1册/第3章/第2节"
    chapter_title   TEXT,                               -- 章节标题，如："集合的基本运算"
    mapping_confidence REAL DEFAULT 0,                   -- AI匹配置信度

    -- 同类题
    similar_questions TEXT,                             -- 同类题，JSON数组 [{question, answer, hint}]
    similar_generated INTEGER DEFAULT 0,                -- 同类题是否已生成

    -- 标签
    question_type   TEXT,                               -- 题型：choice/fill/calculation/essay/...
    tags            TEXT,                                -- 自定义标签，JSON数组

    -- 复习跟踪
    review_count    INTEGER DEFAULT 0,                  -- 已复习次数
    review_stage    INTEGER DEFAULT 0,                  -- 当前遗忘曲线阶段 0-7
    next_review_at  DATETIME,                            -- 下次复习时间（优化：使用DATETIME）
    last_review_at  DATETIME,                            -- 上次复习时间
    mastered        INTEGER DEFAULT 0,                  -- 是否已掌握 0/1

    -- 元数据
    source          TEXT,                               -- 来源：试卷名/练习册名/手动输入
    batch_id        TEXT,                               -- 批次ID（批量导入用）
    question_hash   TEXT,                               -- 题目内容哈希（用于去重检测）
    created_at      DATETIME NOT NULL,                  -- 创建时间（优化：使用DATETIME）
    updated_at      DATETIME NOT NULL                   -- 更新时间
);

CREATE INDEX idx_wq_user ON wrong_questions(user_id);
CREATE INDEX idx_wq_subject ON wrong_questions(subject);
CREATE INDEX idx_wq_error_type ON wrong_questions(error_type);
CREATE INDEX idx_wq_next_review ON wrong_questions(next_review_at);
CREATE INDEX idx_wq_mastered ON wrong_questions(mastered);
CREATE INDEX idx_wq_created ON wrong_questions(created_at);
CREATE INDEX idx_wq_hash ON wrong_questions(question_hash);  -- 去重索引
CREATE INDEX idx_wq_chapter ON wrong_questions(textbook_id, chapter_path);  -- 章节查询索引
```

#### 复习记录表 `review_logs`

```sql
CREATE TABLE review_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid            TEXT UNIQUE NOT NULL,
    question_id     TEXT NOT NULL,
    review_date     DATETIME NOT NULL,                  -- 复习日期时间
    result          TEXT NOT NULL,                       -- 复习结果：correct/wrong/forgot
    user_note       TEXT,                               -- 用户笔记
    FOREIGN KEY (question_id) REFERENCES wrong_questions(uuid)
);

CREATE INDEX idx_rl_question ON review_logs(question_id);
CREATE INDEX idx_rl_date ON review_logs(review_date);
```

#### 应用配置表 `app_config`（新增）

```sql
CREATE TABLE app_config (
    id              INTEGER PRIMARY KEY,
    user_id         TEXT DEFAULT 'local',
    api_key_deepseek TEXT,                              -- 加密存储的DeepSeek API Key
    api_key_ocr     TEXT,                               -- 加密存储的OCR API Key
    active_llm      TEXT DEFAULT 'deepseek',            -- 当前启用的LLM：deepseek/qwen
    created_at      DATETIME NOT NULL,
    updated_at      DATETIME NOT NULL
);
```

#### 教材章节表 `textbooks`（新增）

```sql
CREATE TABLE textbooks (
    id              TEXT PRIMARY KEY,
    subject         TEXT NOT NULL,
    grade           TEXT NOT NULL,                      -- 年级：初一、高一
    textbook_name   TEXT NOT NULL,                      -- 教材名称：人教版数学必修一
    publisher       TEXT,                               -- 出版社
    chapters        TEXT NOT NULL,                      -- JSON：章节树结构
    created_at      DATETIME NOT NULL
);

CREATE INDEX idx_tb_subject ON textbooks(subject);
CREATE INDEX idx_tb_grade ON textbooks(grade);
```

#### Phase 3 用户表（新增 user_id 关联）

```sql
CREATE TABLE users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid            TEXT UNIQUE NOT NULL,
    openid          TEXT UNIQUE,                        -- 微信openid
    nickname        TEXT,
    avatar_url      TEXT,
    role            TEXT DEFAULT 'student',             -- student/teacher/parent
    membership      TEXT DEFAULT 'free',                 -- free/vip
    created_at      DATETIME NOT NULL
);

-- 科目配置表（支持自定义标签体系）
CREATE TABLE subject_configs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid            TEXT UNIQUE NOT NULL,
    user_id         TEXT,
    subject         TEXT NOT NULL,
    custom_tags     TEXT,                               -- JSON 自定义标签
    FOREIGN KEY (user_id) REFERENCES users(uuid)
);
```

### 5.2 实体关系图（ERD）

```
┌──────────┐        ┌───────────────┐        ┌────────────┐
│   users   │        │wrong_questions│        │ textbooks  │
│           │1    n  │               │  1   n │            │
│  id       ├────────┤  user_id (FK) ├────────┤  id        │
│  uuid     │        │  subject      │        │  subject   │
│  openid   │        │  chapter_path │        │  chapters  │
│  nickname │        │  textbook_id  │        │  ...       │
│  ...      │        │  ...          │        └────────────┘
└──────────┘        └───────┬───────┘
                            │ 1
                            │
                            │ n
                    ┌───────▼───────┐
                    │  review_logs   │
                    │                │
                    │  question_id   │
                    │  result        │
                    │  review_date   │
                    └────────────────┘
```

---

## 6. API 接口设计

### 6.1 Phase 1 本地API（Tauri Commands）

Phase 1 不使用 HTTP API，而是通过 Tauri Command（Rust → JS Bridge）调用：

```typescript
// 错题录入 & AI 分析（核心Command）
interface AddWrongQuestionInput {
  subject: string;          // 学科
  questionText: string;     // 题目文本
  wrongAnswer: string;      // 错误答案
  source?: string;          // 来源
  saveDraft?: boolean;       // 是否保存草稿
}

interface WrongQuestionOutput {
  id: number;               // 整数主键
  uuid: string;             // 外部引用UUID
  subject: string;
  questionText: string;
  wrongAnswer: string;
  correctAnswer: string;    // AI 填充
  errorType: string;        // AI 填充
  errorDetail: string;      // AI 填充
  errorModified: boolean;   // 是否人工修正
  knowledgePoints: string[];
  difficulty: string;
  solutionSteps: Array<{step: number; content: string; highlight: string}>;
  solutionModified: boolean;
  tips: string;
  tipsModified: boolean;
  textbookId: string;       // 教材ID
  chapterPath: string;      // 章节路径
  chapterTitle: string;     // 章节标题
  similarQuestions: Array<{question: string; answer: string; hint: string}>;
  questionType: string;
  createdAt: string;
}

interface Commands {
  // 错题 CRUD
  addQuestion(input: AddWrongQuestionInput): Promise<WrongQuestionOutput>;
  getQuestion(id: string): Promise<WrongQuestionOutput>;
  updateQuestion(id: string, data: Partial<WrongQuestionOutput>): Promise<void>;
  deleteQuestion(id: string): Promise<void>;
  listQuestions(filters: {
    subject?: string;
    errorType?: string;
    mastered?: boolean;
    keyword?: string;
    chapterPath?: string;   // 新增：按章节筛选
  }): Promise<WrongQuestionOutput[]>;

  // 人工修正
  correctAnalysis(id: string, corrections: {
    errorType?: string;
    errorDetail?: string;
    knowledgePoints?: string[];
    solutionSteps?: string;
    tips?: string;
  }): Promise<void>;

  // 错题去重
  checkDuplicate(questionText: string): Promise<string | null>;  // 返回重复ID或null

  // 草稿管理
  saveDraft(input: Partial<AddWrongQuestionInput>): Promise<string>;  // 返回草稿ID
  loadDraft(): Promise<AddWrongQuestionInput | null>;
  clearDraft(): Promise<void>;

  // 复习
  getTodayReviews(): Promise<WrongQuestionOutput[]>;
  submitReview(questionId: string, result: 'correct' | 'wrong' | 'forgot'): Promise<void>;

  // 导出
  exportPdf(questionIds: string[], mode: 'no_answer' | 'full'): Promise<string>;
  exportData(): Promise<string>;  // 数据备份导出

  // 报表
  getStudyReport(subject?: string): Promise<StudyReport>;

  // API Key 配置
  saveApiKey(provider: 'deepseek' | 'ocr', apiKey: string): Promise<void>;
  getApiKeyStatus(): Promise<{deepseek: boolean; ocr: boolean}>;
}
```

### 6.2 Phase 3 RESTful API（Go + Gin）

```
Base URL: https://api.wrongbook.cn/v1

# 认证
POST   /auth/login              # 微信登录
GET    /auth/profile            # 用户信息

# 错题 CRUD
POST   /questions               # 录入错题（含AI分析）
POST   /questions/batch         # 批量导入
GET    /questions               # 错题列表（分页+筛选）
GET    /questions/:id           # 错题详情
PUT    /questions/:id           # 更新错题（含人工修正）
DELETE /questions/:id           # 删除错题

# OCR
POST   /questions/ocr           # OCR识别（图片→文本）

# 错题去重
GET    /questions/check-duplicate?hash=xxx  # 检测重复

# 草稿
POST   /drafts                  # 保存草稿
GET    /drafts                  # 获取草稿
DELETE /drafts                  # 清除草稿

# 复习
GET    /review/today            # 今日复习列表
POST   /review/:questionId      # 提交复习结果

# 导出
GET    /export/pdf              # 导出PDF错题本
GET    /export/word             # 导出Word错题本
GET    /export/backup           # 数据备份

# 报表
GET    /report/subject/:subject # 单科学情报告
GET    /report/overall          # 全科综合报告

# 教材章节
GET    /textbooks               # 教材列表
GET    /textbooks/:id/chapters  # 章节树结构
GET    /textbooks/:id/questions # 按章节查错题

# 复习指引
GET    /guidance/weak-points    # 薄弱点分析
GET    /guidance/review-path    # 精准复习路径

# 学科配置
GET    /subjects                # 学科配置
PUT    /subjects/:id            # 更新学科配置

# API Key 配置（管理员）
POST   /admin/api-keys          # 配置API Key
```

---

## 7. LLM 提示词工程

### 7.1 核心分析 Prompt（优化版）

```
## 系统指令

你是一位资深的中国K12教学专家，擅长分析学生错题。你的任务是：
1. 精准判断错误类型
2. 拆解考点和知识体系
3. 提供标准解题步骤
4. 生成同考点同类练习题
5. 关联教材具体章节（这是关键功能）

## 输出要求

严格按以下JSON格式输出，不要任何额外文字：

{
  "subject": "学科",
  "correctAnswer": "正确答案",
  "errorType": "careless|knowledge_gap|thinking_error|other",
  "errorDetail": "详细错因分析（50-200字）",
  "knowledgePoints": ["考点1", "考点2"],
  "difficulty": "easy|medium|hard",
  "questionType": "choice|fill|calculation|proof|essay|reading|other",

  "textbookMapping": {
    "textbookId": "教材ID，如：math_r1s",
    "chapterPath": "章节路径，如：第1册/第3章/第2节",
    "chapterTitle": "章节标题，如：集合的基本运算",
    "keywords": ["集合", "交集", "并集", "补集"]
  },

  "reviewGuidance": {
    "immediate": "立即要复习的内容",
    "medium": "中期需要掌握的内容",
    "path": ["复习路径步骤1", "复习路径步骤2", "复习路径步骤3"]
  },

  "solutionSteps": [
    {
      "step": 1,
      "content": "解题步骤描述",
      "highlight": "本步关键点/易错提醒"
    }
  ],
  "tips": "答题技巧与避坑要点（30-100字）",

  "similarQuestions": [
    {
      "question": "同类练习题题干",
      "answer": "答案",
      "hint": "解题提示"
    }
  ]
}

## 错因判断规则

- careless（粗心失误）：计算错误、看错条件、抄错数字、单位遗漏
  特征：学生本应能做对，正确思路与错误答案仅差在细节
- knowledge_gap（知识漏洞）：公式没记住、概念混淆、不知道解题方法
  特征：学生完全不会或方向错误，暴露知识盲区
- thinking_error（思路错误）：解题方向错误、推理逻辑有误、不会转化
  特征：学生写了过程但方向不对，不是知识不知道而是用错了

## 教材章节映射规则

请根据题目内容，尽可能精确匹配到具体教材章节：

数学科目：
- 人教版数学必修一：集合、函数概念、函数性质
- 人教版数学必修二：立体几何、解析几何
- 人教版数学选修：数列、导数、概率统计

语文科目：
- 拼音、字词、成语、病句、标点、修辞、文学常识

英语科目：
- 词汇、语法、阅读理解、写作

物理科目：
- 力学、热学、电学、光学、原子物理

化学科目：
- 基本概念、元素化合物、有机化学、实验

## 输入格式

学科：{subject}
教材版本：{textbook}（可选，默认人教版）
题目：{question}
学生错误答案：{wrong_answer}
```

### 7.2 批量试卷导入 Prompt

```
## 系统指令

你是一位教学助手。用户会发送一张试卷中所有错题的文本。
请逐题分析，输出JSON数组，每道题遵循单题分析格式。

## 输出格式

[
  { /* 题1分析结果 */ },
  { /* 题2分析结果 */ },
  ...
]

## 输入

{试卷内容，包含多道错题}
```

### 7.3 精准复习路径生成 Prompt

```
## 系统指令

基于学生的错题历史，生成精准的复习路径。

## 输入

错题列表（含知识点、错误类型、教材章节）：
{question_history}

学生年级：{grade}
科目：{subject}

## 输出

{
  "weakPoints": [
    {
      "chapterPath": "第1册/第3章/第2节",
      "chapterTitle": "集合的基本运算",
      "questionCount": 5,
      "errorRate": 0.6,
      "mainErrorType": "knowledge_gap"
    }
  ],
  "reviewPath": [
    {
      "step": 1,
      "chapterPath": "第1册/第1章/第1节",
      "chapterTitle": "集合的含义与表示",
      "reason": "前置知识，需要先掌握",
      "priority": 1
    },
    {
      "step": 2,
      "chapterPath": "第1册/第1章/第2节",
      "chapterTitle": "集合间的基本关系",
      "reason": "前置知识",
      "priority": 2
    },
    {
      "step": 3,
      "chapterPath": "第1册/第1章/第3节",
      "chapterTitle": "集合的基本运算",
      "reason": "核心薄弱点",
      "priority": 3
    }
  ]
}
```

---

## 8. 分阶段实施路线图（更新版）

### Phase 1：核心闭环 MVP（预计2-3周）

```
目标：能录入 → 能分析 → 能查看 → 能用起来
```

| 编号 | 任务 | 工期 | 产出物 |
|------|------|------|--------|
| P1.1 | 项目脚手架搭建 | 1天 | Tauri + React + SQLite 项目 |
| P1.2 | SQLite 数据库初始化 | 0.5天 | 建表脚本 + sqlx ORM 配置 |
| P1.3 | DeepSeek API 对接模块 | 1天 | LLM 调用封装 + JSON解析 + 异常处理 |
| P1.4 | API Key 安全配置模块 | 0.5天 | 加密存储 + 首次配置引导 |
| P1.5 | 错题录入页面 | 1天 | 表单页（学科、题目、错答）+ 草稿保存 |
| P1.6 | AI 分析引擎 | 2天 | Prompt 模板 + 结果解析 + 存储 + 教材章节映射 |
| P1.7 | 人工修正功能 | 1天 | 可编辑修正 AI 分析结果 |
| P1.8 | 错题列表 + 详情页 | 1.5天 | 筛选、搜索、分页、按章节查看 |
| P1.9 | 基础复习提醒 | 1天 | 今日复习列表 + 简单打卡 |
| P1.10 | 数据备份功能 | 0.5天 | SQLite 文件导出/导入 |

### Phase 2：体验完整化（预计1-2周）

| 编号 | 任务 | 工期 | 产出物 |
|------|------|------|--------|
| P2.1 | 百度OCR 接入 | 1天 | 拍照→文字识别→自动填充 |
| P2.2 | 遗忘曲线算法 | 0.5天 | 艾宾浩斯复习间隔计算（答对延长/答错重置） |
| P2.3 | 错题去重检测 | 0.5天 | 哈希检测 + 合并提示 |
| P2.4 | PDF 导出引擎 | 1.5天 | 无答案版 + 完整版排版 + 公式渲染 |
| P2.5 | 同类题推荐优化 | 1天 | Prompt 优化 + 题目去重 |
| P2.6 | 教材章节库 | 2天 | 主流教材章节数据录入 |

### Phase 3：商业化准备（预计4-6周）

| 编号 | 任务 | 工期 | 产出物 |
|------|------|------|--------|
| P3.1 | Go 后端服务搭建 | 3天 | Gin 项目 + 数据库迁移 |
| P3.2 | 用户系统（微信登录） | 2天 | OAuth 对接 + 本地数据迁移 |
| P3.3 | 错题 CRUD 全部迁移 | 3天 | RESTful API |
| P3.4 | 精准复习指引模块 | 3天 | 章节映射 + 复习路径生成 |
| P3.5 | 学情报告模块 | 2天 | 薄弱点雷达图 + 趋势分析 |
| P3.6 | 微信小程序开发 | 5天 | Taro 项目 + 核心页面 |
| P3.7 | 部署上线（域名、服务器、CI/CD） | 2天 | Docker + Nginx |
| P3.8 | 付费模型开发 | 2天 | 免费额度 + VIP 订阅 |

---

## 9. 风险与应对（更新版）

| 风险 | 影响 | 概率 | 应对策略 |
|------|------|------|----------|
| LLM API 不稳定/限流 | 核心功能不可用 | 中 | ① 接入通义千问作为备用 ② 错误重试机制（3次指数退避）③ 本地缓存已分析结果 ④ 降级提示用户稍后再试 |
| OCR 识别不准确（尤其数学公式） | 分析质量下降 | 中 | ① 识别后可人工修正 ② 选用支持公式识别的OCR服务 ③ LaTeX公式专用识别 |
| 同类题生成质量不稳定 | 学习效果打折 | 高 | ① Phase 1 先不强制同类题 ② 逐步建立自有题库 ③ 人工审核机制 ④ 用户可标记低质量题目 |
| 教材章节映射不准确 | 复习指引失效 | 中 | ① 提供置信度指标 ② 用户可手动修正章节映射 ③ 逐步优化映射准确率 |
| 数据丢失 | 用户流失 | 低 | ① Phase 1 实现一键备份功能 ② 草稿自动保存防丢失 |
| API Key 泄露 | 成本损失 | 低 | ① 不硬编码Key ② 加密存储 ③ 限制IP调用（Phase 3） |
| 商业化政策风险 | 小程序审核不通过 | 低 | ① 避免教育焦虑营销 ② 明确"辅助工具"定位 ③ 合规资质 |

---

## 附录A：目录结构规划（更新版）

```
ai-wrong-question-assistant/
├── src/                          # 前端源码
│   ├── components/               # React 组件
│   │   ├── QuestionInput/        # 录入表单
│   │   ├── QuestionCard/         # 错题卡片
│   │   ├── QuestionDetail/       # 错题详情（分析结果）
│   │   ├── QuestionList/         # 错题列表
│   │   ├── ReviewCard/           # 复习卡片
│   │   ├── ExportDialog/         # 导出对话框
│   │   ├── ReportPanel/          # 学情面板
│   │   ├── ChapterTree/          # 章节树组件（新增）
│   │   ├── ReviewPath/           # 复习路径组件（新增）
│   │   └── ApiKeySetup/          # API Key 配置向导（新增）
│   ├── pages/
│   │   ├── HomePage.tsx          # 首页/仪表盘
│   │   ├── AddQuestionPage.tsx   # 录入页
│   │   ├── QuestionListPage.tsx  # 题库页
│   │   ├── ReviewPage.tsx        # 复习页
│   │   ├── ReportPage.tsx        # 报告页
│   │   ├── SettingsPage.tsx      # 设置页（API Key 配置）
│   │   └── BackupPage.tsx        # 备份页（新增）
│   ├── stores/                   # Zustand 状态
│   ├── services/
│   │   ├── llm.ts                # LLM API 封装（含重试、降级）
│   │   └── ocr.ts                # OCR API 封装
│   ├── utils/
│   │   ├── ebbinghaus.ts         # 遗忘曲线算法（完善）
│   │   ├── export-pdf.ts         # PDF 生成（含公式）
│   │   ├── encryption.ts         # API Key 加密（新增）
│   │   ├── deduplication.ts      # 错题去重（新增）
│   │   └── question-hash.ts      # 题目哈希（新增）
│   └── App.tsx
├── src-tauri/                    # Tauri 后端（Rust）
│   ├── src/
│   │   ├── main.rs
│   │   ├── db.rs                 # SQLite 操作（使用 sqlx）
│   │   ├── commands.rs           # Tauri Commands
│   │   ├── llm.rs                # LLM 调用（含异常处理）
│   │   ├── ocr.rs                # OCR 调用
│   │   ├── crypto.rs             # 加密/解密（新增）
│   │   └── backup.rs             # 数据备份（新增）
│   └── Cargo.toml
├── server/                       # Phase 3 Go 后端
│   ├── cmd/
│   ├── internal/
│   │   ├── handler/
│   │   ├── service/
│   │   ├── repository/
│   │   └── model/
│   ├── migrations/
│   └── go.mod
├── data/
│   ├── textbooks/               # 教材章节数据（JSON）
│   │   ├── math_r1s.json         # 人教版数学必修一
│   │   ├── math_r2s.json         # 人教版数学必修二
│   │   └── ...
│   └── backup/                  # 备份文件存储
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 附录B：关键决策记录（ADR）

### ADR-001: 选择 DeepSeek 作为主 LLM
- **决定**：使用 DeepSeek V3 API 作为所有 AI 分析的核心引擎
- **背景**：需要低成本、高质量的中文教育内容分析
- **备选**：GPT-4o（太贵）、ChatGLM（分析深度不足）、通义千问（作为备用较合适）
- **结论**：DeepSeek 性价比最优，中文教育场景表现优秀，价格仅为 GPT-4o 的 1/50

### ADR-002: Phase 1 不建后端服务
- **决定**：Phase 1 使用 Tauri 直接调用 LLM API，不搭建独立后端
- **背景**：目标仅是个人使用，建后端服务增加运维负担
- **结论**：
  - API Key 引导用户输入，不硬编码
  - 存储在加密的本地配置文件
  - 架构上保留 `services/` 抽象层，后续可无缝切换到后端

### ADR-003: 先不做微信小程序
- **决定**：Phase 1-2 仅做桌面端，Phase 3 再做小程序
- **背景**：小程序审核、支付、合规成本高，不适合快速验证
- **结论**：React 代码通过 Taro 可 80% 复用到小程序，技术债务可控

### ADR-004: 新增精准复习指引功能
- **决定**：Phase 1-2 不实现，Phase 3 实现教材章节映射 + 复习路径
- **背景**：用户追问是否支持"具体到第几册、第几单元、第几节的精准复习"
- **结论**：
  - Phase 1 先完成核心 AI 分析功能
  - Phase 2 准备教材章节数据
  - Phase 3 实现章节映射 + 复习路径生成
  - 需要建立教材知识点映射库

### ADR-005: 数据库主键使用自增整数
- **决定**：使用 INTEGER PRIMARY KEY AUTOINCREMENT 作为主键，UUID 作为外部引用
- **背景**：原设计使用 TEXT UUID 作为主键，查询性能和索引效率不佳
- **结论**：
  - 主键使用自增整数（性能好、索引小）
  - UUID 作为外部引用字段（跨系统对接）
  - Phase 3 迁移 PostgreSQL 时使用 BIGSERIAL

---

## 附录C：遗忘曲线算法详细设计

### C.1 算法原理

基于艾宾浩斯遗忘曲线，复习间隔递增：

| 阶段 | 间隔天数 | 典型复习时间点 |
|------|----------|----------------|
| 0 | 1天 | 第1次复习 |
| 1 | 2天 | 第2次复习 |
| 2 | 4天 | 第3次复习 |
| 3 | 7天 | 第4次复习 |
| 4 | 15天 | 第5次复习 |
| 5 | 30天 | 第6次复习 |
| 6 | 60天 | 第7次复习 |
| 7 | 90天 | 完全掌握 |

### C.2 复习结果影响

```typescript
function calculateNextReview(currentStage: number, result: 'correct' | 'wrong' | 'forgot'): {
  newStage: number;
  nextReviewDays: number;
} {
  switch (result) {
    case 'correct':
      // 答对：进入下一阶段，间隔翻倍
      const newStage = Math.min(currentStage + 1, 7);
      const nextReviewDays = getIntervalDays(newStage);
      return { newStage, nextReviewDays };

    case 'wrong':
      // 答错：回到阶段0
      return { newStage: 0, nextReviewDays: 1 };

    case 'forgot':
      // 忘记：退回到上一阶段
      const prevStage = Math.max(currentStage - 1, 0);
      const prevDays = getIntervalDays(prevStage);
      return { newStage: prevStage, nextReviewDays: prevDays };

    default:
      return { newStage: currentStage, nextReviewDays: 1 };
  }
}

function getIntervalDays(stage: number): number {
  const intervals = [1, 2, 4, 7, 15, 30, 60, 90];
  return intervals[stage];
}
```

---

## 附录D：数据备份与恢复

### D.1 备份策略

- **自动备份**：每次应用关闭时自动备份
- **手动备份**：用户可随时手动触发完整备份
- **备份格式**：SQLite 数据库文件 + 配置文件 ZIP 包

### D.2 恢复流程

1. 用户选择备份文件（.zip）
2. 系统验证备份文件完整性
3. 提示用户确认（会覆盖现有数据）
4. 解压并恢复到 SQLite 文件
5. 验证数据完整性

### D.3 备份文件命名

```
wrongbook_backup_YYYYMMDD_HHMMSS.zip
```

---

*文档版本: v2.0 | 最后更新: 2025年*

*主要更新内容：*
- *修复数据库设计问题（user_id、时间字段、主键优化）*
- *新增 API Key 安全存储方案*
- *新增人工修正、草稿保存、错题去重、数据备份功能*
- *新增精准复习指引功能（F14）*
- *完善遗忘曲线算法*
- *补充 LLM 异常处理配置*
- *更新实施路线图和风险评估*
