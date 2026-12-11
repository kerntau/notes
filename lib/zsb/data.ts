// 浏览器端轻量数据加载器（直接 fetch public/data/*.json + 内存缓存）。

import { withBase } from './base-path';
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
const cache = new Map<string, Promise<unknown>>();
let manifestP: Promise<Manifest> | null = null;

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

async function getVersion(): Promise<string> {
  if (!manifestP) {
    manifestP = getJson<Manifest>(`${BASE}/manifest.json`, 'no-cache').catch((e) => {
      manifestP = null;
      throw e;
    });
  }
  return (await manifestP).version;
}

async function cached<T>(rel: string): Promise<T> {
  const v = await getVersion();
  const key = `${v}:${rel}`;
  let p = cache.get(key);
  if (!p) {
    p = getJson<T>(`${BASE}/${rel}?v=${v}`).catch((e) => {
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

export async function loadPlans(years: number[]): Promise<PlanRow[]> {
  const chunks = await Promise.all(years.map((y) => cached<PlanRow[]>(`plans/${y}.json`)));
  return chunks.flat();
}
