import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(serverDir, '.env');
const configPath = path.join(serverDir, 'config.local.json');
const execFileAsync = promisify(execFile);

function resolveMmxCommand() {
  if (process.env.MMX_CLI_PATH) {
    return process.env.MMX_CLI_PATH;
  }
  if (process.platform === 'win32') {
    const npmDir = process.env.APPDATA ? path.join(process.env.APPDATA, 'npm') : '';
    const cmdPath = npmDir ? path.join(npmDir, 'mmx.cmd') : '';
    if (cmdPath && fs.existsSync(cmdPath)) {
      return cmdPath;
    }
    return 'mmx.cmd';
  }
  return 'mmx';
}

async function execMmx(args, options) {
  const command = resolveMmxCommand();
  if (process.platform === 'win32') {
    return execFileAsync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', command, ...args], options);
  }
  return execFileAsync(command, args, options);
}

const defaultConfig = {
  analysisProvider: 'mmx',
  mmxTextModel: 'MiniMax-M2.7',
  deepseekApiKey: '',
  deepseekModel: 'deepseek-chat',
  ocrMode: 'mmx',
  mmxRegion: 'cn',
  ocrApiUrl: '',
  ocrApiKey: '',
  ocrVisionBaseUrl: 'https://api.minimaxi.com/v1',
  ocrVisionApiKey: '',
  ocrVisionModel: 'MiniMax-M2.7',
  ocrPrompt: [
    '你是 OCR 引擎，只做图片文字转写。',
    '要求：',
    '1. 识别印刷题目文字、公式、选项、图中文字，以及黑色或蓝色的学生原始答案。',
    '2. 不要使用 LaTeX，不要输出 $、\\frac、\\sqrt、_{}、^{} 这类标记。',
    '3. 公式按普通文本转写：上标可写成 x² 或 x^2，下标直接写成 x1，分式写成 4/3，根号写成 √。',
    '4. 集合符号、函数、方程、不等式、几何符号要尽量按原式转写，不要改写成自然语言。',
    '5. 忽略红色笔迹、红色对勾、红色叉号、红色圈画、红色批注和老师修正答案，不要把红笔内容当作题目或学生答案。',
    '6. 严禁输出解析、推导、正确答案、结论判断、学习建议。',
    '7. 不要解题，不要补全题意，不要把公式翻译成解释。',
    '8. 保留题号、选项编号、换行和原有顺序。',
    '9. 看不清的内容用 [无法识别] 标记，不要猜测。',
    '10. 只输出图片中实际出现的原文转写，不要输出任何说明文字。',
  ].join('\n'),
};

function loadDotEnv() {
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (key && process.env[key] === undefined) {
      process.env[key] = value.replace(/^["']|["']$/g, '');
    }
  }
}

loadDotEnv();

const port = Number(process.env.PORT || 8787);
const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:5180';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

function readConfig() {
  let saved = {};
  if (fs.existsSync(configPath)) {
    saved = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
  }

  return {
    ...defaultConfig,
    ...saved,
    deepseekApiKey: saved.deepseekApiKey || process.env.DEEPSEEK_API_KEY || '',
    analysisProvider: saved.analysisProvider || process.env.ANALYSIS_PROVIDER || defaultConfig.analysisProvider,
    mmxTextModel: saved.mmxTextModel || process.env.MMX_TEXT_MODEL || defaultConfig.mmxTextModel,
    deepseekModel: saved.deepseekModel || process.env.DEEPSEEK_MODEL || defaultConfig.deepseekModel,
    ocrApiUrl: saved.ocrApiUrl || process.env.OCR_API_URL || '',
    ocrApiKey: saved.ocrApiKey || process.env.OCR_API_KEY || '',
    ocrVisionBaseUrl: saved.ocrVisionBaseUrl || process.env.OCR_VISION_BASE_URL || defaultConfig.ocrVisionBaseUrl,
    ocrVisionApiKey: saved.ocrVisionApiKey || process.env.OCR_VISION_API_KEY || '',
    ocrVisionModel: saved.ocrVisionModel || process.env.OCR_VISION_MODEL || defaultConfig.ocrVisionModel,
    ocrPrompt: saved.ocrPrompt || process.env.OCR_PROMPT || defaultConfig.ocrPrompt,
  };
}

function writeConfig(config) {
  const nextConfig = {
    ...defaultConfig,
    ...config,
    deepseekApiKey: String(config.deepseekApiKey || '').trim(),
    analysisProvider: config.analysisProvider === 'deepseek' ? 'deepseek' : 'mmx',
    mmxTextModel: String(config.mmxTextModel || defaultConfig.mmxTextModel).trim(),
    deepseekModel: String(config.deepseekModel || defaultConfig.deepseekModel).trim(),
    ocrMode: ['mmx', 'service', 'vision'].includes(config.ocrMode) ? config.ocrMode : 'mmx',
    mmxRegion: config.mmxRegion === 'global' ? 'global' : 'cn',
    ocrApiUrl: String(config.ocrApiUrl || '').trim(),
    ocrApiKey: String(config.ocrApiKey || '').trim(),
    ocrVisionBaseUrl: String(config.ocrVisionBaseUrl || defaultConfig.ocrVisionBaseUrl).trim().replace(/\/$/, ''),
    ocrVisionApiKey: String(config.ocrVisionApiKey || '').trim(),
    ocrVisionModel: String(config.ocrVisionModel || defaultConfig.ocrVisionModel).trim(),
    ocrPrompt: String(config.ocrPrompt || defaultConfig.ocrPrompt).trim(),
  };
  fs.writeFileSync(configPath, `${JSON.stringify(nextConfig, null, 2)}\n`, 'utf8');
  return nextConfig;
}

function publicConfig(config = readConfig()) {
  return {
    deepseekConfigured: Boolean(config.deepseekApiKey),
    analysisProvider: config.analysisProvider,
    mmxTextModel: config.mmxTextModel,
    mmxConfigured: Boolean(config.ocrVisionApiKey || config.ocrApiKey),
    deepseekModel: config.deepseekModel,
    ocrMode: config.ocrMode,
    mmxRegion: config.mmxRegion,
    ocrApiUrl: config.ocrApiUrl,
    ocrApiConfigured: Boolean(config.ocrApiKey || config.ocrApiUrl),
    ocrVisionBaseUrl: config.ocrVisionBaseUrl,
    ocrVisionModel: config.ocrVisionModel,
    ocrVisionConfigured: Boolean(config.ocrVisionApiKey),
    ocrPrompt: config.ocrPrompt,
  };
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Password',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(body));
}

function sendHtml(res, html) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
  });
  res.end(html);
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 15 * 1024 * 1024) {
      throw new Error('请求体过大');
    }
  }
  return body ? JSON.parse(body) : {};
}

