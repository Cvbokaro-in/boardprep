import type { Subject, Test } from "@/lib/types";

export const subjects: Subject[] = [];
export const tests: Test[] = [];

export const testById = (id: string) => tests.find((test) => test.id === id);
export const subjectById = (id: string) => subjects.find((subject) => subject.id === id);
export const chapterName = (chapterId: string) => chapterId;

export const testMarks = (test: Test) => {
  if (typeof test.totalMarks === "number" && test.totalMarks > 0) return test.totalMarks;
  if (test.questions && test.questions.length > 0) {
    return test.questions.reduce((sum, question) => sum + (question.marks ?? 0), 0);
  }
  return 0;
};
