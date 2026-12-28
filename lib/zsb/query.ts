import { getRateVisual, RATE_BANDS, type RateLevel } from './metrics';
import { classifyUnmatchedScope, matchScopeDetail, normalizeName, parseScope, type MatchLevel } from './scope';
import { cleanCourse, isComputingMajor } from './major-topics.mjs';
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

/** 将地址参数限制在已有招生类别内。 */
export function parseTrack(value: string, fallback: Track = 'regular'): Track {
  return TRACKS.find((t) => t.value === value)?.value ?? fallback;
}

/** 只接受已发布数据对应的四位年份。 */
export function parsePlanYear(value: string | number, fallback = 2026): number {
  const year = Number(value);
  return /^\d{4}$/.test(String(value)) && year >= 2016 && year <= 2026 ? year : fallback;
}

export type PlanHistoryPoint = {
  year: number;
  total: number | null;
  regular: number | null;
  special?: number | null;
  veteran?: number | null;
  skill?: number | null;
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
  finalReviewNum?: number | null;
  applicantsSource?: 'official' | 'third_party' | null;
  admittedNum?: number | null;
  regularAdmittedNum?: number | null;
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

/** 简章正向列名、专业类覆盖、明确排除其他大类和严格不限分开标记。 */
export type MatchKey = 'yes' | 'category' | 'exception' | 'unrestricted';
export type ScopeTab = 'matched' | 'unrestricted' | 'all';

/** 三个入口对同一专科使用同一范围。直接查询优先专业对口，未指定专科时浏览全部招生。 */
export function resolveScope(value: string, major: string, preferred?: ScopeTab): ScopeTab {
  if (value === 'unrestricted' || value === 'all') return value;
  if (!major) return 'all';
  return value === 'matched' ? 'matched' : preferred ?? 'matched';
}

/** 报考范围标签和统计使用相同的匹配等级，始终排除待核实项。 */
export const SCOPE_LEVELS: Record<ScopeTab, MatchKey[]> = {
  matched: ['yes', 'category'], unrestricted: ['unrestricted'], all: ['yes', 'category', 'exception', 'unrestricted'],
};

export const SCOPE_LABELS: Record<ScopeTab, string> = {
  matched: '专业对口', unrestricted: '不限专业', all: '全部可报',
};

export const PLAN_YEARS = Array.from({ length: 11 }, (_, i) => ({ value: String(2026 - i), label: `${2026 - i} 年` }));

/** 查可报和择校分析之间需要完整保留的附加筛选。 */
export const PLAN_CONDITIONS = {
  subject: '',
  school: '',
  city: '',
  category: '',
  course: '',
  courseCount: '',
  englishWeight: '',
  onlyStable: '',
  excludeMath: '',
  requireMath: '',
  tier: '',
  rateBand: '',
  exactCourse: '',
  keyword: '',
  maxTuition: '',
  priced: '',
};

/** 专项自 2020 年、技能大赛免试自 2024 年起单列。早期表中的预留零值不代表当年开设。 */
export function offersTrack(track: Track, year: number): boolean {
  return (track !== 'special' || year >= 2020) && (track !== 'skill' || year >= 2024);
}

/** 分专业考试科目自 2022 年开始收录，仅适用于文化课考试。 */
export function supportsCourses(track: Track, year: number) {
  return year >= 2022 && track !== 'veteran' && track !== 'skill';
}

/** 依据对应年份的考试办法说明特殊类别，不借用普通考生的科目或分值。 */
export function trackExamNote(track: Track, year: number) {
  if (!offersTrack(track, year)) {
    return track === 'skill' ? '技能大赛免试自 2024 年起单列。' : '专项计划自 2020 年起单列。';
  }
  if (track === 'skill') {
    return '技能大赛免试考生须通过资格审核，获奖范围和报考条件以当年通知及高校简章为准。';
  }
  if (track === 'veteran') {
    return year >= 2022
      ? '退役大学生士兵免文化课考试，参加高校组织的综合考查。荣立三等功及以上者可免于综合考查。'
      : '退役大学生士兵的考试与录取办法请查阅当年通知和学校招生简章。';
  }
  if (year < 2022) return '该年未收录分专业考试科目，请查阅当年通知和学校招生简章。';
  return track === 'all' ? '专业课及英语分值适用于普通和专项考生。' : '';
}

/** 切换年份、类别或转发查询时，过滤不适用于新条件的科目和比值。 */
export function inactivePlanConditions(track: Track, year: number, tier?: string): Partial<typeof PLAN_CONDITIONS> {
  const patch: Partial<typeof PLAN_CONDITIONS> = {};
  if (!supportsCourses(track, year)) {
    Object.assign(patch, {
      course: '', courseCount: '', englishWeight: '', onlyStable: '', excludeMath: '', requireMath: '', exactCourse: '',
    });
  }
  if (year <= 2022) patch.onlyStable = '';
  if ((track !== 'regular' && track !== 'all') || year < 2021) {
    patch.rateBand = '';
    if (tier === 'relaxed') patch.tier = '';
  }
  return patch;
}

/** 可分享的招生条件，翻页与图表分区只在各自页面内保存。 */
export const PLAN_QUERY = {
  tab: '', focus: '', major: '', year: '', allMajors: '', track: '', type: '', ...PLAN_CONDITIONS, includeEmpty: '',
};

/** 在主导航切换查可报和择校分析时，只传递两页共有的查询条件。 */
export function sharedPlanSearch(query: string, current: { juniorMajor: string; track: Track; year: number; scope: ScopeTab }) {
  const source = new URLSearchParams(query);
  const shared = new URLSearchParams();
  for (const key of Object.keys(PLAN_QUERY)) {
    const value = source.get(key);
    if (value) shared.set(key, value);
  }
  const major = parseJuniorMajor(Object.fromEntries(shared), current.juniorMajor);
  if (major) shared.set('major', major);
  else shared.set('allMajors', '1');
  shared.set('track', parseTrack(shared.get('track') || current.track));
  shared.set('year', String(parsePlanYear(shared.get('year') || current.year)));
  shared.set('tab', resolveScope(shared.get('tab') || '', major, source.has('major') ? undefined : current.scope));
  const invalid = inactivePlanConditions(parseTrack(shared.get('track')!), Number(shared.get('year')), shared.get('tier') ?? '');
  for (const key of Object.keys(invalid)) shared.delete(key);
  if (major) shared.delete('allMajors');
  shared.sort();
  return shared.toString();
}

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
  match: MatchLevel | 'exception' | null;
  matchReason: string | null;
  unmatchedKind: 'vague' | 'unavailable' | 'other' | null;
};