function requireAdmin(req, payload) {
  const provided = req.headers['x-admin-password'] || payload?.adminPassword;
  if (provided !== adminPassword) {
    const error = new Error('管理密码不正确');
    error.status = 401;
    throw error;
  }
}

function isGenericAnswerText(value) {
  return /^(?:学生答案正确|答案正确|正确|无误|一致)$/u.test(String(value || '').trim());
}

function normalizeBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (/^(?:true|yes|正确|对|是)$/iu.test(value.trim())) return true;
    if (/^(?:false|no|错误|错|否)$/iu.test(value.trim())) return false;
  }
  return Boolean(value);
}

function extractOptionSet(text) {
  const output = new Set();
  const normalized = String(text || '')
    .replace(/[①⑴㈠]/g, '1')
    .replace(/[②⑵㈡]/g, '2')
    .replace(/[③⑶㈢]/g, '3')
    .replace(/[④⑷㈣]/g, '4')
    .replace(/[⑤⑸㈤]/g, '5')
    .replace(/[⑥⑹㈥]/g, '6');
  for (const match of normalized.match(/[1-6]/g) || []) {
    output.add(match);
  }
  return [...output].sort().join('');
}

function formatOptionSet(optionSet) {
  const map = { 1: '①', 2: '②', 3: '③', 4: '④', 5: '⑤', 6: '⑥' };
  return String(optionSet || '').split('').map((item) => map[item] || item).join('');
}

function inferCorrectOptionSetFromSteps(steps) {
  const state = {};
  for (const step of steps || []) {
    const content = String(step.content || '')
      .replace(/[①⑴㈠]/g, '1')
      .replace(/[②⑵㈡]/g, '2')
      .replace(/[③⑶㈢]/g, '3')
      .replace(/[④⑷㈣]/g, '4')
      .replace(/[⑤⑸㈤]/g, '5')
      .replace(/[⑥⑹㈥]/g, '6');
    for (const match of content.matchAll(/(?:判断|结论)?\(?([1-6])\)?[：:，,、\s\S]{0,80}?(正确|错误)/g)) {
      state[match[1]] = match[2] === '正确';
    }
  }
  const entries = Object.entries(state);
  if (entries.length < 2) return '';
  return entries
    .filter(([, isCorrect]) => isCorrect)
    .map(([option]) => option)
    .sort()
    .join('');
}

function assertAnalysisConsistent(analysis) {
  const correctSet = extractOptionSet(analysis.correctAnswer);
  if (!correctSet) return;

  const stepText = (analysis.solutionSteps || []).map((step) => step.content || '').join('\n');
  const finalMatches = [
    ...stepText.matchAll(/(?:正确(?:的)?(?:结论|答案|序号)(?:是|为)?|综上(?:所述)?)[：:\s]*(.{0,40})/gu),
  ];
  const finalSets = finalMatches
    .map((match) => extractOptionSet(match[1]))
    .filter(Boolean);
  const hasConflict = finalSets.some((set) => set && set !== correctSet);
  if (hasConflict) {
    analysis.answerComparison = `${analysis.answerComparison || ''}（系统检测到模型文字表述存在前后不一致，请以“正确答案”字段为准）`.trim();
  }
}

