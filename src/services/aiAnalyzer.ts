import { SolutionStep, SimilarQuestion } from '../types';
import { createWorker, PSM } from 'tesseract.js';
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
  correctAnswer?: string;
  studentAnswer?: string;
  isStudentAnswerCorrect?: boolean;
  answerComparison?: string;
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

export interface OcrResult {
  text: string;
  wrongAnswer?: string;
}

const backendUrl = (import.meta.env.VITE_AI_BACKEND_URL || '').replace(/\/$/, '');

async function postBackend<T>(path: string, payload: unknown): Promise<T | null> {
  if (!backendUrl) {
    return null;
  }

  const response = await fetch(`${backendUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`后台服务请求失败: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function analyzeQuestion(
  subject: string,
  questionText: string,
  wrongAnswer: string
): Promise<AnalysisResult> {
  try {
    const result = await postBackend<AnalysisResult>('/api/analyze-question', {
      subject,
      questionText,
      wrongAnswer,
    });
    return result || getMockAnalysis(subject, questionText);
  } catch (error) {
    console.error('AI 后台分析失败', error);
    if (backendUrl) {
      throw error;
    }
    return getMockAnalysis(subject, questionText);
  }
}

export async function ocrImageDetailed(
  imageBase64: string,
  onProgress?: (status: string, progress: number) => void
): Promise<OcrResult> {
  try {
    const backendResult = await postBackend<OcrResult>('/api/ocr', { imageBase64 });
    if (backendResult) {
      return {
        text: (backendResult.text || '').trim(),
        wrongAnswer: (backendResult.wrongAnswer || '').trim(),
      };
    }
  } catch (error) {
    console.error('后台 OCR 失败', error);
    if (backendUrl) {
      throw error;
    }
  }

  const worker = await createWorker(['chi_sim', 'eng'], 1, {
    logger: (message) => {
      if (message.status) {
        onProgress?.(message.status, message.progress || 0);
      }
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
      preserve_interword_spaces: '1',
    });
    const { data } = await worker.recognize(imageBase64);
    return { text: (data.text || '').trim() };
  } finally {
    await worker.terminate();
  }
}

export async function ocrImage(
  imageBase64: string,
  onProgress?: (status: string, progress: number) => void
): Promise<string> {
  const result = await ocrImageDetailed(imageBase64, onProgress);
  return result.text;
}

export async function analyzeWithImage(
  subject: string,
  imageBase64: string,
  wrongAnswer: string
): Promise<AnalysisResult> {
  try {
    const questionText = await ocrImage(imageBase64);
    return analyzeQuestion(subject, questionText || '（图片题）', wrongAnswer);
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
