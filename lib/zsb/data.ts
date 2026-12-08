// 浏览器端轻量数据加载器（fetch public/data/*.json + 内存缓存 + IndexedDB 持久化缓存）。

import { withBase } from './base-path';
import { BUILD_DATA_VERSION } from './data-version';
import { idbGet, idbPruneExceptVersion, idbSet } from './idb-cache';
import type { PlanRow } from './query';
import { buildVocationalIndex, type VocationalCatalog, type VocationalIndex } from './vocational';

export type SchoolTransition = {
  year: number | null;
  event: string;
  detail: string;
};

export type SchoolChangesSummary = {
  prevYear: number;
  planDelta: number | null;
  planDeltaPct: number | null;
  expandedMajors: number;
  shrunkMajors: number;
  addedMajors: string[];
  removedMajors: string[];
  examChangedMajors: number;
};

export type SchoolEntity = {
  id: string;
  name: string;
  py?: string;
  pyInit?: string;
  badge: string | null;
  aliases: string[];
  years: number[];
  firstYear: number | null;
  lastYear: number | null;
  isActive2026: boolean;
  type: string | null;
  location: string | null;
  authority: string | null;
  majorCount: number;
  latestMajorCount: number;
  planTotal: number;
  latestPlan: number | null;
  latestPlanRegular: number | null;
  latestPlanSpecial: number | null;
  latestPlanVeteran: number | null;
  latestPlanSkill: number | null;
  latestApplicants: number | null;
  latestApplicantsRegular: number | null;
  latestPlanRate: number | null;
  latestApplyRatio: number | null;
  admitRate2025: number | null;
  tuitionRange: [number, number] | null;
  latestTuitionText: string | null;
  latestLine: string | null;
  scoreMinRange2026?: [number, number] | null;
  scoreSourceUrl2026?: string | null;
  scoreNote2026?: string | null;
  latestChanges?: SchoolChangesSummary | null;
  latestNote: string | null;
  planByYear: Record<string, number>;
  applicantsByYear: Record<string, number>;
  admitRateByYear: Record<string, number>;
  transitions: SchoolTransition[];
  status: string;
};

export type MajorEntity = {
  id: string;
  name: string;
  py?: string;
  pyInit?: string;
  code: string | null;
  majorCategory: string | null;
  years: number[];
  firstYear: number | null;
  lastYear: number | null;
  isActive2026: boolean;
  yearCount: number;
  schoolCount: number;
  latestSchoolCount: number;
  latestPublicSchools: number;
  latestPrivateSchools: number;
  planTotal: number;
  latestPlan: number | null;
  latestPlanRegular: number | null;
  latestPublicPlan: number | null;
  latestPrivatePlan: number | null;
  latestApplicants: number | null;
  latestPlanRate: number | null;
  tuitionRange: [number, number] | null;
  topCourses: string[];
  planByYear: Record<string, number>;
  publicPlanByYear: Record<string, number>;
  privatePlanByYear: Record<string, number>;
  applicantsByYear: Record<string, number>;
};

export type PolicyDetails = {
  eligibility: string | null;
  categories: string | null;
  platform: string | null;
  fee: string | null;
  review: string | null;
  admission: string | null;
  durationYears: string | null;
  degree: string | null;
  tuitionAid: string | null;
};

export type AnnualRow = {
  year: number;
  schoolsTotal: number | null;
  publicSchools: number | null;
  privateSchools: number | null;
  planTotal: number | null;
  planRegular: number | null;
  planSpecial: number | null;
  planVeteran: number | null;
  planSkill: number | null;
  planRegularPublic: number | null;
  planRegularPrivate: number | null;
  publicSharePct: number | null;
  applicantsTotal: number | null;
  applicantsRegular: number | null;
  admittedTotal: number | null;
  admitRateOverall: number | null;
  admitRatePublic: number | null;
  admitRatePrivate: number | null;
  planApplicantRatio: number | null;
  suppPlan: number | null;
  suppApplicants: number | null;
  suppRate: number | null;
  docTitle: string | null;
  docNumber: string | null;
  docDate: string | null;
  docUrl: string | null;
  regTime: string | null;
  examTime: string | null;
  examSubjects: string | null;
  volunteerRule: string | null;
  policy: PolicyDetails | null;
};

export type TransitionRow = {
  id: string;
  school: string;
  rawSchool: string;
  schoolId: string | null;
  schoolBadge: string | null;
  year: number | null;
  event: string;
  detail: string;
};

export type PublishedMinScoreRow = {
  schoolId: string;
  school: string;
  schoolBadge: string | null;
  majorId: string;
  major: string;
  majorCategory: string | null;
  totalScore: number | null;
  minScore: number;
  minEnglish: number | null;
  minMajorCourse: number | null;
  specialMinScore: number | null;
  veteranMinScore: number | null;
  planRegular: number | null;
  applicants: number | null;
  planRatePct: number | null;
  singleCourseLine: string | null;
  sourceUrl: string | null;
};