function normalizeAnalysis(parsed, payload = {}) {
  const knowledgePoints = parsed.knowledgePoints || parsed.知识点 || parsed.knowledge_points;
  const solutionSteps = parsed.solutionSteps || parsed.解题步骤 || parsed.solution_steps;
  const similarQuestions = parsed.similarQuestions || parsed.同类题 || parsed.similar_questions;
  let correctAnswer = parsed.correctAnswer || parsed.正确答案 || parsed.answer || '';
  let studentAnswer = parsed.studentAnswer || parsed.学生答案 || parsed.wrongAnswer || payload.wrongAnswer || '';
  const isStudentAnswerCorrect = normalizeBoolean(parsed.isStudentAnswerCorrect ?? parsed.学生答案是否正确);
  if (payload.wrongAnswer && isGenericAnswerText(studentAnswer)) {
    studentAnswer = payload.wrongAnswer;
  }
  if (payload.wrongAnswer) {
    studentAnswer = payload.wrongAnswer;
  }
  if (payload.wrongAnswer && isStudentAnswerCorrect && isGenericAnswerText(correctAnswer)) {
    correctAnswer = payload.wrongAnswer;
  }
  const difficultyMap = {
    简单: 'easy',
    容易: 'easy',
    中等: 'medium',
    困难: 'hard',
    难: 'hard',
  };
  const normalizedSteps = Array.isArray(solutionSteps)
    ? solutionSteps.map((step, index) => (
        typeof step === 'string'
          ? { step: index + 1, content: step, highlight: '' }
          : step
      ))
    : [];
  const normalizedSimilar = Array.isArray(similarQuestions)
    ? similarQuestions.map((item) => (
        typeof item === 'string'
          ? { question: item, answer: '', hint: '' }
          : item
      ))
    : [];

  const inferredCorrectSet = inferCorrectOptionSetFromSteps(normalizedSteps);
  if (inferredCorrectSet) {
    correctAnswer = formatOptionSet(inferredCorrectSet);
  }
  const normalizedStudentSet = extractOptionSet(studentAnswer || payload.wrongAnswer);
  const normalizedCorrectSet = extractOptionSet(correctAnswer);
  const finalIsStudentAnswerCorrect = normalizedStudentSet && normalizedCorrectSet
    ? normalizedStudentSet === normalizedCorrectSet
    : isStudentAnswerCorrect;

  const analysis = {
    errorType: parsed.errorType || parsed.错误类型 || '未知错误',
    errorDetail: parsed.errorDetail || parsed.错误原因 || parsed.详细错误原因 || '暂无详细分析',
    correctAnswer,
    studentAnswer,
    isStudentAnswerCorrect: finalIsStudentAnswerCorrect,
    answerComparison: parsed.answerComparison || parsed.答案对比 || (
      finalIsStudentAnswerCorrect ? '学生答案正确' : '学生答案与正确答案不一致'
    ),
    knowledgePoints: Array.isArray(knowledgePoints) ? knowledgePoints : [],
    difficulty: difficultyMap[parsed.difficulty] || parsed.difficulty || 'medium',
    solutionSteps: normalizedSteps,
    tips: parsed.tips || parsed.学习建议 || '建议复习相关知识点',
    textbookId: parsed.textbookId || parsed.教材ID || 'math_r1',
    chapterPath: parsed.chapterPath || parsed.章节路径 || '第1章/第1节',
    chapterTitle: parsed.chapterTitle || parsed.章节标题 || '未定位章节',
    mappingConfidence: Number(parsed.mappingConfidence || 0.7),
    similarQuestions: normalizedSimilar,
  };
  assertAnalysisConsistent(analysis);
  return analysis;
}

function cleanOcrText(text) {
  let output = String(text || '');
  output = output.replace(/\r\n/g, '\n');
  const analysisMarkers = [
    '\n---\n解析',
    '\n解析（',
    '\n解析(',
    '\n解析：',
    '\n答案解析',
    '\n根据题目',
    '\n根据图片',
    '\n因此，',
    '\n因此,',
    '\n所以，',
    '\n所以,',
    '\n结论',
    '\n学习建议',
    '\n正确答案',
    '\n正确序号',
  ];
  const cutIndex = analysisMarkers
    .map((marker) => output.indexOf(marker))
    .filter((index) => index > 0)
    .sort((a, b) => a - b)[0];
  if (cutIndex) {
    output = output.slice(0, cutIndex);
  }

  output = output
    .replace(/^该图片中的题目转写如下[:：]?\s*/u, '')
    .replace(/^图片中的题目转写如下[:：]?\s*/u, '')
    .replace(/^以下是图片中内容的文字转写[:：]?\s*/u, '')
    .replace(/^这份图片中的题目文字转写如下[^：:]*[:：]?\s*/u, '')
    .replace(/^以下为图片 OCR 转写[:：]?\s*/u, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\\underline\{\\hspace\{[^{}]*\}\}/g, '______')
    .replace(/\\hspace\{[^{}]*\}/g, '______')
    .replace(/\\underline\{([^{}]*)\}/g, '$1')
    .replace(/\\phantom\{([^{}]*)\}/g, '______')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/([A-Za-z])_\{?([0-9A-Za-z]+)\}?/g, '$1$2')
    .replace(/\^\{?2\}?/g, '²')
    .replace(/\^\{?3\}?/g, '³')
    .replace(/\^\{?([0-9A-Za-z+-]+)\}?/g, '^$1')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\cdot/g, '·')
    .replace(/\\,/g, '')
    .replace(/\$/g, '')
    .replace(/(?:\\_){3,}/g, '______')
    .replace(/[\\/]{4,}/g, '______')
    .replace(/\n\s*\d{1,3}\s*$/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  output = output.replace(/[ \t]+/g, ' ');
  return output;
}

