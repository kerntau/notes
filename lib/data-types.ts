export type DataRow = Record<string, string | number | null | undefined>;

export type DataColumn = {
  field: string;
  header: string;
  width?: number;
  type?: 'text' | 'number' | 'code' | 'url';
  filter?: boolean;
  sortable?: boolean;
  cellClass?: string;
};

export type MajorRow = {
  year: number;
  school: string;
  type: string | null;
  major: string;
  code: string | null;
  planRegular: string | null;
  planSpecial: string | null;
  planVeteran: string | null;
  planSkill: string | null;
  planTotal: string | null;
  tuition: string | null;
  applicants: string | null;
  admitted: string | null;
  minScore: string | null;
  englishLine: string | null;
  subjectLine: string | null;
  courses: string | null;
  books: string | null;
  scope: string | null;
  confidence: string | null;
  sourceType: string | null;
  sourceUrl: string | null;
  note: string | null;
};

export type ExamRow = {
  year: number;
  school: string;
  type: string | null;
  major: string;
  publicCourse: string | null;
  course1: string | null;
  course2: string | null;
  totalScore: string | null;
  questionLimit: string | null;
  books: string | null;
  line: string | null;
  confidence: string | null;
  sourceUrl: string | null;
};