export type SchoolTypeFilter = 'all' | '公办' | '民办';

/** 校验办学性质，不把非法参数当作筛选条件。 */
export function parseSchoolType(value: string): SchoolTypeFilter {
  if (value === '独立学院') return '民办';
  return value === '公办' || value === '民办' ? value : 'all';
}

/** 可确定命中的专业范围，不含未选择专业及待核实条目。 */
export function isConfirmedMatch(match: QueryItem['match']): match is MatchKey {
  return match === 'yes' || match === 'category' || match === 'exception' || match === 'unrestricted';
}

/** 所选类别须有实际计划，且满足专业范围才计为可报。 */
export function isEligibleItem(item: QueryItem): item is QueryItem & { plan: number; match: MatchKey } {
  return item.plan != null && item.plan > 0 && isConfirmedMatch(item.match);
}

/** 专业目录、院校目录和两类档案只计入有该类考生名额的匹配项。 */
export function isInScope(item: QueryItem, scope: ScopeTab): item is QueryItem & { plan: number; match: MatchKey } {
  return isEligibleItem(item) && SCOPE_LEVELS[scope].includes(item.match);
}

export type QueryFilters = {
  juniorMajor: string;
  track: Track;
  matchLevels: MatchKey[];
  schoolType: SchoolTypeFilter;
  category: string;
  city: string;
  maxTuition: number | null;
  computingOnly: boolean;
  publishedTuitionOnly: boolean;
  courseCount: 'all' | '1' | '2';
  englishWeight: 'all' | 'high' | 'mid' | 'low';
  onlyStable: boolean;
  excludeMath: boolean;
  requireMath: boolean;
  tier: 'all' | 'valuePrivate' | 'relaxed';
  rateBand: RateLevel | 'all';
  exactCourse: boolean;
  courseQuery: string;
  keyword: string;
  onlyPositive: boolean;
};

