import { SolutionStep, SimilarQuestion } from '../types';
import textbooksData from '../../data/textbooks/index.json';

interface Textbook {
  id: string;
  subject: string;
  grade: string;
  chapters: Array<{
    chapter: number;
    title: string;
    sections: Array<{
      section: number;
      title: string;
      keywords: string[];
    }>;
  }>;
}

export interface AnalysisResult {
  errorType: string;
  errorDetail: string;
  knowledgePoints: string[];
  difficulty: string;
  solutionSteps: SolutionStep[];
  tips: string;
  textbookId: string;
  chapterPath: string;
  chapterTitle: string;
  mappingConfidence: number;
  similarQuestions: SimilarQuestion[];
}

function createAnalysisMessages(subject: string, questionText: string, wrongAnswer: string) {
  const systemPrompt = `你是一个专业的错题分析助手。请分析这道错题，返回 JSON 格式的结果。`;

  const userPrompt = `请分析以下错题：

科目：${subject}
题目：${questionText}
错误答案：${wrongAnswer}

请按以下格式返回 JSON：
{
  "errorType": "错误类型（如：概念误解/计算错误/审题错误等）",
  "errorDetail": "详细错误原因",
  "knowledgePoints": ["知识点1", "知识点2"],
  "difficulty": "easy/medium/hard",
  "solutionSteps": [{"step": 1, "content": "步骤内容", "highlight": "重点"}],
  "tips": "学习建议",
  "textbookId": "math_r1",
  "chapterPath": "第1章/第3节",
  "chapterTitle": "章节标题",
  "mappingConfidence": 0.85,
  "similarQuestions": [{"question": "类似题目", "answer": "答案", "hint": "提示"}]
}`;

  return { systemPrompt, userPrompt };
}

async function callDeepSeekWithJson(
  apiKey: string,
  messages: { role: string; content: any }[]
): Promise<AnalysisResult> {
  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`API 请求失败: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  const parsed = JSON.parse(content);

  return {
    errorType: parsed.errorType || '未知错误',
    errorDetail: parsed.errorDetail || '暂无详细分析',
    knowledgePoints: parsed.knowledgePoints || [],
    difficulty: parsed.difficulty || 'medium',
    solutionSteps: parsed.solutionSteps || [],
    tips: parsed.tips || '建议复习相关知识点',
    textbookId: parsed.textbookId || 'math_r1',
    chapterPath: parsed.chapterPath || '第1章/第1节',
    chapterTitle: parsed.chapterTitle || '未定位章节',
    mappingConfidence: parsed.mappingConfidence || 0.7,
    similarQuestions: parsed.similarQuestions || [],
  };
}

export async function analyzeQuestion(
  subject: string,
  questionText: string,
  wrongAnswer: string,
  apiKey: string
): Promise<AnalysisResult> {
  if (!apiKey) {
    return getMockAnalysis(subject, questionText);
  }

  try {
    const { systemPrompt, userPrompt } = createAnalysisMessages(subject, questionText, wrongAnswer);
    return await callDeepSeekWithJson(apiKey, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);
  } catch (error) {
    console.error('AI 分析失败，使用模拟数据', error);
    return getMockAnalysis(subject, questionText);
  }
}

export async function ocrImage(imageBase64: string, apiKey: string): Promise<string> {
  if (!apiKey) {
    throw new Error('API Key 未配置');
  }

  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: '请识别这张图片中的所有文字，包括题目内容和答案。只返回识别出的文字，不要加额外的说明。如果图片中有多道题，请全部列出。' },
            { type: 'image_url', image_url: { url: imageBase64 } },
          ],
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(`OCR 识别失败: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content || '';
}