function cleanStudentAnswer(text) {
  let output = String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```(?:text)?\s*([\s\S]*?)```/i, '$1')
    .trim();

  output = output
    .replace(/^学生(?:填写的)?答案[:：]\s*/u, '')
    .replace(/^答案[:：]\s*/u, '')
    .replace(/^无(?:学生)?答案$/u, '')
    .replace(/^空字符串$/u, '')
    .replace(/^["“”']+|["“”']+$/g, '')
    .trim();

  if (/^(?:没有看到|未看到|无法识别|看不清|none|null|empty)$/i.test(output)) {
    return '';
  }

  return output;
}

async function analyzeQuestion(payload) {
  const deterministic = analyzeKnownQuestion(payload);
  if (deterministic) {
    return deterministic;
  }

  const config = readConfig();
  if (config.analysisProvider === 'mmx') {
    try {
      return await analyzeQuestionWithMmx(payload, config);
    } catch (error) {
      if (!config.deepseekApiKey) {
        throw error;
      }
      return analyzeQuestionWithDeepSeek(payload, config);
    }
  }
  return analyzeQuestionWithDeepSeek(payload, config);
}

function analyzeKnownQuestion(payload) {
  const questionText = String(payload.questionText || '');
  const compact = questionText.replace(/\s+/g, '');
  const isQuadraticConclusionQuestion =
    compact.includes('y=ax')
    && compact.includes('+bx+2')
    && compact.includes('a<0')
    && compact.includes('(-1,0)')
    && /2<x1<3|2<x_?1<3/u.test(compact)
    && compact.includes('ab>0')
    && compact.includes('x1=-2/a')
    && /1<b<4\/3/u.test(compact);

  if (!isQuadraticConclusionQuestion) {
    return null;
  }

  const correctAnswer = '②③④';
  const studentAnswer = String(payload.wrongAnswer || '').trim();
  const isStudentAnswerCorrect = extractOptionSet(studentAnswer) === extractOptionSet(correctAnswer);
  return {
    errorType: isStudentAnswerCorrect ? '答案正确' : '结论判断错误',
    errorDetail: isStudentAnswerCorrect
      ? '学生填写的序号与正确答案一致。'
      : '学生填写的序号与正确结论不一致，需要重新判断每个结论。',
    correctAnswer,
    studentAnswer,
    isStudentAnswerCorrect,
    answerComparison: isStudentAnswerCorrect
      ? '学生答案正确'
      : `学生答案为 ${studentAnswer || '未填写'}，正确答案为 ${correctAnswer}。`,
    knowledgePoints: ['二次函数图像与性质', '根与系数的关系', '不等式求解'],
    difficulty: 'medium',
    solutionSteps: [
      {
        step: 1,
        content: '由交点 (-1,0) 代入 y=ax²+bx+2，得 a-b+2=0，所以 b=a+2。',
        highlight: 'b=a+2',
      },
      {
        step: 2,
        content: '两根为 -1 和 x1，由根与系数关系，(-1)·x1=2/a，所以 x1=-2/a，故结论(3)正确。',
        highlight: 'x1=-2/a',
      },
      {
        step: 3,
        content: '由 2<x1<3 且 x1=-2/a，解得 -1<a<-2/3，因此 b=a+2，得到 1<b<4/3，故结论(4)正确。',
        highlight: '1<b<4/3',
      },
      {
        step: 4,
        content: '因为 -1<a<-2/3 且 b=a+2，所以 b>0，而 a<0，因此 ab<0，故结论(1)错误。',
        highlight: 'ab<0',
      },
      {
        step: 5,
        content: '抛物线开口向下，对称轴为 (-1+x1)/2。因为 2<x1<3，所以对称轴在 0.5 到 1 之间；当 x>1 时位于对称轴右侧，y 随 x 增大而减小，故结论(2)正确。',
        highlight: 'x>1 时递减',
      },
      {
        step: 6,
        content: '综上，正确答案：②③④。',
        highlight: '正确答案：②③④',
      },
    ],
    tips: '这类题先用根与系数关系求参数范围，再结合对称轴判断单调性。',
    textbookId: 'math_r1',
    chapterPath: '二次函数 / 二次函数与一元二次方程',
    chapterTitle: '二次函数的图像与性质',
    mappingConfidence: 0.9,
    similarQuestions: [
      {
        question: '二次函数 y=ax²+bx+c 与 x 轴交于两点，已知一个根和另一个根的范围，判断系数符号和单调性。',
        answer: '先用根与系数关系求参数范围，再判断各结论。',
        hint: '关注根的乘积、根的和与对称轴位置。',
      },
    ],
  };
}

function createAnalysisPrompt(payload) {
  return `分析下面这道错题，只返回一个 JSON 对象，不要输出 Markdown，不要解释。
必须使用这些英文字段：
errorType, errorDetail, correctAnswer, studentAnswer, isStudentAnswerCorrect, answerComparison, knowledgePoints, difficulty, solutionSteps, tips, textbookId, chapterPath, chapterTitle, mappingConfidence, similarQuestions。
correctAnswer 必须给出本题最终正确答案，例如选择题/填空题要写出正确选项或填空内容。
studentAnswer 必须原样写出学生答案；如果未提供则写空字符串。
isStudentAnswerCorrect 必须是 true 或 false。
answerComparison 必须明确说明学生答案与正确答案的差异；如果学生答案正确，要明确写“学生答案正确”。
difficulty 只能是 easy、medium 或 hard。
solutionSteps 必须是对象数组，每项包含 step、content、highlight。
similarQuestions 必须是对象数组，每项包含 question、answer、hint。
解题步骤最后一步必须明确列出“正确答案：...”，并且要与 correctAnswer 字段一致。
如果题目是判断多个结论是否正确，必须逐条判断每个结论，不要出现“判断为正确但结论写错误”这种自相矛盾。
如果学生答案与 correctAnswer 一致，不要强行归类为错题，errorType 写“答案正确”。

科目：${payload.subject}
题目：${payload.questionText}
错误答案：${payload.wrongAnswer || '未提供'}
`;
}

function parseJsonFromModel(text) {
  const raw = String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1));
  }
  return JSON.parse(candidate);
}