export type SchoolLineRow = {
  schoolId: string;
  school: string;
  badge: string | null;
  type: string | null;
  location: string | null;
  totalScoreText: string;
  singleCourseLine: string;
  minScoreRange: [number, number] | null;
  sourceUrl: string | null;
};

export type SiteInsights = {
  timeline2027: { step: string; window: string; title: string; detail: string }[];
  policyNodes: { year: number; direction: string; title: string; detail: string }[];
  guidance2027: { tag: string; title: string; body: string }[];
  csTrend: { year: number; rows: number; schools: number; planRegular: number; sharePct: number | null }[];
  topMajors2026: {
    id: string;
    name: string;
    majorCategory: string | null;
    planRegular: number;
    planTotal: number;
    publicSchools: number;
    privateSchools: number;
    publicPlan: number;
    privatePlan: number;
  }[];
  scores2026?: {
    publishedMinScores: PublishedMinScoreRow[];
    schoolLines: SchoolLineRow[];
  };
};

type Manifest = { version: string; years: number[] };

const BASE = withBase('/data');
export const DATA_VERSION_STORAGE_KEY = 'zsb_2027_data_ver';
export const DATA_VERSION_UPDATED_EVENT = 'zsb:data-version-updated';

const cache = new Map<string, Promise<unknown>>();
let activeVersion: string = BUILD_DATA_VERSION;
let manifestValidated = false;
let manifestCheckInflight = false;
let prunedVersion: string | null = null;

async function getJson<T>(url: string, mode: RequestCache = 'force-cache', retries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { cache: mode });
      if (!res.ok) throw new Error(`加载失败 (${res.status}): ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

/** 校验远端 manifest.json 版本号：同步更新 IndexedDB 缓存空间，并在检测到新数据包时广播更新事件。 */
export function revalidateDataManifest(): void {
  if (typeof window === 'undefined' || manifestCheckInflight) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  manifestCheckInflight = true;

  getJson<Manifest>(`${BASE}/manifest.json`, 'no-cache', 0)
    .then((m) => {
      if (!m?.version) return;
      const prevStored = (() => {
        try {
          return window.localStorage.getItem(DATA_VERSION_STORAGE_KEY);
        } catch {
          return null;
        }
      })();

      const hasRemoteUpdate =
        (prevStored !== null && prevStored !== m.version) ||
        (prevStored === null && m.version !== BUILD_DATA_VERSION);

      activeVersion = m.version;
      if (prunedVersion !== m.version) {
        prunedVersion = m.version;
        void idbPruneExceptVersion(m.version);
      }
      try {
        window.localStorage.setItem(DATA_VERSION_STORAGE_KEY, m.version);
      } catch {}

      if (hasRemoteUpdate) {
        window.dispatchEvent(new CustomEvent<string>(DATA_VERSION_UPDATED_EVENT, { detail: m.version }));
      }
    })
    .catch(() => {
      // 离线或弱网时保持使用构建期版本，不阻塞业务请求
    })
    .finally(() => {
      manifestCheckInflight = false;
    });
}

/** 后台非阻塞校验 manifest.json：首屏直接使用构建内联版本号实现 0 RTT 瞬时读取，同时兼容远端热更数据包。 */
function scheduleManifestRevalidation(): void {
  if (manifestValidated || typeof window === 'undefined') return;
  manifestValidated = true;
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => revalidateDataManifest(), { timeout: 2500 });
  } else {
    setTimeout(() => revalidateDataManifest(), 300);
  }
}

function getVersionSync(): string {
  scheduleManifestRevalidation();
  return activeVersion;
}

async function cached<T>(rel: string): Promise<T> {
  const v = getVersionSync();
  const key = `${v}:${rel}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const fromIdb = await idbGet<T>(key);
      if (fromIdb !== null) return fromIdb;
      const fresh = await getJson<T>(`${BASE}/${rel}?v=${v}`);
      void idbSet(key, fresh);
      return fresh;
    })().catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, p);
  }
  return (await p) as T;
}

export const loadSchools = () => cached<SchoolEntity[]>('schools.json');
export const loadMajors = () => cached<MajorEntity[]>('majors.json');
export const loadAnnual = () => cached<AnnualRow[]>('annual.json');
export const loadTransitions = () => cached<TransitionRow[]>('transitions.json');
export const loadInsights = () => cached<SiteInsights>('insights.json');
export const loadVocationalCatalog = () => cached<VocationalCatalog>('vocational.json');

let vocationalIndexP: Promise<VocationalIndex> | null = null;
export function loadVocationalIndex(): Promise<VocationalIndex> {
  if (!vocationalIndexP) {
    vocationalIndexP = loadVocationalCatalog()
      .then((c) => buildVocationalIndex(c.items))
      .catch((e) => {
        vocationalIndexP = null;
        throw e;
      });
  }
  return vocationalIndexP;
}

export async function loadPlans(years: number[]): Promise<PlanRow[]> {
  const chunks = await Promise.all(years.map((y) => cached<PlanRow[]>(`plans/${y}.json`)));
  return chunks.flat();
}
