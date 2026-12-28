import { calcWeightedRate, schoolCategoryOf, type QueryItem, type Track } from './query';

export type ViewMode = 'majors' | 'schools' | 'list';
export type SortMode = keyof typeof metrics;

export const PLAN_VIEWS = [
  { value: 'list', label: '招生明细' },
  { value: 'majors', label: '按专业' },
  { value: 'schools', label: '按院校' },
] as const;

export const ENGLISH_WEIGHT_OPTIONS = [
  {
    value: 'high',
    label: '高英语权重（≥45%）',
    description: '总分 200–220 分',
  },
  {
    value: 'mid',
    label: '均衡权重（36–44%）',
    description: '总分约 250 分',
  },
  {
    value: 'low',
    label: '专业课主导（≤35%）',
    description: '总分 300–400 分',
  },
];

/** 列表排序和对照列读取同一个字段，未公布数据始终排在最后。 */
const metrics = {
  plan: { label: '计划最多', column: '计划', read: (i: QueryItem) => i.plan },
  applicants: { label: '报名最多', column: '报名', read: (i: QueryItem) => i.row.applicantsNum },
  rate: { label: '计划报名比高', column: '计划/报名', read: (i: QueryItem) => i.row.planRatePct },
  score: { label: '最低分升序', column: '最低分', read: (i: QueryItem) => i.row.minScoreNum },
  yoy: { label: '扩招幅度大', column: '同比', read: (i: QueryItem) => i.yoyPct },
  tuition: { label: '学费最低', column: '学费', read: (i: QueryItem) => i.row.tuitionNum },
} as const;

const SORTS = (Object.keys(metrics) as SortMode[]).map((value) => ({ value, label: metrics[value].label }));

function metricFor(sort: SortMode, track: Track) {
  if (sort === 'score' && track === 'special') {
    return { column: '专项最低分', read: (item: QueryItem) => item.row.specialMinScoreNum };
  }
  if (sort === 'score' && track === 'veteran') {
    return { column: '考查线', read: (item: QueryItem) => item.row.veteranMinScoreNum };
  }
  return metrics[sort];
}

/** 只提供适用于当前考生类别且有可比数据的排序。 */
export function availableSorts(items: QueryItem[], track: Track) {
  return SORTS.filter(({ value }) => {
    if (value === 'plan') return true;
    if ((value === 'rate' || value === 'applicants') && track !== 'regular' && track !== 'all') return false;
    if (value === 'score' && (track === 'skill' || track === 'veteran')) return false;
    const { read } = metricFor(value, track);
    return items.some((item) => read(item) != null);
  });
}

const oppositeLabels: Record<SortMode, string> = {
  plan: '计划最少', applicants: '报名最少', rate: '比值最低', tuition: '学费最高', score: '最低分降序', yoy: '同比最低',
};

/** 可报查询和档案使用相同的双向排序选项，负号代表与该指标默认顺序相反。 */
export function planSortOptions(choices: ReturnType<typeof availableSorts>) {
  return choices.flatMap(({ value, label }) => [
    { value, label: value === 'rate' ? '比值最高' : value === 'yoy' ? '同比最高' : label },
    { value: '-' + value, label: oppositeLabels[value] },
  ]);
}

/** 普通考生默认对照网报人数，其他考生对照同类别的上年名额。 */
export function comparisonMetric(sort: SortMode, track: Track, year: number) {
  if (sort === 'plan' && track !== 'regular' && track !== 'all') {
    return year > 2016
      ? { column: '上年计划', read: (item: QueryItem) => item.prevPlan }
      : metrics.tuition;
  }
  const key = sort === 'plan' ? 'applicants' : sort;
  const metric = metricFor(key, track);
  const regular = track === 'all' && (key === 'rate' || key === 'score' || key === 'applicants');
  return { ...metric, column: regular ? `普通${metric.column}` : metric.column };
}

/** 以实际对照指标排序，同值时优先展示计划人数较多的院校。 */
export function sortedPlans(items: QueryItem[], sort: SortMode, track: Track = 'regular', reverse = false): QueryItem[] {
  const { read } = metricFor(sort, track);
  const order = (sort === 'score' || sort === 'tuition' ? 1 : -1) * (reverse ? -1 : 1);
  return [...items].sort((a, b) => {
    const first = read(a);
    const second = read(b);
    if (first == null && second != null) return 1;
    if (first != null && second == null) return -1;
    return order * ((first ?? 0) - (second ?? 0)) || (b.plan ?? -1) - (a.plan ?? -1);
  });
}

/** 部分计划未公布时只汇总可见数字，保留零计划的含义。 */
export function planSummary(items: QueryItem[], total: number | null, name = '计划') {
  if (!items.length) return `${name} 0 人`;
  if (total == null || items.every((item) => item.plan == null)) return '名额未公布';
  const label = items.some((item) => item.plan == null) ? '已公布' : name;
  return `${label} ${total.toLocaleString('zh-CN')} 人`;
}

/** 按校分组后分页，保证同一院校所有命中的专业不跨页。 */
export function groupSchools(sorted: QueryItem[], sort: SortMode, reverse = false) {
  const map = new Map<string, QueryItem[]>();
  for (const item of sorted) {
    const id = item.row.schoolId;
    const rows = map.get(id);
    if (rows) rows.push(item);
    else map.set(id, [item]);
  }
  const groups = Array.from(map, ([key, items]) => {
    const { row } = items[0];
    const total = items.reduce((sum, item) => sum + (item.plan ?? 0), 0);
    return {
      key,
      items,
      total: items.some((item) => item.plan != null) ? total : -1,
      rate: calcWeightedRate(items).ratePct,
      title: row.school,
      href: `/schools/${key}/?year=${row.year}`,
      sub: `${schoolCategoryOf(row)} · ${row.location || '湖北'} · ${items.length} 个专业 · ${planSummary(items, total)}`,
    };
  });
  // 按学费分组时，首条即该校按所选方向排序的最低或最高学费。
  if (sort !== 'plan' && sort !== 'rate') return groups;
  return groups.sort((a, b) => {
    const first = sort === 'rate' ? a.rate : a.total < 0 ? null : a.total;
    const second = sort === 'rate' ? b.rate : b.total < 0 ? null : b.total;
    if (first == null && second != null) return 1;
    if (second == null && first != null) return -1;
    return (reverse ? 1 : -1) * ((first ?? 0) - (second ?? 0))
      || b.total - a.total || b.items.length - a.items.length;
  });
}