/** 招生筛选和统计按公办、民办归类，档案仍保留独立学院等原始资料。 */
export function schoolCategoryOf(row: { type?: string | null; schoolCategory?: string | null }): '公办' | '民办' {
  return (row.schoolCategory || row.type) === '公办' ? '公办' : '民办';
}

export const INITIAL_FILTERS: QueryFilters = {
  juniorMajor: '',
  track: 'regular',
  matchLevels: SCOPE_LEVELS.all,
  schoolType: 'all',
  category: '',
  city: '',
  maxTuition: null,
  computingOnly: false,
  publishedTuitionOnly: false,
  courseCount: 'all',
  englishWeight: 'all',
  onlyStable: false,
  excludeMath: false,
  requireMath: false,
  tier: 'all',
  rateBand: 'all',
  exactCourse: false,
  courseQuery: '',
  keyword: '',
  onlyPositive: true,
};

/** 地址中明确选择全省时，不沿用本地保存的专科专业。 */
export function parseJuniorMajor(params: Record<string, string>, stored: string): string {
  const major = (params.major || (params.allMajors === '1' ? '' : stored)).trim();
  return major.length >= 2 ? major : '';
}

/** 只接受有效的筛选枚举与数值，地址切换后缺省条件全部还原。 */
export function parseQueryFilters(
  params: Record<string, string>,
  prefs: Pick<QueryFilters, 'juniorMajor' | 'track'>,
): QueryFilters {
  const track = parseTrack(params.track || prefs.track);
  const effective = { ...params, ...inactivePlanConditions(track, parsePlanYear(params.year), params.tier) };
  const { courseCount, englishWeight, tier, maxTuition = '' } = effective;
  const courseQuery = effective.course ?? '';
  const ordinary = track === 'regular' || track === 'all';
  return {
    ...INITIAL_FILTERS,
    juniorMajor: parseJuniorMajor(params, prefs.juniorMajor),
    track,
    schoolType: parseSchoolType(params.type),
    city: params.city?.trim() ?? '',
    category: params.category?.trim() ?? '',
    courseCount: courseCount === '1' || courseCount === '2' ? courseCount : 'all',
    englishWeight: englishWeight === 'high' || englishWeight === 'mid' || englishWeight === 'low'
      ? englishWeight : 'all',
    tier: tier === 'valuePrivate' || (ordinary && tier === 'relaxed') ? tier : 'all',
    rateBand: ordinary ? RATE_BANDS.find((band) => band.level === effective.rateBand)?.level ?? 'all' : 'all',
    maxTuition: /^[1-9]\d*$/.test(maxTuition) && Number.isSafeInteger(Number(maxTuition)) ? Number(maxTuition) : null,
    computingOnly: params.subject === 'cs',
    publishedTuitionOnly: params.priced === '1',
    courseQuery,
    exactCourse: effective.exactCourse === '1' && !!courseQuery.trim(),
    keyword: params.keyword ?? '',
    onlyStable: effective.onlyStable === '1',
    onlyPositive: params.includeEmpty !== '1' || !offersTrack(track, parsePlanYear(params.year)),
    excludeMath: effective.excludeMath === '1',
    requireMath: effective.requireMath === '1' && effective.excludeMath !== '1',
  };
}

