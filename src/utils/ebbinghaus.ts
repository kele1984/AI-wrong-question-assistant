export const REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30, 60, 90];

export function getIntervalDays(stage: number): number {
  return REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)];
}

export function calculateNextReview(
  currentStage: number,
  result: 'correct' | 'wrong' | 'forgot'
): { newStage: number; nextReviewDays: number } {
  switch (result) {
    case 'correct':
      const newStage = Math.min(currentStage + 1, 7);
      return { newStage, nextReviewDays: getIntervalDays(newStage) };
    case 'wrong':
      return { newStage: 0, nextReviewDays: 1 };
    case 'forgot':
      const prevStage = Math.max(currentStage - 1, 0);
      return { newStage: prevStage, nextReviewDays: getIntervalDays(prevStage) };
    default:
      return { newStage: currentStage, nextReviewDays: 1 };
  }
}

export function isDueForReview(nextReviewAt?: Date): boolean {
  if (!nextReviewAt) return false;
  return new Date() >= new Date(nextReviewAt);
}

export function getStageLabel(stage: number): string {
  const labels = ['第1次', '第2次', '第3次', '第4次', '第5次', '第6次', '第7次', '已掌握'];
  return labels[Math.min(stage, labels.length - 1)];
}