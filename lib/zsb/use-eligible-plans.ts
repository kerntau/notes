'use client';

import { useEffect, useMemo, useState } from 'react';
import { sumListed } from './quotas';
import { RATE_BANDS } from './metrics';
import { ENGLISH_WEIGHT_OPTIONS } from './plan-list';
import { loadPlanYear, loadContacts, type SchoolContact } from '@/lib/zsb/data';
import { useZsbPrefs } from '@/lib/zsb/store';
import type { VocationalIndex } from '@/lib/zsb/vocational';
import { classifyUnrestrictedScope } from '@/lib/zsb/scope';
import {
  buildItems,
  parsePlanYear,
  parseQueryFilters,
  planSchoolOptions,
  resolveScope,
  PLAN_QUERY,
  type PLAN_CONDITIONS,
  SCOPE_LEVELS,
  runQuery,
  testFilter,
  type PlanRow,
  type QueryFilters,
  type QueryItem,
} from '@/lib/zsb/query';

export type { ScopeTab } from './query';
export { PLAN_CONDITIONS } from './query';
export const URL_DEFAULTS = {
  ...PLAN_QUERY,
  view: '',
  expanded: '',
  majorOrder: '',
  sort: '',
  reverse: '',
  size: '',
  page: '',
};
export type EligibleParams = typeof URL_DEFAULTS;

/** 将已确认的查询同步到全站，草稿和预览不改写用户偏好。 */
export function usePlanPreferences(ready: boolean, { track, juniorMajor, year, scopeTab }: Pick<ReturnType<typeof useEligiblePlans>, 'track' | 'juniorMajor' | 'year' | 'scopeTab'>) {
  const { prefs, setPrefs } = useZsbPrefs();
  useEffect(() => {
    if (!ready) return;
    if (juniorMajor !== prefs.juniorMajor || track !== prefs.track || year !== prefs.year || scopeTab !== prefs.scope) {
      setPrefs({ juniorMajor, track, year, scope: scopeTab });
    }
  }, [ready, juniorMajor, track, year, scopeTab, prefs, setPrefs]);
}

type PlanData = {
  year: number;
  raw: PlanRow[];
  schoolById: Map<string, SchoolContact>;
};

type PreparedPlans = PlanData & {
  track: QueryFilters['track'];
  juniorMajor: string;
  vocIndex: VocationalIndex | null;
  items: QueryItem[];
};

const EMPTY_ROWS: PlanRow[] = [];
const EMPTY_SCHOOLS = new Map<string, SchoolContact>();

/** 切换办学性质时清除指定学校，并避免“公办”和“低学费民办”同时生效。 */
export function schoolTypePatch(type: QueryFilters['schoolType'], tier: string) {
  return {
    type: type === 'all' ? '' : type,
    school: '',
    tier: type === '公办' && tier === 'valuePrivate' ? '' : tier,
  };
}

/** 只清除附加条件，保留考生信息、查询范围及当前的展示方式。 */
export function resetFilters({ major, allMajors, track, year, tab, view, size, focus, majorOrder }: EligibleParams) {
  return { ...URL_DEFAULTS, major, allMajors, track, year, tab, view, size, focus, majorOrder };
}

