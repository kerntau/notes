// 择校分析与专业格局诊断聚合引擎：报录比四梯队、同考科目最大公约数、考试结构杠杆、学费×竞争度分层与避坑预警。

import type { Locale } from '@/lib/ui-settings';
import type { AnnualRow } from './data';
import { getRateLegendItems, type RateLevel } from './metrics';
import { cleanCourse, type QueryItem } from './query';
import { classifyUnmatchedScope, parseScope } from './scope';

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
    const basePlan = item.row.planRegularNum ?? item.row.planTotalNum;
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

export type RateTierStat = {
  level: RateLevel;
  label: string;
  dotClass: string;
  count: number;
  seats: number;
  publicCount: number;
  privateCount: number;
};

export function classifyRateTier(ratePct: number | null | undefined): RateLevel {
  if (typeof ratePct !== 'number' || !Number.isFinite(ratePct)) return 'none';
  if (ratePct >= 100) return 'surplus';
  if (ratePct >= 65) return 'relaxed';
  if (ratePct >= 30) return 'moderate';
  return 'tight';
}

/** 统计计划条目在全站统一四梯队报录比（及未公布）中的分布。 */
export function buildRateTiers(items: QueryItem[], locale: Locale = 'zh'): RateTierStat[] {
  const legend = getRateLegendItems(locale);
  const defs: { level: RateLevel; label: string; dotClass: string }[] = [
    { level: 'tight', label: legend[0].label, dotClass: legend[0].dotClass },
    { level: 'moderate', label: legend[1].label, dotClass: legend[1].dotClass },
    { level: 'relaxed', label: legend[2].label, dotClass: legend[2].dotClass },
    { level: 'surplus', label: legend[3].label, dotClass: legend[3].dotClass },
    { level: 'none', label: locale === 'en' ? 'Apps N/A' : '未公布报名', dotClass: 'bg-[var(--c-border-strong)]' },
  ];
  const buckets = new Map<RateLevel, RateTierStat>(
    defs.map((d) => [
      d.level,
      { ...d, count: 0, seats: 0, publicCount: 0, privateCount: 0 },
    ]),
  );
  for (const item of items) {
    const level = classifyRateTier(item.row.planRatePct);
    const b = buckets.get(level)!;
    b.count += 1;
    if (item.plan && item.plan > 0) b.seats += item.plan;
    if (item.row.type === '公办') b.publicCount += 1;
    else b.privateCount += 1;
  }
  return defs.map((d) => buckets.get(d.level)!);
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

const MATH_COURSE_RE = /(高等数学|高数|微积分|线性代数|概率论|经济数学|工程数学|大学数学)/;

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
    const courses = item.courses.length
      ? [...new Set(item.courses)]
      : [cleanCourse(item.row.examCourse1), cleanCourse(item.row.examCourse2)].filter(
          (c): c is string => Boolean(c),
        );
    const unique = [...new Set(courses)];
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
      if (item.row.type === '公办') bucket.pubSchools.add(item.row.schoolId);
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
        const aPub = a.row.type === '公办' ? 0 : 1;
        const cPub = c.row.type === '公办' ? 0 : 1;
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
        hasMath: MATH_COURSE_RE.test(course),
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
    publicCount: pool.filter((i) => i.row.type === '公办').length,
    privateCount: pool.filter((i) => i.row.type !== '公办').length,
    weightedRatePct: calcWeightedRate(pool).ratePct,
    eligibleParams,
  };
}

