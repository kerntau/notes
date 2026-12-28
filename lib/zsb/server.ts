// 构建期服务端读取 public/data/*.json，直接把详情页与首页所需数据内联到静态 HTML（零加载闪烁）。

import fs from 'node:fs';
import path from 'node:path';
import type {
  AnnualRow,
  MajorEntity,
  ProfileMethodology,
  SchoolEntity,
  SchoolProfileDetail,
  SearchIndexData,
  SiteInsights,
  TransitionRow,
} from './data';
import type { PlanRow } from './query';
import type { VocationalCatalog } from './vocational';

const DIR = path.join(process.cwd(), 'public/data');
const cache = new Map<string, unknown>();

function read<T>(rel: string): T {
  const hit = cache.get(rel);
  if (hit) return hit as T;
  const full = path.join(DIR, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`静态数据缺失：${full}，请先运行 npm run data:build`);
  }
  const parsed = JSON.parse(fs.readFileSync(full, 'utf8')) as T;
  cache.set(rel, parsed);
  return parsed;
}

/** 数据资料的汇编日期与页面构建时间分开记录。 */
export function compilationDate() {
  return read<{ generatedAt: string }>('manifest.json').generatedAt.slice(0, 10);
}

export const readSchools = () => read<SchoolEntity[]>('schools.json');
/** 目录页在构建时仅选取对应索引，避免客户端再请求全站搜索数据。 */
export const readSearchIndex = () => read<SearchIndexData>('search-index.json');
export const readMajors = () => read<MajorEntity[]>('majors.json');
export const readAnnual = () => read<AnnualRow[]>('annual.json');
/** 查询与分析只需要按年的数值，不将整套政策长文打入页面。 */
export function readPlanSummaries() {
  return readAnnual().map(({ year, planTotal, planRegular, planSpecial, planVeteran, planSkill,
    planRegularPublic, planRegularPrivate, publicSharePct, applicantsRegular }) => ({
    year, planTotal, planRegular, planSpecial, planVeteran, planSkill,
    planRegularPublic, planRegularPrivate, publicSharePct, applicantsRegular,
  }));
}

export const readTransitions = () => read<TransitionRow[]>('transitions.json');
export const readInsights = () => read<SiteInsights>('insights.json');
export const readVocationalCatalog = () => read<VocationalCatalog>('vocational.json');
export const readMethodology = () => read<ProfileMethodology>('methodology.json');
export const readSchoolProfile = (schoolId: string): SchoolProfileDetail | null => {
  const rel = `school-profiles/${schoolId}.json`;
  const full = path.join(DIR, rel);
  if (!fs.existsSync(full)) return null;
  return read<SchoolProfileDetail>(rel);
};
export const readPlansByYear = (year: number) => read<PlanRow[]>(`plans/${year}.json`);

export function findSchool(id: string) {
  return readSchools().find((s) => s.id === id);
}

export function findMajor(id: string) {
  return readMajors().find((m) => m.id === id);
}

export function readSchoolPlans(schoolId: string, year: number): PlanRow[] {
  return readPlansByYear(year)
    .filter((r) => r.schoolId === schoolId)
    .sort((a, b) => (b.planTotalNum ?? -1) - (a.planTotalNum ?? -1));
}

export function readSchoolPlansByYears(schoolId: string, years: number[]): Record<number, PlanRow[]> {
  const out: Record<number, PlanRow[]> = {};
  for (const y of years) {
    // plansByYear 已涵盖该校全部年份，去掉每行重复的 history 避免静态 HTML 膨胀，前端直接由 plansByYear 现算。
    const rows = readSchoolPlans(schoolId, y).map(({ history: _drop, ...rest }) => rest);
    if (rows.length) out[y] = rows;
  }
  return out;
}

export function readMajorPlans(majorId: string, year: number): PlanRow[] {
  return readPlansByYear(year)
    .filter((r) => r.majorId === majorId)
    .sort((a, b) => (b.planTotalNum ?? -1) - (a.planTotalNum ?? -1));
}

export function readMajorPlansByYears(majorId: string, years: number[]): Record<number, PlanRow[]> {
  const out: Record<number, PlanRow[]> = {};
  for (const y of years) {
    const rows = readMajorPlans(majorId, y).map(({ history: _drop, ...rest }) => rest);
    if (rows.length) out[y] = rows;
  }
  return out;
}