/** 返回指定类别计划，未公布的分项不使用总计划替代。 */
export function planOf(row: PlanRow, track: Track): number | null {
  if (!offersTrack(track, row.year)) return null;
  const n =
    track === 'regular' ? row.planRegularNum
      : track === 'special' ? row.planSpecialNum
        : track === 'veteran' ? row.planVeteranNum
          : track === 'skill' ? row.planSkillNum
            : track === 'all' ? row.planTotalNum : null;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/** 历年序列与当年清单采用相同的类别启用年份，保留真实公布的零名额。 */
export function historyPlanOf(point: PlanHistoryPoint, track: Track) {
  return offersTrack(track, point.year) ? point[track === 'all' ? 'total' : track] ?? null : null;
}

export { cleanCourse };

/** 数学类科目在专业课聚合、筛选和考试结构中使用同一识别规则。 */
export function isMathCourse(course: string): boolean {
  return /(高等数学|高数|微积分|数学分析|高等代数|线性代数|概率论|经济数学|工程数学|大学数学)/.test(course);
}

/** 有分值或序号但缺少科目名称时，只能确定考试门数，不能据此判定无数学。 */
function unnamedCourse(value: string | null | undefined) {
  return value && /^专业课[12]?(?:\s*\d+分.*)?$/.test(value.trim()) ? 1 : 0;
}

/** 仅在已列出的专业课均有名称时才支持排除数学。 */
export function confirmedNoMath(item: QueryItem) {
  return !item.hasMath && item.courseCount > 0 && item.courses.length === item.courseCount;
}

// 构建出的原始行只读。同一行在检索词表、匹配和不同类别间复用解析结果。
const scopes = new WeakMap<PlanRow, ReturnType<typeof parseScope>>();
function rowScope(row: PlanRow) {
  const cached = scopes.get(row);
  if (cached) return cached;
  const parsed = parseScope(row.scope, row.major);
  scopes.set(row, parsed);
  return parsed;
}

/** 从报考范围原文抽取常见专科专业词表。 */
export function extractJuniorMajors(rows: PlanRow[]): { name: string; count: number }[] {
  const map = new Map<string, { name: string; count: number }>();
  for (const row of rows) {
    const parsed = rowScope(row);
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
    const existing = map.get(key);
    if (!existing) {
      map.set(key, r);
      continue;
    }
    const prev = { ...existing };
    map.set(key, prev);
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

/** 按统考英语满分 100 分计算占总分的整数百分比。 */
export function computeEnglishWeight(row: Pick<PlanRow, 'examTotalScoreNum' | 'examPublicCourse'>): number | null {
  const total = row.examTotalScoreNum;
  if (typeof total !== 'number' || !Number.isFinite(total) || total < 150) return null;
  // 2020 年起湖北统考英语固定 100 分，总分 = 100 + 专业课总分
  return Math.round((100 / total) * 100);
}

/** 按院校专业汇总当年计划，与同类别上年计划对比并判定报考范围。 */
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
  const withCourses = supportsCourses(track, year);

  for (const row of merged) {
    if (row.year !== year) continue;
    const id = `${row.schoolId}::${row.majorId}`;
    const plan = planOf(row, track);
    const prevRow = prevMap.get(id);
    const previous = !prevRow && row.history?.find((point) => point.year === year - 1);
    const prevPlan = prevRow ? planOf(prevRow, track) : previous ? historyPlanOf(previous, track) : null;
    const yoyPct = plan !== null && prevPlan !== null && prevPlan > 0
      ? Math.round(((plan - prevPlan) / prevPlan) * 1000) / 10
      : null;

    const courses = withCourses ? [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)) : [];
    const hasMath = withCourses && isMathCourse([row.examPublicCourse, row.examCourse1, row.examCourse2].filter(Boolean).join(' '));
    const parsed = resolved ? rowScope(row) : null;
    const detail = resolved && parsed ? matchScopeDetail(parsed, resolved) : null;
    const unmatchedKind = detail?.level === 'no' && parsed && resolved ? classifyUnmatchedScope(parsed, resolved) : null;

    out.push({
      id,
      row,
      plan,
      prevPlan,
      yoyPct,
      courses,
      courseCount: withCourses ? courses.length + unnamedCourse(row.examCourse1) + unnamedCourse(row.examCourse2) : 0,
      primaryCourse: courses[0] ?? null,
      englishWeightPct: withCourses ? computeEnglishWeight(row) : null,
      hasMath,
      match: parsed?.excludedCategories && detail?.level === 'category' ? 'exception' : detail?.level ?? null,
      matchReason: detail ? detail.reason : null,
      unmatchedKind,
    });
  }
  return out;
}

/** 根据展示的英语占比分类，分析统计与可报筛选共用相同边界。 */
export function englishWeightTier(weight: number | null): QueryFilters['englishWeight'] | null {
  if (weight == null) return null;
  return weight >= 45 ? 'high' : weight <= 35 ? 'low' : 'mid';
}

/** 分析分组与查可报直达链接使用完全相同的学费、竞争度筛选条件。 */
export function inTuitionTier(item: QueryItem, tier: QueryFilters['tier']): boolean {
  if (tier === 'valuePrivate') {
    const tuition = item.row.tuitionNum;
    return schoolCategoryOf(item.row) !== '公办' && tuition != null && tuition > 0 && tuition <= 20000;
  }
  if (tier === 'relaxed') return item.row.planRatePct != null && item.row.planRatePct >= 65;
  return true;
}

type Facet = 'matchLevels' | 'schoolType' | 'city' | 'category';

// 只差一个分面的条目仍可计入该分面的备选项。两项以上不满足时，任何单项切换都无法命中。
function missedFacet(item: QueryItem, f: QueryFilters): Facet | 'multiple' | null {
  let missed: Facet | null = null;
  if (item.match !== null && (!isConfirmedMatch(item.match) || (f.matchLevels.length && !f.matchLevels.includes(item.match)))) {
    missed = 'matchLevels';
  }
  if (f.schoolType !== 'all' && schoolCategoryOf(item.row) !== f.schoolType) {
    if (missed) return 'multiple';
    missed = 'schoolType';
  }
  if (f.category && item.row.majorCategory !== f.category) {
    if (missed) return 'multiple';
    missed = 'category';
  }
  if (f.city && (item.row.location || '未公布') !== f.city) {
    if (missed) return 'multiple';
    missed = 'city';
  }
  return missed;
}

/** 按需忽略一个分面，供列表、可选项及分组计数复用。 */
export function testFilter(item: QueryItem, f: QueryFilters, skip?: keyof QueryFilters): boolean {
  const missed = missedFacet(item, f);
  return (missed === null || missed === skip) && matchesPlan(item, f, skip);
}

function matchesPlan(item: QueryItem, f: QueryFilters, skip?: keyof QueryFilters): boolean {
  if (!offersTrack(f.track, item.row.year)) return false;
  if (f.computingOnly && !isComputingMajor(item.row.major)) return false;
  if (skip !== 'maxTuition' && f.maxTuition !== null) {
    // 学费上限至少 6,000 元时保留未单列金额的公办计划，页面同步提示实际费用待核对。
    const allowUnpricedPublic = !f.publishedTuitionOnly && item.row.tuitionNum == null
      && schoolCategoryOf(item.row) === '公办' && f.maxTuition >= 6000;
    if (!allowUnpricedPublic && (item.row.tuitionNum == null || item.row.tuitionNum <= 0 || item.row.tuitionNum > f.maxTuition)) return false;
  }
  if (skip !== 'courseCount' && f.courseCount !== 'all') {
    if (f.courseCount === '1' && item.courseCount !== 1) return false;
    if (f.courseCount === '2' && item.courseCount < 2) return false;
  }
  if (skip !== 'englishWeight' && f.englishWeight !== 'all') {
    if (englishWeightTier(item.englishWeightPct) !== f.englishWeight) return false;
  }
  if (skip !== 'rateBand' && f.rateBand !== 'all' && getRateVisual(item.row.planRatePct).level !== f.rateBand) return false;
  if (skip !== 'tier' && !inTuitionTier(item, f.tier)) return false;
  if (skip !== 'onlyStable' && f.onlyStable && item.row.examStability !== 'stable') return false;
  if (skip !== 'excludeMath' && f.excludeMath && !confirmedNoMath(item)) return false;
  if (skip !== 'requireMath' && f.requireMath && !item.hasMath) return false;
  if (skip !== 'onlyPositive' && f.onlyPositive && (item.plan === null || item.plan <= 0)) return false;
  if (skip !== 'courseQuery' && f.courseQuery.trim()) {
    if (f.exactCourse) {
      if (!item.courses.includes(f.courseQuery.trim())) return false;
    } else if (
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
          schoolCategoryOf(item.row), item.row.schoolCategory,
          item.row.majorCategory,
          ...item.courses,
        ],
        f.keyword,
      )
    ) {
      return false;
    }
  }
  return true;
}

