// 发布层数据加载：按需请求 JSON，按数据集/年份缓存。
// 数据 URL 带 manifest.version，静态托管可长期缓存；换版本自动失效。

import type { AnalysisQuery, DatasetId } from './types';
import { DATASETS } from './registry';
import { withBase } from './base-path';

export type Manifest = {
  schemaVersion: number;
  version: string;
  generatedAt: string;
  counts: Record<string, number>;
  years: { major: number[]; exam: number[]; school: number[] };
  datasets: Record<DatasetId, { label: string; grain: string; rows: number; shard: string }>;
};

const BASE = withBase('/data/v1');
let manifestPromise: Promise<Manifest> | null = null;
let valuesPromise: Promise<ValuesIndex> | null = null;
const dataCache = new Map<string, Promise<unknown[]>>();
const entityCache = new Map<string, Promise<unknown[]>>();
const supportCache = new Map<string, Promise<unknown>>();

export type DimensionValue = { value: string | number; count: number };
export type ValuesIndex = Record<string, Record<string, DimensionValue[]>>;

export type SchoolEntity = {
  id: string;
  name: string;
  aliases: string[];
  years: number[];
  firstYear: number | null;
  lastYear: number | null;
  type: string | null;
  location: string | null;
  authority: string | null;
  planTotal: number;
  majorCount: number;
  status: string;
  namesByYear: Record<string, string>;
};

export type MajorEntity = {
  id: string;
  name: string;
  code: string | null;
  codes: string[];
  majorCategory: string | null;
  firstYear: number | null;
  lastYear: number | null;
  years: number[];
  yearCount: number;
  schoolCount: number;
  planTotal: number;
  planByType: Record<string, number>;
  planByYear: Record<string, number>;
  rows: number;
};

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataError';
  }
}

async function fetchJson<T>(url: string, cache: RequestCache): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { cache });
  } catch {
    throw new DataError(`数据请求失败：${url}`);
  }
  if (!res.ok) throw new DataError(`数据请求失败：${url}（HTTP ${res.status}）`);
  try {
    return (await res.json()) as T;
  } catch {
    throw new DataError(`数据格式错误：${url}`);
  }
}

export async function getManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetchJson<Manifest>(`${BASE}/manifest.json`, 'no-cache').catch((e) => {
      manifestPromise = null;
      throw e;
    });
  }
  return manifestPromise;
}

function shardPath(dataset: DatasetId, year?: number): string {
  const def = DATASETS[dataset];
  if (def.shard.includes('{year}')) {
    if (year === undefined) throw new DataError(`${dataset} 需要年份`);
    return def.shard.replace('{year}', String(year));
  }
  return def.shard;
}

async function loadShard<T>(path: string, version: string): Promise<T[]> {
  const key = `${version}:${path}`;
  let p = dataCache.get(key);
  if (!p) {
    p = fetchJson<T[]>(`${BASE}/${path}?v=${version}`, 'force-cache');
    dataCache.set(key, p);
    p.catch(() => dataCache.delete(key));
  }
  return (await p) as T[];
}

/** 查询需要加载的年份；同比指标多取一年。 */
export function neededYears(query: AnalysisQuery): number[] | undefined {
  const def = DATASETS[query.dataset];
  if (query.dataset !== 'plans' && query.dataset !== 'exams') return undefined;
  const available = [...(def.years ?? [])];
  let from = query.yearRange?.[0] ?? available[0];
  const to = query.yearRange?.[1] ?? available[available.length - 1];
  const hasYoY = query.dimensions.includes('year')
    && query.metrics.some((m) => m.id.endsWith('.planYoY') || m.id.endsWith('.planGrowth'));
  if (hasYoY) from -= 1;
  return available.filter((y) => y >= from && y <= to);
}

/** 加载数据集行；plans/exams 按年并行请求。 */
export async function loadDataset(dataset: DatasetId, years?: number[]): Promise<Record<string, unknown>[]> {
  const manifest = await getManifest();
  const def = DATASETS[dataset];
  if (def.shard.includes('{year}')) {
    const list = years?.length ? years : def.years ?? [];
    if (!list.length) throw new DataError(`${dataset} 没有可加载年份`);
    const shards = await Promise.all(list.map((y) => loadShard<Record<string, unknown>>(shardPath(dataset, y), manifest.version)));
    return shards.flat();
  }
  return loadShard<Record<string, unknown>>(shardPath(dataset), manifest.version);
}

export function clearDataCache(): void {
  dataCache.clear();
  manifestPromise = null;
  valuesPromise = null;
  entityCache.clear();
  supportCache.clear();
}

/** 维度取值索引：筛选器/搜索框用，避免加载全量明细。 */
export async function getDimensionValues(dataset: DatasetId): Promise<Record<string, DimensionValue[]>> {
  if (!valuesPromise) {
    valuesPromise = getManifest()
      .then((manifest) => fetchJson<ValuesIndex>(`${BASE}/indexes/values.json?v=${manifest.version}`, 'force-cache'))
      .catch((e) => {
        valuesPromise = null;
        throw e;
      });
  }
  const all = await valuesPromise;
  return all[dataset] ?? {};
}

async function loadEntities<T>(kind: 'schools' | 'majors'): Promise<T[]> {
  const manifest = await getManifest();
  const key = `${kind}:${manifest.version}`;
  let p = entityCache.get(key);
  if (!p) {
    p = fetchJson<T[]>(`${BASE}/dimensions/${kind}.json?v=${manifest.version}`, 'force-cache');
    entityCache.set(key, p);
    p.catch(() => entityCache.delete(key));
  }
  return (await p) as T[];
}

export function loadSchoolEntities(): Promise<SchoolEntity[]> {
  return loadEntities<SchoolEntity>('schools');
}

export function loadMajorEntities(): Promise<MajorEntity[]> {
  return loadEntities<MajorEntity>('majors');
}

export async function loadQuality<T = unknown>(): Promise<T> {
  const manifest = await getManifest();
  const key = `quality:${manifest.version}`;
  let p = supportCache.get(key);
  if (!p) {
    p = fetchJson<T>(`${BASE}/quality.json?v=${manifest.version}`, 'force-cache');
    supportCache.set(key, p);
    p.catch(() => supportCache.delete(key));
  }
  return (await p) as T;
}

export async function loadSupport<T = unknown>(name: 'sources' | 'checks' | 'transitions' | 'exam-dates'): Promise<T> {
  const manifest = await getManifest();
  const key = `${name}:${manifest.version}`;
  let p = supportCache.get(key);
  if (!p) {
    p = fetchJson<T>(`${BASE}/support/${name}.json?v=${manifest.version}`, 'force-cache');
    supportCache.set(key, p);
    p.catch(() => supportCache.delete(key));
  }
  return (await p) as T;
}

export type DictionaryEntry = {
  dataset: string;
  field: string;
  label: string;
  type: string;
  unit: string;
  missing: string;
  source: string;
  note: string;
};

export async function loadDictionary(): Promise<DictionaryEntry[]> {
  const manifest = await getManifest();
  const key = `dictionary:${manifest.version}`;
  let p = supportCache.get(key);
  if (!p) {
    p = fetchJson<DictionaryEntry[]>(`${BASE}/dictionary.json?v=${manifest.version}`, 'force-cache');
    supportCache.set(key, p);
    p.catch(() => supportCache.delete(key));
  }
  return (await p) as DictionaryEntry[];
}
