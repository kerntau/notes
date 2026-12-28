import type { AnnualRow } from './data';
import { RATE_BANDS, getRateVisual, type RateLevel } from './metrics';
import {
  calcWeightedRate, confirmedNoMath, englishWeightTier, historyPlanOf, inTuitionTier, isMathCourse, schoolCategoryOf,
  type QueryItem, type SchoolTypeFilter, type Track,
} from './query';
import { classifyUnmatchedScope, parseScope } from './scope';

export { calcWeightedRate, type WeightedRateSummary } from './query';

export type RateTierStat = {
  level: RateLevel;
  label: string;
  dotClass: string;
  count: number;
  seats: number;
  publicCount: number;
  privateCount: number;
};

/** 按全站普通计划报名比色阶归类。 */
export function classifyRateTier(ratePct: number | null | undefined): RateLevel {
  return getRateVisual(ratePct).level;
}

/** 统计招生记录在各个计划报名比分组中的分布，缺项单列。 */
export function buildRateTiers(items: QueryItem[]): RateTierStat[] {
  const buckets = new Map<RateLevel, RateTierStat>(
    RATE_BANDS.map((d) => [
      d.level,
      { ...d, count: 0, seats: 0, publicCount: 0, privateCount: 0 },
    ]),
  );
  for (const item of items) {
    const level = classifyRateTier(item.row.planRatePct);
    const b = buckets.get(level)!;
    b.count += 1;
    if (item.plan && item.plan > 0) b.seats += item.plan;
    if (schoolCategoryOf(item.row) === '公办') b.publicCount += 1;
    else b.privateCount += 1;
  }
  return RATE_BANDS.map((d) => buckets.get(d.level)!);
}

export type CourseCluster = {
  course: string;
  schools: number;
  publicSchools: number;
  privateSchools: number;
  rows: number;
  seats: number;
  weightedRatePct: number | null;
  stableCount: number;
  changedCount: number;
  hasMath: boolean;
  items: QueryItem[];
};

/**
 * 按清洗后的专业课科目聚类（同考科目“最大公约数”）：
 * 同一条计划若考 2 门专业课，会分别计入对应科目，便于网报期横向切换备选院校。
 */
