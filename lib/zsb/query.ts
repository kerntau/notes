// 2027 湖北专升本查询引擎：结合教育部高职专科标准目录的确定性匹配、四类计划切换、科目清洗与多维分面统计。

import { classifyUnmatchedScope, matchScopeDetail, normalizeName, parseScope, type MatchLevel } from './scope';
import { fuzzyMatchFields } from './search';
import { resolveJuniorMajor, type ResolvedJuniorMajor, type VocationalIndex } from './vocational';
import type { SchoolCategory } from './data';

export type Track = 'regular' | 'special' | 'veteran' | 'skill' | 'all';
export type ExamStability = 'stable' | 'book_changed' | 'course_changed' | 'new';

export const TRACKS: { value: Track; label: string; short: string }[] = [
  { value: 'regular', label: '普通考生', short: '普通' },
  { value: 'special', label: '专项计划', short: '专项' },
  { value: 'veteran', label: '退役士兵', short: '退役' },
  { value: 'skill', label: '技能免试', short: '技能' },
  { value: 'all', label: '全部计划', short: '全部' },
];

export type PlanHistoryPoint = {
  year: number;
  total: number | null;
  regular: number | null;
  applicants?: number | null;
  admitted?: number | null;
  minScore?: number | null;
};

export type PlanRow = {
  year: number;
  school: string;
  schoolId: string;
  schoolBadge?: string | null;
  schoolPlanRate?: number | null;
  type?: string | null;
  schoolCategory?: SchoolCategory | null;
  schoolDormFeeRange?: [number, number] | null;
  location?: string | null;
  major: string;
  majorId: string;
  code?: string | null;
  majorCategory?: string | null;
  planTotalNum?: number | null;
  planRegularNum?: number | null;
  planSpecialNum?: number | null;
  planVeteranNum?: number | null;
  planSkillNum?: number | null;
  applicantsNum?: number | null;
  applicantsSource?: 'official' | 'third_party' | null;
  admittedNum?: number | null;
  specialAdmittedNum?: number | null;
  minScoreNum?: number | null;
  minEnglishNum?: number | null;
  minMajorCourseNum?: number | null;
  specialMinScoreNum?: number | null;
  veteranMinScoreNum?: number | null;
  suppMinScoreNum?: number | null;
  planRatePct?: number | null;
  applyRatio?: number | null;
  tuition?: string | null;
  tuitionNum?: number | null;
  scope?: string | null;
  sourceType?: string | null;
  sourceUrl?: string | null;
  note?: string | null;
  examPublicCourse?: string | null;
  examCourse1?: string | null;
  examCourse2?: string | null;
  examBooks?: string | null;
  examTotalScoreNum?: number | null;
  examQuestionLimit?: string | null;
  examLine?: string | null;
  examStability?: ExamStability | null;
  examStabilityNote?: string | null;
  scoreNote?: string | null;
  scoreSourceUrl?: string | null;
  history?: PlanHistoryPoint[];
};

/** 仅保留三种确定性官方口径：专业明确命中 / 所属大类覆盖 / 不限专业（绝不混入模糊猜测或未公布条目）。 */
export type MatchKey = 'yes' | 'category' | 'unrestricted';

export type QueryItem = {
  id: string;
  row: PlanRow;
  plan: number | null;
  prevPlan: number | null;
  yoyPct: number | null;
  courses: string[];
  courseCount: number;
  primaryCourse: string | null;
  englishWeightPct: number | null;
  hasMath: boolean;
  match: MatchLevel | null;
  matchReason: string | null;
  unmatchedKind: 'vague' | 'unavailable' | 'other' | null;
};

export type SchoolTypeFilter = 'all' | '公办' | '民办' | '独立学院';

export type QueryFilters = {
  juniorMajor: string;
  track: Track;
  matchLevels: MatchKey[];
  schoolType: SchoolTypeFilter;
  category: string;
  city: string;
  maxTuition: number | null;
  courseCount: 'all' | '1' | '2';
  englishWeight: 'all' | 'high' | 'mid' | 'low';
  onlyStable: boolean;
  excludeMath: boolean;
  courseQuery: string;
  keyword: string;
  onlyPositive: boolean;
};