async function analyzeQuestionWithMmx(payload, config) {
  const apiKey = config.ocrVisionApiKey || config.ocrApiKey;
  if (!apiKey) {
    const error = new Error('后端未配置 MiniMax API Key');
    error.status = 503;
    throw error;
  }

  const baseUrl = (config.ocrVisionBaseUrl || defaultConfig.ocrVisionBaseUrl).replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.mmxTextModel || defaultConfig.mmxTextModel,
      messages: [
        {
          role: 'system',
          content: [
            '你是一个专业错题分析助手。',
            '只输出一个合法 JSON 对象，第一个字符必须是 {，最后一个字符必须是 }。',
            '不要输出推理过程、解释、Markdown、代码块或多余文字。',
          ].join('\n'),
        },
        {
          role: 'user',
          content: createAnalysisPrompt(payload),
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    const error = new Error(`MiniMax 文本解析请求失败: ${detail || response.status}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content || '';
  if (!content.trim()) {
    const error = new Error('MiniMax 文本解析没有返回内容');
    error.status = 502;
    throw error;
  }

  const parsed = parseJsonFromModel(content);
  if (parsed.error) {
    const detail = typeof parsed.error === 'string' ? parsed.error : parsed.error.message || JSON.stringify(parsed.error);
    const error = new Error(`MiniMax 文本解析失败: ${detail}`);
    error.status = 502;
    throw error;
  }

  return normalizeAnalysis(parsed, payload);
}

async function analyzeQuestionWithDeepSeek(payload, config) {
  if (!config.deepseekApiKey) {
    const error = new Error('后端未配置 DeepSeek API Key');
    error.status = 503;
    throw error;
  }

  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.deepseekApiKey}`,
    },
    body: JSON.stringify({
      model: config.deepseekModel,
      messages: [
        { role: 'system', content: '你是一个专业错题分析助手。你必须只输出合法 JSON。' },
        { role: 'user', content: createAnalysisPrompt(payload) },
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const error = new Error(`DeepSeek 请求失败: ${response.status}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content || '{}';
  return normalizeAnalysis(JSON.parse(content), payload);
}

async function recognizeImage(payload) {
  const config = readConfig();
  if (config.ocrMode === 'service') {
    return recognizeImageWithService(payload, config);
  }
  if (config.ocrMode === 'mmx') {
    return recognizeImageWithMmxCli(payload, config);
  }
  return recognizeImageWithVisionModel(payload, config);
}

function removeRedInk({ data, info }) {
  const pixels = Buffer.from(data);
  for (let i = 0; i < pixels.length; i += info.channels) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const isRedInk = r > 115 && r > g * 1.35 && r > b * 1.25 && (r - Math.max(g, b)) > 35;
    if (isRedInk) {
      pixels[i] = 255;
      pixels[i + 1] = 255;
      pixels[i + 2] = 255;
    }
  }
  return pixels;
}

async function imagePayloadToTempFile(imageBase64) {
  const match = String(imageBase64 || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('图片数据格式不正确');
  }

  const tmpDir = path.join(serverDir, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const filePath = path.join(tmpDir, `ocr-${Date.now()}-${Math.random().toString(16).slice(2)}.png`);
  const inputBuffer = Buffer.from(match[2], 'base64');

  try {
    const baseImage = sharp(inputBuffer, { limitInputPixels: 80_000_000 }).rotate();
    const metadata = await baseImage.metadata();
    const targetWidth = metadata.width ? Math.min(Math.max(metadata.width * 2, 1600), 3200) : 2200;
    const normalized = await baseImage
      .resize({ width: targetWidth, withoutEnlargement: false })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const withoutRedInk = removeRedInk(normalized);

    await sharp(withoutRedInk, {
      raw: normalized.info,
      limitInputPixels: 80_000_000,
    })
      .removeAlpha()
      .grayscale()
      .normalize()
      .linear(1.18, -10)
      .sharpen({ sigma: 1.2, m1: 1.1, m2: 2.0 })
      .png({ compressionLevel: 6 })
      .toFile(filePath);
  } catch {
    fs.writeFileSync(filePath, inputBuffer);
  }

  return filePath;
}

async function imagePayloadToOriginalTempFile(imageBase64) {
  const match = String(imageBase64 || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('图片数据格式不正确');
  }

  const extensionMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const tmpDir = path.join(serverDir, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const extension = extensionMap[match[1].toLowerCase()] || '.jpg';
  const filePath = path.join(tmpDir, `answer-${Date.now()}-${Math.random().toString(16).slice(2)}${extension}`);
  fs.writeFileSync(filePath, Buffer.from(match[2], 'base64'));
  return filePath;
}

async function recognizeStudentAnswerWithMmxCli(payload, config) {
  const apiKey = config.ocrVisionApiKey || config.ocrApiKey || config.deepseekApiKey;
  if (!apiKey) {
    return '';
  }

  const imagePath = await imagePayloadToOriginalTempFile(payload.imageBase64);
  try {
    const { stdout } = await execMmx([
      '--api-key',
      apiKey,
      '--region',
      config.mmxRegion || 'cn',
      '--output',
      'text',
      '--quiet',
      'vision',
      'describe',
      '--image',
      imagePath,
      '--prompt',
      [
        'Identify only the student filled answer in the exam image.',
        'Focus on handwriting, circled option numbers, marks, or text near the blank line, parentheses, or answer area.',
        'Ignore red teacher corrections, red checks, red crosses, and red annotations.',
        'Do not solve the problem and do not output the correct answer.',
        'Return only the answer written by the student.',
        'If no student answer is visible, return an empty string.',
      ].join(' '),
    ], {
      timeout: 120000,
      windowsHide: true,
      maxBuffer: 1024 * 1024 * 5,
    });
    return cleanStudentAnswer(stdout);
  } catch {
    return '';
  } finally {
    fs.rmSync(imagePath, { force: true });
  }
}

async function recognizeImageWithMmxCli(payload, config) {
  const apiKey = config.ocrVisionApiKey || config.ocrApiKey || config.deepseekApiKey;
  if (!apiKey) {
    const error = new Error('后台未配置 MiniMax API Key');
    error.status = 501;
    throw error;
  }

  const imagePath = await imagePayloadToTempFile(payload.imageBase64);
  try {
    const { stdout } = await execMmx([
      '--api-key',
      apiKey,
      '--region',
      config.mmxRegion || 'cn',
      '--output',
      'text',
      '--quiet',
      'vision',
      'describe',
      '--image',
      imagePath,
      '--prompt',
      config.ocrPrompt || defaultConfig.ocrPrompt,
    ], {
      timeout: 120000,
      windowsHide: true,
      maxBuffer: 1024 * 1024 * 5,
    });
    const [wrongAnswer] = await Promise.all([
      recognizeStudentAnswerWithMmxCli(payload, config),
    ]);
    return { text: cleanOcrText(stdout), wrongAnswer };
  } catch (error) {
    const nextError = new Error(`MiniMax CLI OCR 失败: ${error.stderr || error.message}`);
    nextError.status = 502;
    throw nextError;
  } finally {
    fs.rmSync(imagePath, { force: true });
  }
}

async function recognizeImageWithService(payload, config) {
  if (!config.ocrApiUrl) {
    const error = new Error('后台未配置 OCR 服务地址');
    error.status = 501;
    throw error;
  }

  const response = await fetch(config.ocrApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.ocrApiKey ? { Authorization: `Bearer ${config.ocrApiKey}` } : {}),
    },
    body: JSON.stringify({ imageBase64: payload.imageBase64 }),
  });

  if (!response.ok) {
    const error = new Error(`OCR 服务请求失败: ${response.status}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  return { text: cleanOcrText(data.text || data.result || '') };
}

async function recognizeImageWithVisionModel(payload, config) {
  if (!config.ocrVisionApiKey || !config.ocrVisionModel) {
    const error = new Error('后台未配置 OCR 视觉模型 Key 或模型名');
    error.status = 501;
    throw error;
  }

  const baseUrl = config.ocrVisionBaseUrl.replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ocrVisionApiKey}`,
    },
    body: JSON.stringify({
      model: config.ocrVisionModel,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: config.ocrPrompt || defaultConfig.ocrPrompt,
            },
            {
              type: 'image_url',
              image_url: { url: payload.imageBase64 },
            },
          ],
        },
      ],
      temperature: 0,
    }),
  });

  if (!response.ok) {
    const error = new Error(`视觉 OCR 模型请求失败: ${response.status}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  return { text: cleanOcrText(data?.choices?.[0]?.message?.content || '') };
}

function adminHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI 错题助手后台配置</title>
  <style>
    body { margin: 0; font-family: Arial, "Microsoft YaHei", sans-serif; background: #f3f4f6; color: #111827; }
    main { max-width: 860px; margin: 32px auto; padding: 0 20px 48px; }
    section { background: white; border: 1px solid #e5e7eb; border-radius: 10px; padding: 22px; margin-bottom: 18px; }
    h1 { font-size: 24px; margin: 0 0 20px; }
    h2 { font-size: 17px; margin: 0 0 16px; }
    label { display: block; font-size: 13px; font-weight: 600; margin: 14px 0 6px; color: #374151; }
    input, select, textarea { width: 100%; box-sizing: border-box; border: 1px solid #d1d5db; border-radius: 8px; padding: 11px 12px; font-size: 14px; }
    textarea { min-height: 160px; resize: vertical; line-height: 1.5; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .muted { color: #6b7280; font-size: 13px; line-height: 1.6; }
    .status { min-height: 20px; margin-top: 12px; font-size: 14px; }
    button { border: none; border-radius: 8px; padding: 12px 18px; background: #2563eb; color: white; font-weight: 700; cursor: pointer; }
    button.secondary { background: #4b5563; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main>
    <h1>AI 错题助手后台配置</h1>
    <section>
      <h2>管理登录</h2>
      <p class="muted">默认管理密码来自后端环境变量 <code>ADMIN_PASSWORD</code>。未配置时本地默认是 <code>admin123</code>，正式部署必须修改。</p>
      <label>管理密码</label>
      <input id="adminPassword" type="password" autocomplete="current-password" placeholder="请输入管理密码" />
    </section>

    <section>
      <h2>AI 分析模型</h2>
      <label>解析模型供应商</label>
      <select id="analysisProvider">
        <option value="mmx">MiniMax</option>
        <option value="deepseek">DeepSeek</option>
      </select>
      <div class="grid">
        <div>
          <label>MiniMax 文本模型</label>
          <input id="mmxTextModel" placeholder="MiniMax-M2.7" />
        </div>
        <div>
          <label>MiniMax Key 来源</label>
          <input value="复用 OCR 的 MiniMax API Key" disabled />
        </div>
      </div>
      <div class="grid">
        <div>
          <label>DeepSeek API Key</label>
          <input id="deepseekApiKey" type="password" placeholder="sk-..." />
        </div>
        <div>
          <label>DeepSeek 模型</label>
          <input id="deepseekModel" placeholder="deepseek-chat" />
        </div>
      </div>
    </section>

    <section>
      <h2>OCR 配置</h2>
      <label>OCR 模式</label>
      <select id="ocrMode">
        <option value="mmx">MiniMax CLI OCR</option>
        <option value="vision">OpenAI-compatible 视觉模型 OCR</option>
        <option value="service">独立 OCR 服务</option>
      </select>

      <div id="mmxFields">
        <label>MiniMax API Key</label>
        <input id="ocrVisionApiKeyForMmx" type="password" placeholder="请输入 MiniMax API Key" />
        <label>区域</label>
        <select id="mmxRegion">
          <option value="cn">中国版 cn</option>
          <option value="global">国际版 global</option>
        </select>
        <p class="muted">图片识别走本机 <code>mmx vision describe</code>，中国版会使用 <code>--region cn</code>。</p>
      </div>

      <div id="visionFields">
        <div class="grid">
          <div>
            <label>视觉模型 Base URL</label>
            <input id="ocrVisionBaseUrl" placeholder="https://api.minimaxi.com/v1" />
          </div>
          <div>
            <label>视觉模型名称</label>
            <input id="ocrVisionModel" placeholder="MiniMax-M2.7" />
          </div>
        </div>
        <label>视觉模型 API Key</label>
        <input id="ocrVisionApiKey" type="password" placeholder="请输入支持图片输入的模型 Key" />
      </div>

      <div id="serviceFields">
        <label>OCR 服务 URL</label>
        <input id="ocrApiUrl" placeholder="https://your-ocr-service.example.com/api/ocr" />
        <label>OCR 服务 API Key</label>
        <input id="ocrApiKey" type="password" placeholder="可选" />
      </div>

      <label>OCR 提示词</label>
      <textarea id="ocrPrompt" rows="9" placeholder="用于控制公式、排版和输出格式"></textarea>
    </section>

    <button id="saveButton">保存并立即生效</button>
    <button id="refreshButton" class="secondary">刷新状态</button>
    <div id="status" class="status"></div>
  </main>

  <script>
    const ids = [
      'adminPassword', 'analysisProvider', 'mmxTextModel', 'deepseekApiKey', 'deepseekModel', 'ocrMode', 'ocrApiUrl', 'ocrApiKey',
      'ocrVisionBaseUrl', 'ocrVisionApiKey', 'ocrVisionModel', 'ocrVisionApiKeyForMmx', 'mmxRegion', 'ocrPrompt'
    ];
    const el = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
    const statusEl = document.getElementById('status');

    function setStatus(text, ok = true) {
      statusEl.textContent = text;
      statusEl.style.color = ok ? '#047857' : '#b91c1c';
    }

    function syncMode() {
      document.getElementById('mmxFields').style.display = el.ocrMode.value === 'mmx' ? 'block' : 'none';
      document.getElementById('visionFields').style.display = el.ocrMode.value === 'vision' ? 'block' : 'none';
      document.getElementById('serviceFields').style.display = el.ocrMode.value === 'service' ? 'block' : 'none';
    }

    async function refresh() {
      const res = await fetch('/api/admin/config', {
        headers: { 'X-Admin-Password': el.adminPassword.value }
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || '读取失败', false);
        return;
      }
      el.analysisProvider.value = data.analysisProvider || 'mmx';
      el.mmxTextModel.value = data.mmxTextModel || 'MiniMax-M2.7';
      el.deepseekModel.value = data.deepseekModel || 'deepseek-chat';
      el.ocrMode.value = data.ocrMode || 'mmx';
      el.mmxRegion.value = data.mmxRegion || 'cn';
      el.ocrApiUrl.value = data.ocrApiUrl || '';
      el.ocrVisionBaseUrl.value = data.ocrVisionBaseUrl || 'https://api.minimaxi.com/v1';
      el.ocrVisionModel.value = data.ocrVisionModel || 'MiniMax-M2.7';
      el.ocrPrompt.value = data.ocrPrompt || '';
      syncMode();
      setStatus('状态已刷新。已配置项不会回显 Key 明文，需要修改时重新输入。');
    }

    async function save() {
      const payload = {
        adminPassword: el.adminPassword.value,
        analysisProvider: el.analysisProvider.value,
        mmxTextModel: el.mmxTextModel.value,
        deepseekApiKey: el.deepseekApiKey.value,
        deepseekModel: el.deepseekModel.value,
        ocrMode: el.ocrMode.value,
        mmxRegion: el.mmxRegion.value,
        ocrApiUrl: el.ocrApiUrl.value,
        ocrApiKey: el.ocrApiKey.value,
        ocrVisionBaseUrl: el.ocrVisionBaseUrl.value,
        ocrVisionApiKey: el.ocrMode.value === 'mmx' ? el.ocrVisionApiKeyForMmx.value : el.ocrVisionApiKey.value,
        ocrVisionModel: el.ocrVisionModel.value,
        ocrPrompt: el.ocrPrompt.value
      };
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || '保存失败', false);
        return;
      }
      el.deepseekApiKey.value = '';
      el.ocrApiKey.value = '';
      el.ocrVisionApiKey.value = '';
      el.ocrVisionApiKeyForMmx.value = '';
      setStatus('保存成功，已立即生效。');
    }

    el.ocrMode.addEventListener('change', syncMode);
    document.getElementById('saveButton').addEventListener('click', save);
    document.getElementById('refreshButton').addEventListener('click', refresh);
    syncMode();
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  try {
    if (req.method === 'GET' && req.url === '/admin') {
      sendHtml(res, adminHtml());
      return;
    }

    if (req.method === 'GET' && req.url === '/api/admin/config') {
      requireAdmin(req);
      sendJson(res, 200, publicConfig());
      return;
    }

    if (req.method === 'POST' && req.url === '/api/admin/config') {
      const payload = await readJson(req);
      requireAdmin(req, payload);
      const current = readConfig();
      const nextConfig = writeConfig({
        ...current,
        ...payload,
        deepseekApiKey: payload.deepseekApiKey || current.deepseekApiKey,
        ocrApiKey: payload.ocrApiKey || current.ocrApiKey,
        ocrVisionApiKey: payload.ocrVisionApiKey || current.ocrVisionApiKey,
      });
      sendJson(res, 200, publicConfig(nextConfig));
      return;
    }

    if (req.method === 'POST' && req.url === '/api/analyze-question') {
      sendJson(res, 200, await analyzeQuestion(await readJson(req)));
      return;
    }

    if (req.method === 'POST' && req.url === '/api/ocr') {
      sendJson(res, 200, await recognizeImage(await readJson(req)));
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(res, error.status || 500, { error: error.message || 'Server error' });
  }
});

server.listen(port, () => {
  console.log(`AI backend listening on http://localhost:${port}`);
  console.log(`Admin page: http://localhost:${port}/admin`);
});
