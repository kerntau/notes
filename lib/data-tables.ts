// 由 scripts/build-data.mjs 生成，请勿手改。
import type { ExamRow, MajorRow } from './data-types';

export const majorYears = [2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026] as const;
export const examYears = [2022,2023,2024,2025,2026] as const;

export const majorTables: Record<string, () => Promise<MajorRow[]>> = {
  '2016': () => import('@/content/data/majors/2016.json').then((m) => m.default as MajorRow[]),
  '2017': () => import('@/content/data/majors/2017.json').then((m) => m.default as MajorRow[]),
  '2018': () => import('@/content/data/majors/2018.json').then((m) => m.default as MajorRow[]),
  '2019': () => import('@/content/data/majors/2019.json').then((m) => m.default as MajorRow[]),
  '2020': () => import('@/content/data/majors/2020.json').then((m) => m.default as MajorRow[]),
  '2021': () => import('@/content/data/majors/2021.json').then((m) => m.default as MajorRow[]),
  '2022': () => import('@/content/data/majors/2022.json').then((m) => m.default as MajorRow[]),
  '2023': () => import('@/content/data/majors/2023.json').then((m) => m.default as MajorRow[]),
  '2024': () => import('@/content/data/majors/2024.json').then((m) => m.default as MajorRow[]),
  '2025': () => import('@/content/data/majors/2025.json').then((m) => m.default as MajorRow[]),
  '2026': () => import('@/content/data/majors/2026.json').then((m) => m.default as MajorRow[]),
};

export const examTables: Record<string, () => Promise<ExamRow[]>> = {
  '2022': () => import('@/content/data/exams/2022.json').then((m) => m.default as ExamRow[]),
  '2023': () => import('@/content/data/exams/2023.json').then((m) => m.default as ExamRow[]),
  '2024': () => import('@/content/data/exams/2024.json').then((m) => m.default as ExamRow[]),
  '2025': () => import('@/content/data/exams/2025.json').then((m) => m.default as ExamRow[]),
  '2026': () => import('@/content/data/exams/2026.json').then((m) => m.default as ExamRow[]),
};
