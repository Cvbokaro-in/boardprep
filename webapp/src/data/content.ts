import type { Question, Subject, Test } from "@/lib/types";

export const subjects: Subject[] = [];
export const questions: Question[] = [];
export const tests: Test[] = [];

export const testById = (id: string) => tests.find((test) => test.id === id);
export const subjectById = (id: string) => subjects.find((subject) => subject.id === id);
export const questionById = (id: string) => questions.find((question) => question.id === id);
export const chapterName = (chapterId: string) => chapterId;
