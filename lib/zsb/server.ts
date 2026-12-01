// 构建期服务端读取 public/data/*.json，直接把详情页与首页所需数据内联到静态 HTML（零加载闪烁）。

import fs from 'node:fs';
import path from 'node:path';
import type { AnnualRow, MajorEntity, SchoolEntity, SiteInsights, TransitionRow } from './data';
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

export type DataMeta = {
  generatedAt: string;
  version?: string;
  majorYears?: number[];
};

const FALLBACK_GENERATED_AT = '2026-11-26T15:37:18.686Z';

/** 读取数据构建时间戳与版本元信息（用于 sitemap lastmod 与 JSON-LD dateModified）。 */
export function readDataMeta(): DataMeta {
  const cacheKey = '__data_meta__';
  const hit = cache.get(cacheKey);
  if (hit) return hit as DataMeta;
  let generatedAt = FALLBACK_GENERATED_AT;
  let version: string | undefined;
  let majorYears: number[] | undefined;

  const contentMetaPath = path.join(process.cwd(), 'content/data/meta.json');
  if (fs.existsSync(contentMetaPath)) {
    const raw = JSON.parse(fs.readFileSync(contentMetaPath, 'utf8')) as Partial<DataMeta>;
    if (typeof raw.generatedAt === 'string' && raw.generatedAt) generatedAt = raw.generatedAt;
    if (Array.isArray(raw.majorYears)) majorYears = raw.majorYears;
  }

  const manifestPath = path.join(DIR, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      version?: string;
      generatedAt?: string;
      years?: number[];
    };
    if (typeof manifest.version === 'string' && manifest.version) version = manifest.version;
    if (typeof manifest.generatedAt === 'string' && manifest.generatedAt) generatedAt = manifest.generatedAt;
    if (!majorYears && Array.isArray(manifest.years)) majorYears = manifest.years;
  }

  const out: DataMeta = { generatedAt, version, majorYears };
  cache.set(cacheKey, out);
  return out;
}

export const readSchools = () => read<SchoolEntity[]>('schools.json');
export const readMajors = () => read<MajorEntity[]>('majors.json');
export const readAnnual = () => read<AnnualRow[]>('annual.json');
export const readTransitions = () => read<TransitionRow[]>('transitions.json');
export const readInsights = () => read<SiteInsights>('insights.json');
export const readVocationalCatalog = () => read<VocationalCatalog>('vocational.json');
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