/** 考试结构杠杆分析：卷面总分与英语权重、专业课门数、是否考高数。 */
export function buildExamStructureStats(items: QueryItem[], locale: Locale = 'zh') {
  const en = locale === 'en';
  const score200 = items.filter((i) => i.row.examTotalScoreNum === 200);
  const score220to250 = items.filter(
    (i) => i.row.examTotalScoreNum != null && i.row.examTotalScoreNum >= 220 && i.row.examTotalScoreNum <= 250,
  );
  const score300plus = items.filter((i) => i.row.examTotalScoreNum != null && i.row.examTotalScoreNum >= 300);

  const oneCourse = items.filter((i) => i.courseCount === 1);
  const twoCourses = items.filter((i) => i.courseCount >= 2);

  const noMath = items.filter((i) => !i.hasMath);
  const withMath = items.filter((i) => i.hasMath);

  return {
    scoreTiers: [
      summarizeBucket(
        'score200',
        en ? '200 pts · English-Heavy' : '200 分 · 高英语权重',
        en ? 'English (100 pts) makes up 50%—strongly favors top English scorers' : '英语 100 分占 50%，英语优势考生显著占优',
        score200,
        { englishWeight: 'high' },
      ),
      summarizeBucket(
        'score250',
        en ? '220–250 pts · Balanced' : '220–250 分 · 均衡型',
        en ? 'English is 40%–45%—balanced between English and major exam' : '英语占 40%–45%，英语与专业课双科均衡发力',
        score220to250,
        { englishWeight: 'mid' },
      ),
      summarizeBucket(
        'score300',
        en ? '300–400 pts · Major-Led' : '300–400 分 · 专业课主导',
        en ? 'English is only 25%–33%—favors strong major-course candidates' : '英语仅占 25%–33%，适合专业课强、英语一般考生',
        score300plus,
        { englishWeight: 'low' },
      ),
    ],
    courseCountTiers: [
      summarizeBucket(
        'course1',
        en ? '1 Major Exam' : '1 门专业课',
        en ? 'Shorter prep scope—focus on one core textbook and problem set' : '备考战线短，集中突破单科核心教材与大题',
        oneCourse,
        { courseCount: '1' },
      ),
      summarizeBucket(
        'course2',
        en ? '2 Major Exams' : '2 门专业课',
        en ? 'Usually higher total score with greater weight on major subjects' : '通常总分更高，专业课分值权重更大',
        twoCourses,
        { courseCount: '2' },
      ),
    ],
    mathTiers: [
      summarizeBucket(
        'noMath',
        en ? 'No Advanced Math' : '不考高数',
        en ? 'Skips calculus/engineering math—focuses on theory or coding' : '避开高等数学/工程数学，聚焦专业理论或编程实务',
        noMath,
        { excludeMath: '1' },
      ),
      summarizeBucket(
        'withMath',
        en ? 'Includes Advanced Math' : '考高等数学',
        en ? 'Requires solid calculus calculation and written problem skills' : '需重点夯实微积分/高数计算与解答题基础',
        withMath,
        { course: '高等数学' },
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
  items: QueryItem[];
};

/** 竞争度 × 学费梯度画像（公办低学费冲刺 / 高性价比民办 / 宽松保底）。 */
export function buildTuitionCompetitionTiers(items: QueryItem[], locale: Locale = 'zh'): TuitionTierSummary[] {
  const en = locale === 'en';
  const summarize = (
    key: TuitionTierSummary['key'],
    title: string,
    subtitle: string,
    pool: QueryItem[],
    sorter: (a: QueryItem, b: QueryItem) => number,
  ): TuitionTierSummary => {
    const sorted = [...pool].sort(sorter);
    const tuitions = sorted.map((i) => i.row.tuitionNum).filter((n): n is number => typeof n === 'number' && n > 0);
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
      items: sorted,
    };
  };

  const publicPool = items.filter((i) => i.row.type === '公办');
  const valuePrivatePool = items.filter(
    (i) => i.row.type !== '公办' && i.row.tuitionNum != null && i.row.tuitionNum <= 20000,
  );
  const relaxedPool = items.filter((i) => i.row.planRatePct != null && i.row.planRatePct >= 65);

  return [
    summarize(
      'public',
      en ? 'Public Low-Tuition Reach' : '公办低学费冲刺',
      en ? 'Typically ¥4,000–5,850/yr—best value but sharpest competition' : '普通类学费多为 4,000–5,850 元/年，性价比最高但竞争最集中',
      publicPool,
      (a, b) => (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? 0) - (a.plan ?? 0),
    ),
    summarize(
      'valuePrivate',
      en ? 'Value Private (≤ ¥20k/yr)' : '高性价比民办（≤ 2.0 万元/年）',
      en ? 'Published private tuition ≤ ¥20,000/yr—balances budget and odds' : '已公布学费不超过 2 万元/年的民办选项，兼顾预算与上岸确定性',
      valuePrivatePool,
      (a, b) => (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (a.row.tuitionNum ?? 99999) - (b.row.tuitionNum ?? 99999),
    ),
    summarize(
      'relaxed',
      en ? 'Relaxed / Safety Net (Ratio ≥ 65%)' : '宽松 / 足额保底（报录比 ≥ 65%）',
      en ? 'Higher admission odds; ≥100% surplus programs often fill via floor pass' : '首轮报录比相对宽松，其中 ≥100% 报名不足计划更易过线录满',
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

/** 统计 2025 → 2026 扩招与缩招异动榜。 */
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
export function buildScopeVerificationList(allItems: QueryItem[], juniorMajor: string): {
  vague: QueryItem[];
  unavailable: QueryItem[];
} {
  const hasJunior = juniorMajor.trim().length >= 2;
  const vague: QueryItem[] = [];
  const unavailable: QueryItem[] = [];

  for (const item of allItems) {
    if (item.plan != null && item.plan <= 0) continue;
    if (hasJunior) {
      if (item.match !== 'no') continue;
      if (item.unmatchedKind === 'vague') vague.push(item);
      else if (item.unmatchedKind === 'unavailable') unavailable.push(item);
    } else {
      const kind = classifyUnmatchedScope(parseScope(item.row.scope));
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
  publicPlan: number;
  privatePlan: number;
  totalPlan: number;
  applicants: number | null;
  ratePct: number | null;
  provinceSharePct: number | null;
};

/**
 * 基于当前赛道的 2026 在招「院校 × 专业」历史序列回溯 2016—2026 计划演变。
 * 供「择校分析」与「政策与趋势」共享，不额外下载全量历史年份文件。
 */
export function buildTrackHistorySeries(
  items: QueryItem[],
  annual: Pick<AnnualRow, 'year' | 'planRegular' | 'planTotal'>[],
): TrackHistoryYearPoint[] {
  const years = annual.map((a) => a.year).sort((a, b) => a - b);
  const annualByYear = new Map(annual.map((a) => [a.year, a]));
  const acc = new Map<
    number,
    { pub: number; pri: number; app: number; hasApp: boolean; planWithApp: number }
  >();
  for (const y of years) {
    acc.set(y, { pub: 0, pri: 0, app: 0, hasApp: false, planWithApp: 0 });
  }

  for (const item of items) {
    const isPub = item.row.type === '公办';
    for (const pt of item.row.history ?? []) {
      const bucket = acc.get(pt.year);
      if (!bucket) continue;
      const val = pt.regular ?? pt.total ?? 0;
      if (val > 0) {
        if (isPub) bucket.pub += val;
        else bucket.pri += val;
      }
      if (typeof pt.applicants === 'number' && pt.applicants > 0) {
        bucket.app += pt.applicants;
        bucket.hasApp = true;
        if (val > 0) bucket.planWithApp += val;
      }
    }
  }

  return years.map((year) => {
    const b = acc.get(year)!;
    const totalPlan = b.pub + b.pri;
    const ann = annualByYear.get(year);
    const provReg = ann?.planRegular ?? ann?.planTotal ?? null;
    return {
      year,
      publicPlan: b.pub,
      privatePlan: b.pri,
      totalPlan,
      applicants: b.hasApp ? b.app : null,
      ratePct: b.hasApp && b.app > 0 && b.planWithApp > 0 ? Math.round((b.planWithApp / b.app) * 1000) / 10 : null,
      provinceSharePct: provReg && provReg > 0 && totalPlan > 0 ? Math.round((totalPlan / provReg) * 1000) / 10 : null,
    };
  });
}
