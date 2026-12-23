export type DailyQuestion = {
  id: string;
  classLevel: 10 | 12;
  subjectId: string;
  chapterId: string;
  text: string;
  concepts: string[][];
  need: number;
  sampleAnswer: string;
};

export const dailyQuestions: DailyQuestion[] = [];