/** 已确认条件和筛选草稿分别计算，使用同一年的数据时复用已加载的计划。 */
export function useEligiblePlans(
  params: EligibleParams,
  ready: boolean,
  vocIndex: VocationalIndex | null,
  draft?: { source: PreparedPlans | null; quick?: boolean },
) {
  const source = draft?.source;
  const includeSchools = !!draft && !draft.quick;
  const { prefs } = useZsbPrefs();
  const year = parsePlanYear(params.year || prefs.year);
  const parsedFilters = useMemo(() => parseQueryFilters({ ...params, year: String(year) }, prefs), [params, prefs, year]);
  const { track, juniorMajor } = parsedFilters;
  const [loaded, setLoaded] = useState<PlanData | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const data = !ready ? null : source?.year === year ? source : loaded?.year === year ? loaded : null;
  const raw = data?.raw ?? EMPTY_ROWS;

  useEffect(() => {
    setError('');
    if (!ready || data) return;
    let alive = true;
    Promise.all([loadPlanYear(year), loadContacts()])
      .then(([rows, schools]) => {
        if (alive) setLoaded({ year, raw: rows, schoolById: new Map(schools.map((s) => [s.id, s])) });
      })
      .catch(() => { if (alive) setError(`${year} 年招生计划加载失败，请检查网络后重试。`); });
    return () => { alive = false; };
  }, [year, ready, data, attempt]);

  // 抽屉初始条件沿用清单的专业匹配。年份、类别、专科专业或专业目录变化时重新匹配。
  const allItems = useMemo(() => {
    if (source && source.raw === raw && source.year === year && source.track === track
      && source.juniorMajor === juniorMajor && source.vocIndex === vocIndex) return source.items;
    return buildItems(raw, year, track, juniorMajor, vocIndex);
  }, [source, raw, year, track, juniorMajor, vocIndex]);
  const prepared = useMemo<PreparedPlans | null>(() => data && ({
    ...data, track, juniorMajor, vocIndex, items: allItems,
  }), [data, track, juniorMajor, vocIndex, allItems]);

  const listed = useMemo(() => sumListed(allItems.map((item) => item.plan)), [allItems]);

  const filters = useMemo(() => {
    const { city, category } = parsedFilters;
    return {
      ...parsedFilters,
      city: city && allItems.some((i) => (i.row.location || '未公布') === city) ? city : '',
      category: category && allItems.some((i) => i.row.majorCategory === category) ? category : '',
    };
  }, [allItems, parsedFilters]);

  // 未选择专科时默认浏览全部招生，已选择时优先展示对口专业。
  const scopeTab = resolveScope(params.tab, juniorMajor, params.major ? undefined : prefs.scope);

  // 专业范围只随计划变化，输入筛选关键词时无需反复解析简章。
  const scopes = useMemo(() => {
    const strict = new Set<string>();
    const conditional: QueryItem[] = [];
    for (const item of allItems) {
      const kind = classifyUnrestrictedScope(item.row.scope);
      if (kind === 'strict') strict.add(item.id);
      if (kind === 'conditional') conditional.push(item);
    }
    return { strict, conditional };
  }, [allItems]);
  const strictUnrestrictedIds = scopes.strict;

  const selectedSchoolId = params.school;
  const selectedSchool = useMemo(() => selectedSchoolId
    ? allItems.find(({ row }) => row.schoolId === selectedSchoolId)?.row : undefined, [allItems, selectedSchoolId]);
  const missingSchool = !!data && !!selectedSchoolId && !selectedSchool;
  const conditionalUnrestrictedItems = useMemo(() => scopes.conditional.filter((item) =>
    (!selectedSchoolId || item.row.schoolId === selectedSchoolId)
    && (!params.focus || item.row.majorId === params.focus)
    && (!juniorMajor || item.unmatchedKind === 'vague') && testFilter(item, filters, 'matchLevels')),
  [scopes, juniorMajor, selectedSchoolId, params.focus, filters]);

  // 学校与本科专业可以交叉限定。范围切换只改变匹配标准，不丢失指定的学校。
  const tabScopedItems = useMemo(() => {
    if (scopeTab === 'unrestricted') return allItems.filter((item) => strictUnrestrictedIds.has(item.id));
    return allItems;
  }, [allItems, scopeTab, strictUnrestrictedIds]);

  const tabMatchLevels = SCOPE_LEVELS[scopeTab];

  const activeFilters = useMemo<QueryFilters>(
    () => ({
      ...filters,
      juniorMajor: scopeTab === 'unrestricted' ? '' : juniorMajor,
      track,
      matchLevels: tabMatchLevels,
    }),
    [filters, scopeTab, juniorMajor, track, tabMatchLevels],
  );
  // 目标专业先于办学性质等筛选生效，零结果时仍保留目标，避免误显示其他专业。
  const target = useMemo(() => params.focus
    ? allItems.find((item) => item.row.majorId === params.focus)?.row : undefined, [params.focus, allItems]);
  const schoolOptions = useMemo(() => includeSchools
    ? planSchoolOptions(tabScopedItems, activeFilters, params.focus, selectedSchool) : [],
  [includeSchools, tabScopedItems, activeFilters, params.focus, selectedSchool]);
  const result = useMemo(() => runQuery(
    selectedSchoolId ? tabScopedItems.filter(({ row }) => row.schoolId === selectedSchoolId) : tabScopedItems,
    activeFilters, params.focus,
  ), [params.focus, tabScopedItems, activeFilters, selectedSchoolId]);

  // 换年时保留院校和本科专业。该年无招生记录时显示空结果，由考生决定是否放宽。
  const conditions = useMemo(() => {
    const search: Record<string, string> = {};
    const tags: { key: keyof typeof PLAN_CONDITIONS | 'includeEmpty'; label: string }[] = [];
    function add(key: (typeof tags)[number]['key'], value: string, label?: string) {
      if (!value) return;
      search[key] = value;
      if (label) tags.push({ key, label });
    }
    if (!filters.onlyPositive) add('includeEmpty', '1', '含零名额及未公布');
    if (params.focus) search.focus = params.focus;
    add('school', selectedSchoolId, selectedSchool?.school || '所选院校');
    if (filters.computingOnly) add('subject', 'cs', '计算机相关专业');
    add('city', filters.city, filters.city);
    add('category', filters.category, filters.category);
    add('keyword', filters.keyword.trim(), filters.keyword.trim());
    add('course', filters.courseQuery.trim(), filters.courseQuery.trim());
    if (filters.exactCourse) add('exactCourse', '1');
    if (filters.excludeMath) add('excludeMath', '1', '不考数学');
    if (filters.requireMath) add('requireMath', '1', '含数学');
    if (filters.onlyStable) add('onlyStable', '1', '科目稳定');
    if (filters.courseCount !== 'all') add('courseCount', filters.courseCount, `${filters.courseCount} 门专业课`);
    if (filters.englishWeight !== 'all') {
      add('englishWeight', filters.englishWeight, ENGLISH_WEIGHT_OPTIONS.find((o) => o.value === filters.englishWeight)?.label);
    }
    if (filters.maxTuition != null) {
      add('maxTuition', String(filters.maxTuition), `学费 ≤ ${filters.maxTuition.toLocaleString('zh-CN')} 元`);
      if (filters.publishedTuitionOnly) add('priced', '1');
    }
    if (filters.tier === 'valuePrivate') add('tier', filters.tier, '民办 · 学费 ≤ 20,000 元');
    if (filters.tier === 'relaxed') add('tier', filters.tier, '普通计划报名比 ≥ 65%');
    const band = RATE_BANDS.find((item) => item.level === filters.rateBand);
    if (band) add('rateBand', band.level, '普通计划报名比 · ' + band.range);
    return { search, tags, labels: tags.map((item) => item.label) };
  }, [filters, selectedSchoolId, selectedSchool, params.focus]);

  return {
    data: prepared, raw, schoolById: data?.schoolById ?? EMPTY_SCHOOLS, loading: !data && !error, error,
    conditions, retryPlans: () => setAttempt((n) => n + 1),
    year, track, juniorMajor, filters, scopeTab, result, target, allItems, listed, strictUnrestrictedIds,
    schoolOptions, selectedSchoolId, conditionalUnrestrictedItems,
    missingSchool, missingTarget: !!data && !!params.focus && !target,
  };
}