export function buildCourseClusters(items: QueryItem[]): CourseCluster[] {
  const map = new Map<
    string,
    {
      schoolIds: Set<string>;
      pubSchools: Set<string>;
      priSchools: Set<string>;
      items: QueryItem[];
      seats: number;
      stableCount: number;
      changedCount: number;
    }
  >();

  for (const item of items) {
    const unique = new Set(item.courses);
    for (const c of unique) {
      let bucket = map.get(c);
      if (!bucket) {
        bucket = {
          schoolIds: new Set(),
          pubSchools: new Set(),
          priSchools: new Set(),
          items: [],
          seats: 0,
          stableCount: 0,
          changedCount: 0,
        };
        map.set(c, bucket);
      }
      bucket.schoolIds.add(item.row.schoolId);
      if (schoolCategoryOf(item.row) === '公办') bucket.pubSchools.add(item.row.schoolId);
      else bucket.priSchools.add(item.row.schoolId);
      bucket.items.push(item);
      if (item.plan && item.plan > 0) bucket.seats += item.plan;
      if (item.row.examStability === 'stable') bucket.stableCount += 1;
      if (item.row.examStability === 'course_changed' || item.row.examStability === 'book_changed') {
        bucket.changedCount += 1;
      }
    }
  }

  return [...map.entries()]
    .map(([course, b]) => {
      const sortedItems = [...b.items].sort((a, c) => {
        const aPub = schoolCategoryOf(a.row) === '公办' ? 0 : 1;
        const cPub = schoolCategoryOf(c.row) === '公办' ? 0 : 1;
        if (aPub !== cPub) return aPub - cPub;
        return (c.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (c.plan ?? 0) - (a.plan ?? 0);
      });
      return {
        course,
        schools: b.schoolIds.size,
        publicSchools: b.pubSchools.size,
        privateSchools: b.priSchools.size,
        rows: b.items.length,
        seats: b.seats,
        weightedRatePct: calcWeightedRate(b.items).ratePct,
        stableCount: b.stableCount,
        changedCount: b.changedCount,
        hasMath: isMathCourse(course),
        items: sortedItems,
      };
    })
    .sort((a, b) => b.schools - a.schools || b.seats - a.seats || a.course.localeCompare(b.course, 'zh-CN'));
}

export type StructureBucket = {
  key: string;
  label: string;
  hint: string;
  count: number;
  schools: number;
  seats: number;
  publicCount: number;
  privateCount: number;
  weightedRatePct: number | null;
  eligibleParams: Record<string, string>;
};

function summarizeBucket(
  key: string,
  label: string,
  hint: string,
  pool: QueryItem[],
  eligibleParams: Record<string, string>,
): StructureBucket {
  const seats = pool.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
  return {
    key,
    label,
    hint,
    count: pool.length,
    schools: new Set(pool.map((i) => i.row.schoolId)).size,
    seats,
    publicCount: pool.filter((i) => schoolCategoryOf(i.row) === '公办').length,
    privateCount: pool.filter((i) => schoolCategoryOf(i.row) !== '公办').length,
    weightedRatePct: calcWeightedRate(pool).ratePct,
    eligibleParams,
  };
}

/** 考试结构杠杆分析：卷面总分与英语权重、专业课门数、是否考高数。 */
export function buildExamStructureStats(items: QueryItem[]) {
  const high = items.filter((i) => englishWeightTier(i.englishWeightPct) === 'high');
  const mid = items.filter((i) => englishWeightTier(i.englishWeightPct) === 'mid');
  const low = items.filter((i) => englishWeightTier(i.englishWeightPct) === 'low');

  const oneCourse = items.filter((i) => i.courseCount === 1);
  const twoCourses = items.filter((i) => i.courseCount >= 2);

  const noMath = items.filter(confirmedNoMath);
  const withMath = items.filter((i) => i.hasMath);

  return {
    scoreTiers: [
      summarizeBucket(
        'score200',
        '英语占比 ≥ 45%',
        '总分 200 分时英语占 50%，220 分时约占 45%',
        high,
        { englishWeight: 'high' },
      ),
      summarizeBucket(
        'score250',
        '英语占比 36%–44%',
        '总分 250 分时英语占 40%，英语与专业课均需兼顾',
        mid,
        { englishWeight: 'mid' },
      ),
      summarizeBucket(
        'score300',
        '英语占比 ≤ 35%',
        '总分 300–400 分时英语占 25%–33%，专业课分值较高',
        low,
        { englishWeight: 'low' },
      ),
    ],
    courseCountTiers: [
      summarizeBucket(
        'course1',
        '1 门专业课',
        '按学校列出的专业课门数统计，不含公共英语',
        oneCourse,
        { courseCount: '1' },
      ),
      summarizeBucket(
        'course2',
        '2 门专业课',
        '两门合计分值因学校和专业而异',
        twoCourses,
        { courseCount: '2' },
      ),
    ],
    mathTiers: [
      summarizeBucket(
        'noMath',
        '已公布科目不含高数',
        '仅计入科目名称完整且未列数学类科目的计划',
        noMath,
        { excludeMath: '1' },
      ),
      summarizeBucket(
        'withMath',
        '含高数等数学科目',
        '含高等数学、数学分析、线性代数等，具体范围请查考试大纲',
        withMath,
        { requireMath: '1' },
      ),
    ],
  };
}

export type TuitionTierSummary = {
  key: 'public' | 'valuePrivate' | 'relaxed';
  title: string;
  subtitle: string;
  count: number;
  schools: number;
  seats: number;
  weightedRatePct: number | null;
  surplusCount: number;
  tuitionRange: [number, number] | null;
  estimatedTotalCostRange: [number, number] | null;
  dormCoveredSchools: number;
  items: QueryItem[];
};

/** 按学校性质、学费上限和普通计划报名比分组，各组允许重叠。 */
export function buildTuitionCompetitionTiers(items: QueryItem[]): TuitionTierSummary[] {
  const summarize = (
    key: TuitionTierSummary['key'],
    title: string,
    subtitle: string,
    pool: QueryItem[],
    sorter: (a: QueryItem, b: QueryItem) => number,
  ): TuitionTierSummary => {
    const sorted = [...pool].sort(sorter);
    const tuitions = sorted.map((i) => i.row.tuitionNum).filter((n): n is number => typeof n === 'number' && n > 0);
    const totalCosts: number[] = [];
    const dormSchools = new Set<string>();
    for (const i of sorted) {
      const { total } = annualCosts(i);
      if (!total) continue;
      dormSchools.add(i.row.schoolId);
      totalCosts.push(...total);
    }
    return {
      key,
      title,
      subtitle,
      count: sorted.length,
      schools: new Set(sorted.map((i) => i.row.schoolId)).size,
      seats: sorted.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0),
      weightedRatePct: calcWeightedRate(sorted).ratePct,
      surplusCount: sorted.filter((i) => i.row.planRatePct != null && i.row.planRatePct >= 100).length,
      tuitionRange: tuitions.length ? [Math.min(...tuitions), Math.max(...tuitions)] : null,
      estimatedTotalCostRange: totalCosts.length ? [Math.min(...totalCosts), Math.max(...totalCosts)] : null,
      dormCoveredSchools: dormSchools.size,
      items: sorted,
    };
  };

  const publicPool = items.filter((i) => schoolCategoryOf(i.row) === '公办');
  const valuePrivatePool = items.filter((i) => inTuitionTier(i, 'valuePrivate'));
  const relaxedPool = items.filter((i) => inTuitionTier(i, 'relaxed'));

  return [
    summarize(
      'public',
      '公办院校',
      '公办计划按院校性质汇总，部分专业学费较高，请核对院校简章。',
      publicPool,
      (a, b) => (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? 0) - (a.plan ?? 0),
    ),
    summarize(
      'valuePrivate',
      '民办（学费 ≤ 2 万元/年）',
      '仅包含已公布学费金额且每年不超过 2 万元的民办计划。',
      valuePrivatePool,
      (a, b) => (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (a.row.tuitionNum ?? 99999) - (b.row.tuitionNum ?? 99999),
    ),
    summarize(
      'relaxed',
      '普通计划报名比 ≥ 65%',
      '计划/报名比达到 100% 时，计划数与报名人数持平。实际录取取决于成绩和院校规则。',
      relaxedPool,
      (a, b) => (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? 0) - (a.plan ?? 0),
    ),
  ];
}

export type PlanDeltaItem = {
  item: QueryItem;
  prevPlan: number;
  curPlan: number;
  delta: number;
  yoyPct: number | null;
};

/** 与紧邻的上一个招生年度比较扩招和缩招人数。 */
export function buildPlanDeltaLists(items: QueryItem[], limit = 25): {
  expanded: PlanDeltaItem[];
  shrunk: PlanDeltaItem[];
} {
  const deltas: PlanDeltaItem[] = [];
  for (const item of items) {
    if (item.prevPlan == null || item.plan == null || item.plan === item.prevPlan) continue;
    deltas.push({
      item,
      prevPlan: item.prevPlan,
      curPlan: item.plan,
      delta: item.plan - item.prevPlan,
      yoyPct: item.yoyPct,
    });
  }
  const expanded = deltas
    .filter((d) => d.delta > 0)
    .sort((a, b) => b.delta - a.delta || (b.yoyPct ?? 0) - (a.yoyPct ?? 0))
    .slice(0, limit);
  const shrunk = deltas
    .filter((d) => d.delta < 0)
    .sort((a, b) => a.delta - b.delta || (a.yoyPct ?? 0) - (b.yoyPct ?? 0))
    .slice(0, limit);
  return { expanded, shrunk };
}

/** 筛选未命中确定可报、且属于模糊「相同或相近专业」或未公布口径的待核实条目。 */
export function buildScopeVerificationList(
  allItems: QueryItem[],
  juniorMajor: string,
  schoolType: SchoolTypeFilter = 'all',
): {
  vague: QueryItem[];
  unavailable: QueryItem[];
} {
  const hasJunior = juniorMajor.trim().length >= 2;
  const vague: QueryItem[] = [];
  const unavailable: QueryItem[] = [];

  for (const item of allItems) {
    if (item.plan == null || item.plan <= 0) continue;
    if (schoolType !== 'all' && schoolCategoryOf(item.row) !== schoolType) continue;
    if (hasJunior) {
      if (item.match !== 'no') continue;
      if (item.unmatchedKind === 'vague') vague.push(item);
      else if (item.unmatchedKind === 'unavailable') unavailable.push(item);
    } else {
      const kind = classifyUnmatchedScope(parseScope(item.row.scope, item.row.major));
      if (kind === 'vague') vague.push(item);
      else if (kind === 'unavailable') unavailable.push(item);
    }
  }
  const byPlanDesc = (a: QueryItem, b: QueryItem) => (b.plan ?? -1) - (a.plan ?? -1);
  return {
    vague: vague.sort(byPlanDesc),
    unavailable: unavailable.sort(byPlanDesc),
  };
}

export type TrackHistoryYearPoint = {
  year: number;
  publicPlan: number | null;
  privatePlan: number | null;
  totalPlan: number | null;
  comparablePlan: number | null;
  applicants: number | null;
  ratePct: number | null;
  provinceSharePct: number | null;
};

/**
 * 基于所选年份在招「院校 × 专业」历史序列回溯 2016—2026 计划演变。
 * 供「择校分析」与「政策与趋势」共享，不额外下载全量历史年份文件。
 */
export function buildTrackHistorySeries(
  items: QueryItem[],
  annual: (Pick<AnnualRow, 'year' | 'planRegular' | 'planTotal'> &
    Partial<Pick<AnnualRow, 'planSpecial' | 'planVeteran' | 'planSkill'>>)[],
  track: Track = 'regular',
): TrackHistoryYearPoint[] {
  const years = [...annual].sort((a, b) => a.year - b.year);
  const acc = new Map<number, { pub: number | null; pri: number | null; app: number; planWithApp: number }>();
  for (const { year } of years) {
    acc.set(year, { pub: null, pri: null, app: 0, planWithApp: 0 });
  }

  for (const item of items) {
    const type = schoolCategoryOf(item.row) === '公办' ? 'pub' : 'pri';
    for (const pt of item.row.history ?? []) {
      const bucket = acc.get(pt.year);
      const plan = historyPlanOf(pt, track);
      if (!bucket || plan == null || !Number.isFinite(plan) || plan < 0) continue;
      // 只汇总该类别的已知计划，区分已公布 0 人与从未公布。
      bucket[type] = (bucket[type] ?? 0) + plan;
      if (track === 'regular' && plan > 0 && pt.applicants != null && pt.applicants > 0) {
        bucket.app += pt.applicants;
        bucket.planWithApp += plan;
      }
    }
  }

  return years.map((ann) => {
    const b = acc.get(ann.year)!;
    const totalPlan = b.pub == null && b.pri == null ? null : (b.pub ?? 0) + (b.pri ?? 0);
    const provincePlan = {
      regular: ann.planRegular,
      special: ann.planSpecial,
      veteran: ann.planVeteran,
      skill: ann.planSkill,
      all: ann.planTotal,
    }[track];
    return {
      year: ann.year,
      publicPlan: b.pub,
      privatePlan: b.pri,
      totalPlan,
      comparablePlan: b.app > 0 ? b.planWithApp : null,
      applicants: b.app > 0 ? b.app : null,
      ratePct: b.app > 0 ? Math.round((b.planWithApp / b.app) * 1000) / 10 : null,
      provinceSharePct: provincePlan && provincePlan > 0 && totalPlan != null
        ? Math.round((totalPlan / provincePlan) * 1000) / 10 : null,
    };
  });
}

/** 只计入同一年度内明确列出的学费与住宿费，不拿缺失的住宿费充当零元。 */
export function annualCosts(item: QueryItem) {
  const { tuitionNum, year, schoolDormFeeRange } = item.row;
  const tuition = tuitionNum != null && tuitionNum >= 0 && Number.isFinite(tuitionNum) ? tuitionNum : null;
  const dorm = year === 2026 && schoolDormFeeRange && schoolDormFeeRange[0] >= 0
    && schoolDormFeeRange[1] >= schoolDormFeeRange[0] && Number.isFinite(schoolDormFeeRange[1]) ? schoolDormFeeRange : null;
  const total: [number, number] | null = tuition != null && dorm ? [tuition + dorm[0], tuition + dorm[1]] : null;
  return { tuition, dorm, total };
}

/** 学宿费预算按上限筛选，区间低端不能替考生保证全年费用。 */
export function compareAnnualCosts(items: QueryItem[], combined: boolean, budget: number | null) {
  const priced = items.map((item) => {
    const costs = annualCosts(item);
    return { item, ...costs, amount: combined ? costs.total?.[1] ?? null : costs.tuition };
  });
  const known = priced.filter(({ amount }) => amount != null);
  const list = priced.filter(({ amount }) => budget == null || (amount != null && amount <= budget))
    .sort((a, b) => {
      if (a.amount == null && b.amount != null) return 1;
      if (a.amount != null && b.amount == null) return -1;
      return (a.amount ?? 0) - (b.amount ?? 0) || (b.item.plan ?? 0) - (a.item.plan ?? 0);
    });
  return { list, known: known.length, missing: items.length - known.length, complete: priced.filter(({ total }) => total).length };
}