export type WeightedRateSummary = {
  ratePct: number | null;
  sampleRows: number;
  planSum: number;
  applicantsSum: number;
};

/** 计算一组计划条目的加权计划/报名比（统一采用普通计划 ÷ 普通网报口径）。 */
export function calcWeightedRate(items: QueryItem[]): WeightedRateSummary {
  let planSum = 0;
  let applicantsSum = 0;
  let sampleRows = 0;
  for (const item of items) {
    const basePlan = item.row.planRegularNum;
    const app = item.row.applicantsNum;
    if (basePlan != null && basePlan > 0 && app != null && app > 0) {
      planSum += basePlan;
      applicantsSum += app;
      sampleRows += 1;
    }
  }
  return {
    ratePct: applicantsSum > 0 ? Math.round((planSum / applicantsSum) * 1000) / 10 : null,
    sampleRows,
    planSum,
    applicantsSum,
  };
}

/** 同年份、同类别的全省基准，对照组不受专科专业及其他局部筛选影响。 */
export function buildProvinceBenchmark(items: QueryItem[]) {
  const pool = items.filter((item) => item.plan != null && item.plan > 0);
  const pub = pool.filter((item) => schoolCategoryOf(item.row) === '公办');
  const pri = pool.filter((item) => schoolCategoryOf(item.row) !== '公办');
  const seats = pool.reduce((sum, item) => sum + (item.plan ?? 0), 0);
  const publicSeats = pub.reduce((sum, item) => sum + (item.plan ?? 0), 0);
  return {
    publicSharePct: seats ? Math.round((publicSeats / seats) * 1000) / 10 : null,
    overallRatePct: calcWeightedRate(pool).ratePct,
    publicRatePct: calcWeightedRate(pub).ratePct,
    privateRatePct: calcWeightedRate(pri).ratePct,
  };
}