export async function analyzeWithImage(
  subject: string,
  imageBase64: string,
  wrongAnswer: string,
  apiKey: string
): Promise<AnalysisResult> {
  if (!apiKey) {
    return getMockAnalysis(subject, '（图片题）');
  }

  try {
    const systemPrompt = `你是一个专业的错题分析助手。图片中有一道错题，请分析它并返回 JSON 格式的结果。`;

    const userContent: any[] = [
      {
        type: 'text',
        text: `科目：${subject}
错误答案：${wrongAnswer || '未提供'}

请从图片中识别题目内容，然后分析这道错题，按以下格式返回 JSON：
{
  "errorType": "错误类型（如：概念误解/计算错误/审题错误等）",
  "errorDetail": "详细错误原因",
  "knowledgePoints": ["知识点1", "知识点2"],
  "difficulty": "easy/medium/hard",
  "solutionSteps": [{"step": 1, "content": "步骤内容", "highlight": "重点"}],
  "tips": "学习建议",
  "textbookId": "math_r1",
  "chapterPath": "第1章/第3节",
  "chapterTitle": "章节标题",
  "mappingConfidence": 0.85,
  "similarQuestions": [{"question": "类似题目", "answer": "答案", "hint": "提示"}]
}`,
      },
    ];

    userContent.push({ type: 'image_url', image_url: { url: imageBase64 } });

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error(`API 请求失败: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const parsed = JSON.parse(content);

    return {
      errorType: parsed.errorType || '未知错误',
      errorDetail: parsed.errorDetail || '暂无详细分析',
      knowledgePoints: parsed.knowledgePoints || [],
      difficulty: parsed.difficulty || 'medium',
      solutionSteps: parsed.solutionSteps || [],
      tips: parsed.tips || '建议复习相关知识点',
      textbookId: parsed.textbookId || 'math_r1',
      chapterPath: parsed.chapterPath || '第1章/第1节',
      chapterTitle: parsed.chapterTitle || '未定位章节',
      mappingConfidence: parsed.mappingConfidence || 0.7,
      similarQuestions: parsed.similarQuestions || [],
    };
  } catch (error) {
    console.error('图片分析失败，使用模拟数据', error);
    return getMockAnalysis(subject, '（图片题）');
  }
}

function getMockAnalysis(subject: string, _questionText: string): AnalysisResult {
  const sampleMath: AnalysisResult = {
    errorType: '计算错误',
    errorDetail: '符号处理不当，导致结果与题目要求的范围不符',
    knowledgePoints: ['集合的基本运算', '交集'],
    difficulty: 'medium',
    solutionSteps: [
      { step: 1, content: '首先回忆交集的定义：A ∩ B 是同时属于 A 和 B 的元素', highlight: '交集的定义' },
      { step: 2, content: '列出集合 A 和 B 的元素', highlight: '' },
      { step: 3, content: '找出共同的元素', highlight: '' },
    ],
    tips: '建议复习「人教版高中数学必修一 / 第1章 / 第3节',
    textbookId: 'math_r1',
    chapterPath: '第1章/第3节',
    chapterTitle: '集合的基本运算',
    mappingConfidence: 0.85,
    similarQuestions: [
      {
        question: '已知集合A={1,2,3,4}, B={3,4,5,6}，求A∩B',
        answer: '{3,4}',
        hint: '找两个集合共有的元素'
      },
    ],
  };

  const sampleChinese: AnalysisResult = {
    errorType: '理解偏差',
    errorDetail: '对文章主旨理解不准确',
    knowledgePoints: ['现代文阅读', '主旨归纳'],
    difficulty: 'medium',
    solutionSteps: [
      { step: 1, content: '先通读全文，把握大意', highlight: '' },
      { step: 2, content: '找出每段的中心句', highlight: '' },
      { step: 3, content: '归纳总结', highlight: '' },
    ],
    tips: '建议复习「人教版高中语文必修一 / 第一单元」',
    textbookId: 'chinese_r1',
    chapterPath: '第一单元',
    chapterTitle: '现代文阅读',
    mappingConfidence: 0.75,
    similarQuestions: [
      {
        question: '阅读下面的文章，回答问题...',
        answer: '答案示例',
        hint: '注意作者的意图'
      },
    ],
  };

  return subject.includes('语文') || subject === 'chinese' ? sampleChinese : sampleMath;
}

export function mapToTextbook(
  subject: string,
  knowledgePoints: string[]
): { textbookId: string; chapterPath: string; chapterTitle: string; confidence: number } {
  const subjectKey = subject.includes('数学') || subject === 'math' ? 'math' :
                 subject.includes('语文') || subject === 'chinese' ? 'chinese' : 'math';

  const textbooks = textbooksData as unknown as Textbook[];
  const subjectTextbooks = textbooks.filter(t => t.subject === subjectKey);

  if (subjectTextbooks.length === 0) {
    return {
      textbookId: `${subjectKey}_r1`,
      chapterPath: '第1章/第1节',
      chapterTitle: '未定位',
      confidence: 0.5,
    };
  }

  const textbook = subjectTextbooks[0];
  let bestMatch: { chapter: any; section: any; score: number } | null = null;

  for (const chapter of textbook.chapters) {
    for (const section of chapter.sections) {
      let score = 0;
      for (const keyword of section.keywords || []) {
        for (const point of knowledgePoints) {
          if (point.includes(keyword) || keyword.includes(point)) {
            score += 1;
          }
        }
      }
      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { chapter, section, score };
      }
    }
  }

  if (bestMatch && bestMatch.score > 0) {
    return {
      textbookId: textbook.id,
      chapterPath: `第${bestMatch.chapter.chapter}章/第${bestMatch.section.section}节`,
      chapterTitle: bestMatch.section.title,
      confidence: Math.min(0.9, 0.5 + bestMatch.score * 0.1),
    };
  }

  return {
    textbookId: textbook.id,
    chapterPath: `第${textbook.chapters[0].chapter}章/第${textbook.chapters[0].sections[0].section}节`,
    chapterTitle: textbook.chapters[0].sections[0].title,
    confidence: 0.6,
  };
}