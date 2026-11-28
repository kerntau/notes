// 2027 湖北专升本查询引擎：结合教育部高职专科标准目录的确定性匹配、四类计划切换、科目清洗与多维分面统计。

import { matchScopeDetail, normalizeName, parseScope, type MatchLevel } from './scope';
import { resolveJuniorMajor, type ResolvedJuniorMajor, type VocationalIndex } from './vocational';

export type Track = 'regular' | 'special' | 'veteran' | 'skill' | 'all';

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
  primaryCourse: string | null;
  hasMath: boolean;
  match: MatchLevel | null;
  matchReason: string | null;
};

export type QueryFilters = {
  juniorMajor: string;
  track: Track;
  matchLevels: MatchKey[];
  schoolType: 'all' | '公办' | '民办';
  category: string;
  city: string;
  maxTuition: number | null;
  excludeMath: boolean;
  courseQuery: string;
  keyword: string;
  onlyPositive: boolean;
};

export const INITIAL_FILTERS: QueryFilters = {
  juniorMajor: '',
  track: 'regular',
  matchLevels: ['yes', 'category', 'unrestricted'],
  schoolType: 'all',
  category: '',
  city: '',
  maxTuition: null,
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
    const detail = resolved ? matchScopeDetail(parseScope(row.scope), resolved) : null;

    out.push({
      id,
      row,
      plan,
      prevPlan,
      yoyPct,
      courses,
      primaryCourse: courses[0] ?? null,
      hasMath,
      match: detail ? detail.level : null,
      matchReason: detail ? detail.reason : null,
    });
  }
  return out;
}

function testFilter(item: QueryItem, f: QueryFilters, skip?: keyof QueryFilters): boolean {
  if (skip !== 'matchLevels' && item.match !== null) {
    if (item.match === 'no') return false;
    if (f.matchLevels.length && !f.matchLevels.includes(item.match)) return false;
  }
  if (skip !== 'schoolType' && f.schoolType !== 'all' && item.row.type !== f.schoolType) return false;
  if (skip !== 'category' && f.category && item.row.majorCategory !== f.category) return false;
  if (skip !== 'city' && f.city && item.row.location !== f.city) return false;
  if (skip !== 'maxTuition' && f.maxTuition !== null) {
    if (item.row.tuitionNum == null || item.row.tuitionNum > f.maxTuition) return false;
  }
  if (skip !== 'excludeMath' && f.excludeMath && item.hasMath) return false;
  if (skip !== 'onlyPositive' && f.onlyPositive && (item.plan === null || item.plan <= 0)) return false;
  if (skip !== 'courseQuery' && f.courseQuery.trim()) {
    const q = f.courseQuery.trim().toLowerCase();
    const txt = [item.row.examPublicCourse, item.row.examCourse1, item.row.examCourse2].filter(Boolean).join(' ').toLowerCase();
    if (!txt.includes(q)) return false;
  }
  if (skip !== 'keyword' && f.keyword.trim()) {
    const q = f.keyword.trim().toLowerCase();
    if (!item.row.school.toLowerCase().includes(q) && !item.row.major.toLowerCase().includes(q)) return false;
  }
  return true;
}

export function runQuery(items: QueryItem[], filters: QueryFilters) {
  const list = items.filter((item) => testFilter(item, filters));

  const matchCounts: Record<MatchKey, number> = { yes: 0, category: 0, unrestricted: 0 };
  for (const item of items) {
    if (item.match && item.match !== 'no' && testFilter(item, filters, 'matchLevels')) {
      matchCounts[item.match] += 1;
    }
  }

  const typePool = items.filter((item) => testFilter(item, filters, 'schoolType'));
  const typeCounts = {
    all: typePool.length,
    公办: typePool.filter((i) => i.row.type === '公办').length,
    民办: typePool.filter((i) => i.row.type === '民办').length,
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

  return { list, seats, schools, matchCounts, typeCounts, cities, categories };
}
