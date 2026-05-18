export interface ReviewLog {
  id?: number;
  questionId: number | string;
  reviewDate: Date;
  result: 'correct' | 'wrong' | 'forgot';
  note?: string;
}

export interface WrongQuestion {
  id?: number;
  uuid?: string;
  userId?: string;
  subject: string;
  questionText: string;
  questionImages?: string[];
  wrongAnswer: string;
  correctAnswer?: string;
  errorType?: string;
  errorDetail?: string;
  errorModified?: boolean;
  knowledgePoints?: string[];
  difficulty?: string;
  solutionSteps?: SolutionStep[];
  solutionModified?: boolean;
  tips?: string;
  tipsModified?: boolean;
  textbookId?: string;
  chapterPath?: string;
  chapterTitle?: string;
  mappingConfidence?: number;
  similarQuestions?: SimilarQuestion[];
  similarGenerated?: boolean;
  questionType?: string;
  tags?: string[];
  reviewCount?: number;
  reviewStage?: number;
  nextReviewAt?: Date;
  lastReviewAt?: Date;
  mastered?: boolean;
  reviewLogs?: ReviewLog[];
  source?: string;
  batchId?: string;
  questionHash?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SolutionStep {
  step: number;
  content: string;
  highlight: string;
}

export interface SimilarQuestion {
  question: string;
  answer: string;
  hint: string;
}

export interface AddWrongQuestionInput {
  subject: string;
  questionText: string;
  wrongAnswer: string;
  source?: string;
  saveDraft?: boolean;
}

export interface SubjectConfig {
  id?: string;
  name: string;
  value: string;
}

export const SUBJECTS: SubjectConfig[] = [
  { name: '数学', value: 'math' },
  { name: '语文', value: 'chinese' },
  { name: '英语', value: 'english' },
  { name: '物理', value: 'physics' },
  { name: '化学', value: 'chemistry' },
  { name: '生物', value: 'biology' },
  { name: '政治', value: 'politics' },
  { name: '历史', value: 'history' },
  { name: '地理', value: 'geography' },
];
