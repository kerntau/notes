// 浏览器端轻量数据加载器（直接 fetch public/data/*.json + 内存缓存）。

import { withBase } from './base-path';
import { unpackPlans, type packPlans } from './plan-archive.mjs';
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

export type SchoolCategory = '公办' | '民办' | '独立学院';

export type SchoolProfileSource = {
  title: string;
  url: string;
  support: string | null;
  tier: 'official' | 'repost' | 'third_party';
  from: 'main' | 'supp' | 'both';
};

export type SchoolProfileDetail = {
  schoolId: string;
  name: string;
  schoolCategory: SchoolCategory;
  city: string | null;
  founded: number | null;
  website: string | null;
  zsbWebsite: string | null;
  admissionsPhone: string | null;
  phoneHours: string | null;
  complaintContact: string | null;
  address: string | null;
  status: string | null;
  confidence: '高' | '中' | '低' | null;
  sourcesCount: number;
  tagline: string | null;
  highlights: string[];
  dormFeeRange: [number, number] | null;
  dormSummary: string | null;
  applicationFee: string | null;
  sections: {
    overview: string[];
    history: string[];
    disciplines: string[];
    cost: string[];
    campus: string[];
    admissionNotes: string[];
    extraRestrictions: string[];
    tips: string[];
    discrepancyNotes: string[];
  };
  sources: SchoolProfileSource[];
  updatedAt: string;
};

export type ProfileMethodology = {
  updatedAt: string;
  coverage: string;
  sourceTiers: { id: string; label: string; detail: string }[];
  missingDefinitions: { label: string; meaning: string }[];
  principles: string[];
};

export type SearchIndexEntry = {
  id: string;
  kind: 'school' | 'major' | 'junior';
  name: string;
  sub: string;
  code?: string | null;
  codes?: string[];
  courses?: string[];
  badge?: string | null;
  type?: string | null;
  schoolCategory?: SchoolCategory | null;
  category?: string | null;
  majorClass?: string | null;
  city?: string | null;
  isActive?: boolean;
  shortAliases: string[];
  oldAliases: string[];
  py: string;
  pyInit: string;
  aliasPy: string[];
  aliasPyInit: string[];
  extraTokens: string[];
};

export type SearchIndexData = {
  schools: SearchIndexEntry[];
  majors: SearchIndexEntry[];
  juniors: SearchIndexEntry[];
};

/** 校表原始计划与跨年可比较的普通计划、报名和总计划分开保存。 */
export type SchoolAdmissionYear = {
  total: number | null;
  listed: number | null;
  regular: number | null;
  special?: number;
  veteran?: number;
  skill?: number;
  veteranApplicants?: number;
  applicants: number | null;
  ratePct: number | null;
  sample: number | null;
  regularOnly?: boolean;
  schoolRegular?: number;
  otherSource?: string;
};

export type SchoolEntity = {
  id: string;
  name: string;
  badge: string | null;
  aliases: string[];
  shortAliases?: string[];
  years: number[];
  firstYear: number | null;
  lastYear: number | null;
  isActive2026: boolean;
  type: string | null;
  schoolCategory?: SchoolCategory;
  location: string | null;
  authority: string | null;
  founded?: number | null;
  tagline?: string | null;
  website?: string | null;
  zsbWebsite?: string | null;
  admissionsPhone?: string | null;
  phoneHours?: string | null;
  address?: string | null;
  dormFeeRange?: [number, number] | null;
  dormSummary?: string | null;
  estimatedAnnualCostRange?: [number, number] | null;
  applicationFee?: string | null;
  highlights?: string[];
  topWarnings?: string[];
  profileConfidence?: '高' | '中' | '低' | null;
  sourcesCount?: number;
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
  admissionsByYear: Record<string, SchoolAdmissionYear>;
  planByYear: Record<string, number>;
  applicantsByYear: Record<string, number>;
  admitRateByYear: Record<string, number>;
  transitions: SchoolTransition[];
  status: string;
};

