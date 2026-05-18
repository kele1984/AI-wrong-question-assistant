import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { WrongQuestion } from './types';
import { calculateNextReview } from './utils/ebbinghaus';

interface AppState {
  questions: WrongQuestion[];
  apiKey: string;
  setApiKey: (key: string) => void;
  addQuestion: (question: WrongQuestion) => void;
  updateQuestion: (id: number | string, updates: Partial<WrongQuestion>) => void;
  deleteQuestion: (id: number | string) => void;
  getWeaknesses: () => { point: string; count: number; questions: WrongQuestion[] }[];
  getQuestionsByChapter: (chapterPath: string) => WrongQuestion[];
  getTodayReviews: () => WrongQuestion[];
  submitReview: (id: number | string, result: 'correct' | 'wrong' | 'forgot') => void;
  exportData: () => string;
  importData: (jsonStr: string) => boolean;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      questions: [],
      apiKey: import.meta.env.VITE_DEEPSEEK_API_KEY || '',

      setApiKey: (key: string) => set({ apiKey: key }),

      addQuestion: (question) =>
        set((state) => ({
          questions: [
            { ...question, id: Date.now(), createdAt: new Date(), updatedAt: new Date() },
            ...state.questions,
          ],
        })),

      updateQuestion: (id, updates) =>
        set((state) => ({
          questions: state.questions.map((q) =>
            (q.id === id || q.uuid === id) ? { ...q, ...updates, updatedAt: new Date() } : q
          ),
        })),

      deleteQuestion: (id) =>
        set((state) => ({
          questions: state.questions.filter((q) => q.id !== id && q.uuid !== id),
        })),

      getWeaknesses: () => {
        const { questions } = get();
        const weaknessMap = new Map<string, { count: number; questions: WrongQuestion[] }>();

        questions.forEach((q) => {
          if (q.knowledgePoints) {
            q.knowledgePoints.forEach((point) => {
              const existing = weaknessMap.get(point) || { count: 0, questions: [] };
              weaknessMap.set(point, {
                count: existing.count + 1,
                questions: [...existing.questions, q],
              });
            });
          }
        });

        return Array.from(weaknessMap.entries())
          .map(([point, data]) => ({ point, ...data }))
          .sort((a, b) => b.count - a.count);
      },

      getQuestionsByChapter: (chapterPath: string) => {
        const { questions } = get();
        return questions.filter((q) => q.chapterPath === chapterPath);
      },

      getTodayReviews: () => {
        const { questions } = get();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return questions.filter((q) => {
          if (q.mastered) return false;
          if (!q.nextReviewAt) return true;
          return new Date(q.nextReviewAt) <= today;
        });
      },

      submitReview: (id, result) => {
        const { questions, updateQuestion } = get();
        const question = questions.find((q) => q.id === id || q.uuid === id);
        if (!question) return;

        const currentStage = question.reviewStage || 0;
        const { newStage, nextReviewDays } = calculateNextReview(currentStage, result);

        const nextReviewAt = new Date();
        nextReviewAt.setDate(nextReviewAt.getDate() + nextReviewDays);

        const newLog = {
          id: Date.now(),
          questionId: question.id || question.uuid || '',
          reviewDate: new Date(),
          result,
        };

        updateQuestion(id, {
          reviewStage: newStage,
          reviewCount: (question.reviewCount || 0) + 1,
          nextReviewAt,
          lastReviewAt: new Date(),
          mastered: newStage >= 7,
          reviewLogs: [...(question.reviewLogs || []), newLog],
        });
      },

      exportData: () => {
        const { questions, apiKey } = get();
        const exportObj = {
          version: '1.0',
          exportedAt: new Date().toISOString(),
          apiKey,
          questions: questions.map((q) => ({
            ...q,
            createdAt: q.createdAt?.toString(),
            updatedAt: q.updatedAt?.toString(),
            nextReviewAt: q.nextReviewAt?.toString(),
            lastReviewAt: q.lastReviewAt?.toString(),
            reviewLogs: (q.reviewLogs || []).map(log => ({
              ...log,
              reviewDate: log.reviewDate?.toString(),
            })),
          })),
        };
        return JSON.stringify(exportObj, null, 2);
      },

      importData: (jsonStr: string) => {
        try {
          const data = JSON.parse(jsonStr);
          if (!data.questions || !Array.isArray(data.questions)) {
            return false;
          }
          const imported = data.questions.map((q: any) => ({
            ...q,
            createdAt: q.createdAt ? new Date(q.createdAt) : new Date(),
            updatedAt: q.updatedAt ? new Date(q.updatedAt) : new Date(),
            nextReviewAt: q.nextReviewAt ? new Date(q.nextReviewAt) : undefined,
            lastReviewAt: q.lastReviewAt ? new Date(q.lastReviewAt) : undefined,
            reviewLogs: (q.reviewLogs || []).map((log: any) => ({
              ...log,
              reviewDate: log.reviewDate ? new Date(log.reviewDate) : new Date(),
            })),
          }));
          set((state) => ({
            questions: [...imported, ...state.questions],
            apiKey: data.apiKey || state.apiKey,
          }));
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'ai-wrong-question-storage',
    }
  )
);