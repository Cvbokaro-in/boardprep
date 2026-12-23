export type FormulaCard = {
  label: string;
  expr: string;
  note: string;
};

export type KeyConcept = {
  title: string;
  detail: string;
};

export type ImportantQuestion = {
  tag: string;
  marks: number;
  question: string;
  solution: string;
};

export type ChapterRevisionSheet = {
  chapterSlug: string;
  chapterName: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  subtitle: string;
  overview: string;
  formulas: FormulaCard[];
  tableTitle: string;
  tableHeaders: string[];
  tableRows: string[][];
  keyPoints: KeyConcept[];
  importantQuestions: ImportantQuestion[];
  examWatchOut: string;
  pdfUrl: string;
};

export type RevisionSheetMetadata = {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  chapter: string;
  chapterSlug: string;
  chapterName: string;
  classLevel: 10 | 12;
  summary: string;
  subtitle: string;
  pdfUrl: string;
};

export const REVISION_SHEET_METADATA: RevisionSheetMetadata[] = [];
export const REVISION_SHEETS: RevisionSheetMetadata[] = REVISION_SHEET_METADATA;

export function getRevisionSheetMetadata(filters?: {
  classLevel?: 10 | 12;
  subjectId?: string;
  subjectSlug?: string;
  chapterSlug?: string;
}): RevisionSheetMetadata[] {
  if (!filters) return REVISION_SHEET_METADATA;
  return REVISION_SHEET_METADATA.filter((item) => {
    if (filters.classLevel && item.classLevel !== filters.classLevel) return false;
    if (filters.subjectId && item.subjectId !== filters.subjectId) return false;
    if (filters.subjectSlug && item.subjectSlug.toLowerCase() !== filters.subjectSlug.toLowerCase()) return false;
    if (filters.chapterSlug && item.chapterSlug !== filters.chapterSlug) return false;
    return true;
  });
}

export function getRevisionSheetMetaBySlug(
  chapterSlug: string,
  classLevel?: 10 | 12
): RevisionSheetMetadata | undefined {
  return REVISION_SHEET_METADATA.find(
    (item) => item.chapterSlug === chapterSlug &&
      (classLevel === undefined || item.classLevel === classLevel)
  );
}

export async function loadRevisionSheetContent(
  chapterSlug: string,
  classLevel?: 10 | 12
): Promise<ChapterRevisionSheet | undefined> {
  const { REVISION_SHEETS_FULL } = await import("./revisionSheetsFull");
  return REVISION_SHEETS_FULL.find(
    (item) => item.chapterSlug === chapterSlug &&
      (classLevel === undefined || item.classLevel === classLevel)
  );
}

export const getRevisionSheet = loadRevisionSheetContent;