export type MajorEntity = {
  id: string;
  name: string;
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
  examCourses: string[];
  courseCounts: number[];
  codes: string[];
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
  dataNote?: string | null;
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
  schoolCategory?: SchoolCategory;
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
  csTrend: { year: number; rows: number; schools: number; planRegular: number | null; sharePct: number | null }[];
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
    majorChoices: { label: string; value: string }[];
    publishedMinScores: PublishedMinScoreRow[];
    schoolLines: SchoolLineRow[];
  };
};

type Manifest = { version: string; years: number[] };

const BASE = withBase('/data');
const cache = new Map<string, Promise<unknown>>();
let manifestP: Promise<Manifest> | null = null;

type Decoder<T> = (source: unknown) => T;

async function getJson<T>(url: string, mode: RequestCache, decode?: Decoder<T>): Promise<T> {
  const retries = 1;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { cache: attempt > 0 ? 'reload' : mode, signal: AbortSignal.timeout?.(12000) });
      if (!res.ok) throw new Error(`加载失败 (${res.status}): ${url}`);
      const data = await res.json();
      if (url.startsWith(`${BASE}/vocational.json?`) && (!Array.isArray(data?.items) || !data.items.length)) {
        throw new Error('专科专业目录为空或格式错误');
      }
      if (url.startsWith(`${BASE}/contacts.json?`) && !Array.isArray(data)) {
        throw new Error('院校联系方式格式错误');
      }
      return decode ? decode(data) : data as T;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

async function getVersion(): Promise<string> {
  if (process.env.NEXT_PUBLIC_DATA_VERSION) return process.env.NEXT_PUBLIC_DATA_VERSION;
  if (!manifestP) {
    manifestP = getJson<Manifest>(`${BASE}/manifest.json`, 'no-cache').catch((e) => {
      manifestP = null;
      throw e;
    });
  }
  return (await manifestP).version;
}

async function cached<T>(rel: string, decode?: Decoder<T>): Promise<T> {
  const v = await getVersion();
  const key = `${v}:${rel}`;
  let p = cache.get(key);
  if (!p) {
    p = getJson<T>(`${BASE}/${rel}?v=${v}`, 'force-cache', decode).catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, p);
  }
  return (await p) as T;
}

export const loadSchools = () => cached<SchoolEntity[]>('schools.json');
export type SchoolContact = Pick<SchoolEntity, 'id' | 'website' | 'zsbWebsite' | 'admissionsPhone' | 'phoneHours' | 'topWarnings'>;
/** 查询清单只需要招办信息和报考提醒。 */
export const loadContacts = () => cached<SchoolContact[]>('contacts.json');
export const loadMajors = () => cached<MajorEntity[]>('majors.json');
export const loadAnnual = () => cached<AnnualRow[]>('annual.json');
export const loadTransitions = () => cached<TransitionRow[]>('transitions.json');
export const loadInsights = () => cached<SiteInsights>('insights.json');
export const loadVocationalCatalog = () => cached<VocationalCatalog>('vocational.json');
export const loadSearchIndex = () => cached<SearchIndexData>('search-index.json');
export const loadMethodology = () => cached<ProfileMethodology>('methodology.json');
export const loadSchoolProfile = (schoolId: string) => cached<SchoolProfileDetail>(`school-profiles/${schoolId}.json`);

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

/** 仅缓存解包成功的当年数据。旧版本或损坏的响应与网络异常共用重试机制。 */
export function loadPlanYear(year: number): Promise<PlanRow[]> {
  return cached<PlanRow[]>(`lookup/${year}.json`, (source) => {
    const rows = unpackPlans(source as ReturnType<typeof packPlans>);
    if (!rows.length || rows.some((row) => row.year !== year || !row.schoolId || !row.majorId)) {
      throw new Error(`${year} 年招生索引年份或标识不符`);
    }
    return rows;
  });
}

/** 查询或对照所选年份，相同年份不重复累计。 */
export async function loadPlans(years: number[]): Promise<PlanRow[]> {
  const chunks = await Promise.all([...new Set(years)].map(loadPlanYear));
  return chunks.flat();
}