/** 归一化单行记录的精确三分类（公办 / 民办 / 独立学院）。 */
export function schoolCategoryOf(row: Pick<PlanRow, 'type' | 'schoolCategory'>): SchoolCategory {
  if (row.schoolCategory === '公办' || row.schoolCategory === '民办' || row.schoolCategory === '独立学院') {
    return row.schoolCategory;
  }
  return row.type === '公办' ? '公办' : '民办';
}

export const INITIAL_FILTERS: QueryFilters = {
  juniorMajor: '',
  track: 'regular',
  matchLevels: ['yes', 'category', 'unrestricted'],
  schoolType: 'all',
  category: '',
  city: '',
  maxTuition: null,
  courseCount: 'all',
  englishWeight: 'all',
  onlyStable: false,
  excludeMath: false,
  courseQuery: '',
  keyword: '',
  onlyPositive: true,
};

export function planOf(row: PlanRow, track: Track): number | null {
  const n =
    track === 'regular' ? row.planRegularNum
      : track === 'special' ? row.planSpecialNum
        : track === 'veteran' ? row.planVeteranNum
          : track === 'skill' ? row.planSkillNum
            : row.planTotalNum;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/** 清洗专业课名：去掉书名号、括号备注、末尾分值与时长。 */
export function cleanCourse(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = String(raw)
    .replace(/[《》〈〉「」『』""'']/g, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/^(专业课[12一二]?|科目[12一二]?|考试科目)\s*[:：]?\s*/i, '')
    .replace(/\d+(?:\.\d+)?\s*分(?:\s*[/／]\s*\d+\s*分钟)?/g, '')
    .replace(/\d+\s*分钟/g, '')
    .replace(/[/／\s\u3000]+$/g, '')
    .replace(/[\s\u3000]+/g, '')
    .trim();
  if (!s || /^(未公布|无|-|—|暂无|不考|免试)$/.test(s)) return null;
  return s;
}

const MATH_RE = /(高等数学|高数|微积分|线性代数|概率论|经济数学|工程数学|大学数学)/;

/** 从报考范围原文抽取常见专科专业词表。 */
export function extractJuniorMajors(rows: PlanRow[]): { name: string; count: number }[] {
  const map = new Map<string, { name: string; count: number }>();
  for (const row of rows) {
    const parsed = parseScope(row.scope);
    if (parsed.kind !== 'listed') continue;
    const seen = new Set<string>();
    for (const raw of parsed.items) {
      const norm = normalizeName(raw);
      if (norm.length < 2 || norm.length > 18 || seen.has(norm)) continue;
      if (/(大类|相近|相关|相同|不限|专业类|门类|及以上|毕业生|专科|本科|学院|学校)/.test(raw)) continue;
      seen.add(norm);
      const hit = map.get(norm);
      if (hit) {
        hit.count += 1;
        if (raw.length < hit.name.length) hit.name = raw;
      } else {
        map.set(norm, { name: raw, count: 1 });
      }
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

/** 合并同校同专业同年的拆行。 */
function mergeRows(rows: PlanRow[]): PlanRow[] {
  const map = new Map<string, PlanRow>();
  const sum = (a?: number | null, b?: number | null) => {
    const ha = typeof a === 'number' && Number.isFinite(a);
    const hb = typeof b === 'number' && Number.isFinite(b);
    return !ha && !hb ? null : (ha ? a : 0) + (hb ? b : 0);
  };
  for (const r of rows) {
    if (!r.schoolId || !r.majorId) continue;
    const key = `${r.year}|${r.schoolId}|${r.majorId}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...r });
      continue;
    }
    prev.planTotalNum = sum(prev.planTotalNum, r.planTotalNum);
    prev.planRegularNum = sum(prev.planRegularNum, r.planRegularNum);
    prev.planSpecialNum = sum(prev.planSpecialNum, r.planSpecialNum);
    prev.planVeteranNum = sum(prev.planVeteranNum, r.planVeteranNum);
    prev.planSkillNum = sum(prev.planSkillNum, r.planSkillNum);
    if (!prev.scope && r.scope) prev.scope = r.scope;
    if (!prev.examCourse1 && r.examCourse1) prev.examCourse1 = r.examCourse1;
    if (!prev.examCourse2 && r.examCourse2) prev.examCourse2 = r.examCourse2;
    if (prev.tuitionNum == null && r.tuitionNum != null) {
      prev.tuitionNum = r.tuitionNum;
      prev.tuition = r.tuition;
    }
  }
  return [...map.values()];
}

export function computeEnglishWeight(row: Pick<PlanRow, 'examTotalScoreNum' | 'examPublicCourse'>): number | null {
  const total = row.examTotalScoreNum;
  if (typeof total !== 'number' || !Number.isFinite(total) || total < 150) return null;
  // 2020 年起湖北统考英语固定 100 分，总分 = 100 + 专业课总分
  return Math.round((100 / total) * 100);
}

export function buildItems(
  rows: PlanRow[],
  year: number,
  track: Track,
  juniorMajor: string,
  vocationalIndex?: VocationalIndex | null,
): QueryItem[] {
  const merged = mergeRows(rows);
  const prevMap = new Map<string, PlanRow>();
  for (const r of merged) {
    if (r.year === year - 1) prevMap.set(`${r.schoolId}::${r.majorId}`, r);
  }
  const term = juniorMajor.trim();
  const resolved: ResolvedJuniorMajor | null =
    term.length >= 2 ? resolveJuniorMajor(term, vocationalIndex ?? null) : null;

  const out: QueryItem[] = [];

  for (const row of merged) {
    if (row.year !== year) continue;
    const id = `${row.schoolId}::${row.majorId}`;
    const plan = planOf(row, track);
    const prevRow = prevMap.get(id);
    const prevPlan = prevRow ? planOf(prevRow, track) : null;
    const yoyPct = plan !== null && prevPlan !== null && prevPlan > 0
      ? Math.round(((plan - prevPlan) / prevPlan) * 1000) / 10
      : null;

    const courses = [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c));
    const hasMath = MATH_RE.test([row.examPublicCourse, row.examCourse1, row.examCourse2].filter(Boolean).join(' '));
    const parsed = resolved ? parseScope(row.scope) : null;
    const detail = resolved && parsed ? matchScopeDetail(parsed, resolved) : null;
    const unmatchedKind = detail?.level === 'no' && parsed ? classifyUnmatchedScope(parsed) : null;

    out.push({
      id,
      row,
      plan,
      prevPlan,
      yoyPct,
      courses,
      courseCount: courses.length,
      primaryCourse: courses[0] ?? null,
      englishWeightPct: computeEnglishWeight(row),
      hasMath,
      match: detail ? detail.level : null,
      matchReason: detail ? detail.reason : null,
      unmatchedKind,
    });
  }
  return out;
}

function testFilter(item: QueryItem, f: QueryFilters, skip?: keyof QueryFilters): boolean {
  if (skip !== 'matchLevels' && item.match !== null) {
    if (item.match === 'no') return false;
    if (f.matchLevels.length && !f.matchLevels.includes(item.match)) return false;
  }
  if (skip !== 'schoolType' && f.schoolType !== 'all' && schoolCategoryOf(item.row) !== f.schoolType) return false;
  if (skip !== 'category' && f.category && item.row.majorCategory !== f.category) return false;
  if (skip !== 'city' && f.city && item.row.location !== f.city) return false;
  if (skip !== 'maxTuition' && f.maxTuition !== null) {
    // 公办本科未单列金额的条目按湖北省属本科标准收费（一般 4,000–5,850 元/年），选 ≥6,000 上限时不应误杀公办校
    const isStandardPublic = item.row.tuitionNum == null && item.row.type === '公办' && f.maxTuition >= 6000;
    if (!isStandardPublic && (item.row.tuitionNum == null || item.row.tuitionNum > f.maxTuition)) return false;
  }
  if (skip !== 'courseCount' && f.courseCount !== 'all') {
    if (f.courseCount === '1' && item.courseCount !== 1) return false;
    if (f.courseCount === '2' && item.courseCount < 2) return false;
  }
  if (skip !== 'englishWeight' && f.englishWeight !== 'all') {
    if (item.englishWeightPct == null) return false;
    if (f.englishWeight === 'high' && item.englishWeightPct < 45) return false;
    if (f.englishWeight === 'mid' && (item.englishWeightPct <= 35 || item.englishWeightPct >= 45)) return false;
    if (f.englishWeight === 'low' && item.englishWeightPct > 35) return false;
  }
  if (skip !== 'onlyStable' && f.onlyStable && item.row.examStability !== 'stable') return false;
  if (skip !== 'excludeMath' && f.excludeMath && item.hasMath) return false;
  if (skip !== 'onlyPositive' && f.onlyPositive && (item.plan === null || item.plan <= 0)) return false;
  if (skip !== 'courseQuery' && f.courseQuery.trim()) {
    if (
      !fuzzyMatchFields(
        [item.row.examPublicCourse, item.row.examCourse1, item.row.examCourse2, item.row.examBooks],
        f.courseQuery,
      )
    ) {
      return false;
    }
  }
  if (skip !== 'keyword' && f.keyword.trim()) {
    if (
      !fuzzyMatchFields(
        [
          item.row.school,
          item.row.major,
          item.row.code,
          item.row.location,
          schoolCategoryOf(item.row),
          item.row.majorCategory,
          item.row.examCourse1,
          item.row.examCourse2,
        ],
        f.keyword,
      )
    ) {
      return false;
    }
  }
  return true;
}

export type QueryDiagnostics = {
  publicRows: number;
  privateRows: number;
  purePrivateRows: number;
  independentRows: number;
  publicSchools: number;
  privateSchools: number;
  purePrivateSchools: number;
  independentSchools: number;
  publicSeats: number;
  privateSeats: number;
  purePrivateSeats: number;
  independentSeats: number;
  publicSeatSharePct: number | null;
  weightedRatePct: number | null;
  weightedRateSampleRows: number;
  publicWeightedRatePct: number | null;
  privateWeightedRatePct: number | null;
  topCourses: { course: string; schools: number; rows: number; seats: number }[];
  expandRows: number;
  shrinkRows: number;
  stableRows: number;
  changedRows: number;
};

export function runQuery(items: QueryItem[], filters: QueryFilters) {
  const list = items.filter((item) => testFilter(item, filters));

  const matchCounts: Record<MatchKey, number> = { yes: 0, category: 0, unrestricted: 0 };
  const unmatchedVague: QueryItem[] = [];
  const unmatchedUnavailable: QueryItem[] = [];

  for (const item of items) {
    if (!testFilter(item, filters, 'matchLevels')) continue;
    if (item.match && item.match !== 'no') {
      matchCounts[item.match] += 1;
    } else if (item.match === 'no') {
      if (item.unmatchedKind === 'vague') unmatchedVague.push(item);
      else if (item.unmatchedKind === 'unavailable') unmatchedUnavailable.push(item);
    }
  }

  const typePool = items.filter((item) => testFilter(item, filters, 'schoolType'));
  const typeCounts = {
    all: typePool.length,
    公办: typePool.filter((i) => schoolCategoryOf(i.row) === '公办').length,
    民办: typePool.filter((i) => schoolCategoryOf(i.row) === '民办').length,
    独立学院: typePool.filter((i) => schoolCategoryOf(i.row) === '独立学院').length,
  };

  const cityMap = new Map<string, number>();
  for (const item of items) {
    if (!testFilter(item, filters, 'city')) continue;
    const c = item.row.location ?? '未公布';
    cityMap.set(c, (cityMap.get(c) ?? 0) + 1);
  }
  const cities = [...cityMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));

  const catMap = new Map<string, number>();
  for (const item of items) {
    if (!testFilter(item, filters, 'category')) continue;
    if (!item.row.majorCategory) continue;
    catMap.set(item.row.majorCategory, (catMap.get(item.row.majorCategory) ?? 0) + 1);
  }
  const categories = [...catMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));

  const seats = list.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  const schools = new Set(list.map((i) => i.row.schoolId)).size;

  // 结构化格局诊断指标（保留非公办汇总并细化民办与独立学院三层结构）
  const pubList = list.filter((i) => schoolCategoryOf(i.row) === '公办');
  const purePriList = list.filter((i) => schoolCategoryOf(i.row) === '民办');
  const indList = list.filter((i) => schoolCategoryOf(i.row) === '独立学院');
  const priList = list.filter((i) => schoolCategoryOf(i.row) !== '公办');
  const publicSeats = pubList.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  const purePrivateSeats = purePriList.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  const independentSeats = indList.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  const privateSeats = purePrivateSeats + independentSeats;

  const calcWeightedRate = (pool: QueryItem[]) => {
    let pSum = 0;
    let aSum = 0;
    let count = 0;
    for (const i of pool) {
      const baseP = i.row.planRegularNum ?? i.row.planTotalNum;
      const app = i.row.applicantsNum;
      if (baseP != null && baseP > 0 && app != null && app > 0) {
        pSum += baseP;
        aSum += app;
        count += 1;
      }
    }
    return { pct: aSum > 0 ? Math.round((pSum / aSum) * 1000) / 10 : null, count };
  };

  const allRate = calcWeightedRate(list);
  const pubRate = calcWeightedRate(pubList);
  const priRate = calcWeightedRate(priList);

  const courseMap = new Map<string, { schools: Set<string>; rows: number; seats: number }>();
  for (const item of list) {
    const uniqueCourses = [...new Set(item.courses)];
    for (const c of uniqueCourses) {
      const hit = courseMap.get(c) ?? { schools: new Set<string>(), rows: 0, seats: 0 };
      hit.schools.add(item.row.schoolId);
      hit.rows += 1;
      hit.seats += item.plan && item.plan > 0 ? item.plan : 0;
      courseMap.set(c, hit);
    }
  }
  const topCourses = [...courseMap.entries()]
    .map(([course, v]) => ({ course, schools: v.schools.size, rows: v.rows, seats: v.seats }))
    .sort((a, b) => b.schools - a.schools || b.seats - a.seats || a.course.localeCompare(b.course, 'zh-CN'))
    .slice(0, 5);

  const diagnostics: QueryDiagnostics = {
    publicRows: pubList.length,
    privateRows: priList.length,
    purePrivateRows: purePriList.length,
    independentRows: indList.length,
    publicSchools: new Set(pubList.map((i) => i.row.schoolId)).size,
    privateSchools: new Set(priList.map((i) => i.row.schoolId)).size,
    purePrivateSchools: new Set(purePriList.map((i) => i.row.schoolId)).size,
    independentSchools: new Set(indList.map((i) => i.row.schoolId)).size,
    publicSeats,
    privateSeats,
    purePrivateSeats,
    independentSeats,
    publicSeatSharePct: seats > 0 ? Math.round((publicSeats / seats) * 1000) / 10 : null,
    weightedRatePct: allRate.pct,
    weightedRateSampleRows: allRate.count,
    publicWeightedRatePct: pubRate.pct,
    privateWeightedRatePct: priRate.pct,
    topCourses,
    expandRows: list.filter((i) => i.yoyPct != null && i.yoyPct > 0).length,
    shrinkRows: list.filter((i) => i.yoyPct != null && i.yoyPct < 0).length,
    stableRows: list.filter((i) => i.row.examStability === 'stable').length,
    changedRows: list.filter((i) => i.row.examStability === 'course_changed' || i.row.examStability === 'book_changed').length,
  };

  return {
    list,
    seats,
    schools,
    matchCounts,
    typeCounts,
    cities,
    categories,
    unmatchedVague,
    unmatchedUnavailable,
    diagnostics,
  };
}