export type QueryDiagnostics = {
  publicRows: number;
  privateRows: number;

  publicSchools: number;
  privateSchools: number;

  publicSeats: number;
  privateSeats: number;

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

const compareNames = new Intl.Collator('zh-CN').compare;

function sortedFacets(counts: Map<string, number>) {
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || compareNames(a.name, b.name));
}

/** 院校候选仅放宽院校条件。即使该年没有目标专业，也不能计入其他专业。 */
export function planSchoolOptions(items: QueryItem[], filters: QueryFilters, targetMajorId: string, selected?: PlanRow) {
  const schools = new Map<string, { id: string; name: string; count: number }>();
  for (const item of items) {
    if (targetMajorId && item.row.majorId !== targetMajorId) continue;
    if (!testFilter(item, filters)) continue;
    const { schoolId: id, school: name } = item.row;
    const entry = schools.get(id) ?? { id, name, count: 0 };
    entry.count += 1;
    schools.set(id, entry);
  }
  if (selected && !schools.has(selected.schoolId)) {
    schools.set(selected.schoolId, { id: selected.schoolId, name: selected.school, count: 0 });
  }
  return [...schools.values()].sort((a, b) => b.count - a.count || compareNames(a.name, b.name));
}

/** 目标专业限制清单与统计，专业导航保留相同条件下的其他选择。 */
export function runQuery(items: QueryItem[], filters: QueryFilters, targetMajorId?: string) {
  const list: QueryItem[] = [];
  const majorPool: QueryItem[] = targetMajorId ? [] : list;
  const matchCounts: Record<MatchKey, number> = { yes: 0, category: 0, unrestricted: 0, exception: 0 };
  const typeCounts = { all: 0, 公办: 0, 民办: 0 };
  const cityMap = new Map<string, number>();
  const catMap = new Map<string, number>();
  const unmatchedVague: QueryItem[] = [];
  const unmatchedUnavailable: QueryItem[] = [];

  // 院校、科目和教材的模糊搜索成本较高，列表与四类分面共享同一次匹配。
  for (const item of items) {
    const missed = missedFacet(item, filters);
    if (missed === 'multiple' || !matchesPlan(item, filters)) continue;
    if (targetMajorId) {
      if (!missed) majorPool.push(item);
      if (item.row.majorId !== targetMajorId) continue;
    }
    if (!missed) list.push(item);
    if (!missed || missed === 'schoolType') {
      typeCounts.all += 1;
      typeCounts[schoolCategoryOf(item.row)] += 1;
    }
    if (!missed || missed === 'city') {
      const city = item.row.location || '未公布';
      cityMap.set(city, (cityMap.get(city) ?? 0) + 1);
    }
    const category = item.row.majorCategory;
    if ((!missed || missed === 'category') && category) {
      catMap.set(category, (catMap.get(category) ?? 0) + 1);
    }
    if (missed && missed !== 'matchLevels') continue;
    if (isConfirmedMatch(item.match)) {
      matchCounts[item.match] += 1;
    } else if (item.match === 'no') {
      if (item.unmatchedKind === 'vague') unmatchedVague.push(item);
      else if (item.unmatchedKind === 'unavailable') unmatchedUnavailable.push(item);
    }
  }

  const cities = sortedFacets(cityMap);
  const categories = sortedFacets(catMap);

  const seats = list.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  const schools = new Set(list.map((i) => i.row.schoolId)).size;

  const pubList: QueryItem[] = [];
  const priList: QueryItem[] = [];
  let publicSeats = 0;
  for (const item of list) {
    if (schoolCategoryOf(item.row) === '公办') {
      pubList.push(item);
      publicSeats += Math.max(item.plan ?? 0, 0);
    } else {
      priList.push(item);
    }
  }
  const privateSeats = seats - publicSeats;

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
    .sort((a, b) => b.schools - a.schools || b.seats - a.seats || compareNames(a.course, b.course))
    .slice(0, 5);

  const diagnostics: QueryDiagnostics = {
    publicRows: pubList.length,
    privateRows: priList.length,

    publicSchools: new Set(pubList.map((i) => i.row.schoolId)).size,
    privateSchools: new Set(priList.map((i) => i.row.schoolId)).size,

    publicSeats,
    privateSeats,

    publicSeatSharePct: seats > 0 ? Math.round((publicSeats / seats) * 1000) / 10 : null,
    weightedRatePct: allRate.ratePct,
    weightedRateSampleRows: allRate.sampleRows,
    publicWeightedRatePct: pubRate.ratePct,
    privateWeightedRatePct: priRate.ratePct,
    topCourses,
    expandRows: list.filter((i) => i.yoyPct != null && i.yoyPct > 0).length,
    shrinkRows: list.filter((i) => i.yoyPct != null && i.yoyPct < 0).length,
    stableRows: list.filter((i) => i.courseCount && i.row.examStability === 'stable').length,
    changedRows: list.filter((i) => i.courseCount && (i.row.examStability === 'course_changed' || i.row.examStability === 'book_changed')).length,
  };

  return {
    list,
    majorPool,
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
