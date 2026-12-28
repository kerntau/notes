import { describe, expect, it } from 'vitest';
import { chartChange, chartLayout, chartTimeline, chartTicks, linePath } from '@/components/ui/chart-options';
import { compareSchools, sharedMajors, summarizeAdmissions } from '@/lib/zsb/school-comparison';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildRateTiers,
  buildScopeVerificationList,
  buildTrackHistorySeries,
  buildTuitionCompetitionTiers,
  compareAnnualCosts,
} from '@/lib/zsb/analysis';
import { buildGuidanceMetrics, formatAnnualFee, formatNumber, formatPercent, getRateVisual, percentOf } from '@/lib/zsb/metrics';
import {
  buildItems,
  buildProvinceBenchmark,
  calcWeightedRate,
  isEligibleItem,
  isInScope,
  resolveScope,
  sharedPlanSearch,
  parsePlanYear,
  parseQueryFilters,
  cleanCourse,
  extractJuniorMajors,
  INITIAL_FILTERS,
  planSchoolOptions,
  runQuery,
  type PlanRow,
} from '@/lib/zsb/query';
import { availableSorts, comparisonMetric, groupSchools, planSummary, sortedPlans } from '@/lib/zsb/plan-list';
import { classifyUnmatchedScope, parseScope } from '@/lib/zsb/scope';
import { packPlans, unpackPlans } from '@/lib/zsb/plan-archive.mjs';
import { buildVocationalIndex } from '@/lib/zsb/vocational';
import { scoreSourceLabel, subjectLines } from '@/lib/zsb/score-lines';

const VOC_INDEX = buildVocationalIndex([
  { code: '510207', name: '信息安全技术应用', categoryCode: '51', category: '电子与信息大类', classCode: '5102', majorClass: '计算机类' },
  { code: '520201', name: '护理', categoryCode: '52', category: '医药卫生大类', classCode: '5202', majorClass: '护理类' },
]);

const ROWS: PlanRow[] = [
  {
    year: 2025, school: '甲校', schoolId: 'sch_a', type: '公办', location: '武汉市',
    major: '护理学', majorId: 'maj_hl', majorCategory: '医学',
    planTotalNum: 100, planRegularNum: 80, planVeteranNum: 10,
    tuitionNum: 5200, scope: '护理、助产', examCourse1: '《基础护理学》200分/90分钟',
  },
  {
    year: 2026, school: '甲校', schoolId: 'sch_a', type: '公办', location: '武汉市',
    major: '护理学', majorId: 'maj_hl', majorCategory: '医学',
    planTotalNum: 130, planRegularNum: 100, planVeteranNum: 20, applicantsNum: 400, planRatePct: 25,
    tuitionNum: null, scope: '520201护理、520202助产',
    examCourse1: '基础护理学200分/90分钟', examTotalScoreNum: 300, examStability: 'stable',
  },
  {
    year: 2026, school: '乙校', schoolId: 'sch_b', type: '民办', location: '荆州市',
    major: '计算机科学与技术', majorId: 'maj_cs', majorCategory: '工学',
    planTotalNum: 90, planRegularNum: 70, planVeteranNum: 0, applicantsNum: 140, planRatePct: 50,
    tuitionNum: 18000, scope: '计算机类',
    examCourse1: '高等数学', examCourse2: 'C语言程序设计', examTotalScoreNum: 250, examStability: 'course_changed',
  },
  {
    year: 2026, school: '丁校', schoolId: 'sch_d', type: '民办', location: '襄阳市',
    major: '软件工程', majorId: 'maj_se', majorCategory: '工学',
    planTotalNum: 120, planRegularNum: 100, planVeteranNum: 0, applicantsNum: 80, planRatePct: 125,
    tuitionNum: null, scope: '不限专业',
    examCourse1: 'C语言程序设计', examTotalScoreNum: 200, examStability: 'stable',
  },
  {
    year: 2026, school: '丙校', schoolId: 'sch_c', type: '公办', location: '咸宁市',
    major: '学前教育', majorId: 'maj_xq', majorCategory: '教育学',
    planTotalNum: 60, planRegularNum: 50, planVeteranNum: 0,
    tuitionNum: 4000, scope: '可接受相近、相关的专科专业考生报名', examCourse1: '学前教育学',
  },
  {
    year: 2026, school: '戊校', schoolId: 'sch_e', type: '民办', location: '黄石市',
    major: '市场营销', majorId: 'maj_mk', majorCategory: '管理学',
    planTotalNum: 40, planRegularNum: 30, planVeteranNum: 0,
    tuitionNum: 16000, scope: '未公布', examCourse1: '管理学',
  },
];

describe('zsb query engine', () => {
  it('从查可报带入分析的年份、专业和附加条件一致，翻页和局部视图不外传', () => {
    const prefs = { juniorMajor: '护理', year: 2026, track: 'regular', scope: 'all' } as const;
    const query = new URLSearchParams(sharedPlanSearch('?major=信息安全技术应用&year=2025&track=special&focus=maj_cs&school=sch_b&includeEmpty=1&page=3&view=schools', prefs));
    expect(Object.fromEntries(query)).toEqual({
      major: '信息安全技术应用', year: '2025', track: 'special', tab: 'matched',
      focus: 'maj_cs', school: 'sch_b', includeEmpty: '1',
    });
    expect(resolveScope('matched', '')).toBe('all');
    expect(resolveScope('', '护理', 'unrestricted')).toBe('unrestricted');
    const items = buildItems(ROWS, 2026, 'regular', '信息安全技术应用', VOC_INDEX);
    expect(items.filter((item) => isInScope(item, 'matched')).map((item) => item.row.major)).toEqual(['计算机科学与技术']);
    expect(items.filter((item) => isInScope(item, 'all'))).toHaveLength(2);
    expect(items.filter((item) => isInScope(item, 'unrestricted'))[0]?.row.schoolId).toBe('sch_d');
  });

  it('简章排除其他大类的计划只计入全部可报，不冒充专业对口或严格不限', () => {
    const [item] = buildItems([{ ...ROWS[1], scope: '除文化艺术大类外，不限专业' }], 2026, 'regular', '护理', VOC_INDEX);
    expect(isInScope(item, 'matched')).toBe(false);
    expect(isInScope(item, 'unrestricted')).toBe(false);
    expect(isInScope(item, 'all')).toBe(true);
  });

  it('按年解包后保留缺项、零和历史值，只按相邻年份计算同类别同比', () => {
    const rows = [{ ...ROWS[1], history: [
      { year: 2024, total: 98, regular: 63, special: 8 },
      { year: 2025, total: 100, regular: 80, special: null, veteran: 0 },
    ] }, ROWS[2]];
    const decoded = unpackPlans(packPlans(rows));
    expect(decoded).toStrictEqual(rows);
    expect(buildItems(decoded, 2026, 'regular', '')[0]).toMatchObject({ prevPlan: 80, yoyPct: 25 });
    expect(buildItems(decoded, 2026, 'veteran', '')[0]).toMatchObject({ prevPlan: 0, yoyPct: null });
    expect(buildItems(decoded, 2026, 'special', '')[0].prevPlan).toBeNull();
    expect(percentOf(NaN, 50)).toBeNull();
  });

  it('按本科专业统计院校和名额，切换办学性质时不混入其他可选专业', () => {
    const items = buildItems(ROWS, 2026, 'regular', '护理', VOC_INDEX);
    const matches = runQuery(items, INITIAL_FILTERS, 'maj_hl');
    expect(matches).toMatchObject({ schools: 1, seats: 100, unmatchedVague: [], unmatchedUnavailable: [] });
    expect(matches.diagnostics.publicSeats).toBe(100);
    const empty = runQuery(items, { ...INITIAL_FILTERS, schoolType: '民办' }, 'maj_hl');
    expect(empty).toMatchObject({ schools: 0, seats: 0, list: [] });
    expect(empty.majorPool.map((item) => item.row.major)).toEqual(['软件工程']);
    expect(empty.typeCounts.公办).toBe(1);
    expect(planSchoolOptions(items, INITIAL_FILTERS, 'maj_hl')).toEqual([{ id: 'sch_a', name: '甲校', count: 1 }]);
    expect(planSchoolOptions(items, INITIAL_FILTERS, 'maj_unlisted')).toEqual([]);
    expect(planSchoolOptions(items, INITIAL_FILTERS, 'maj_unlisted', matches.list[0].row))
      .toEqual([{ id: 'sch_a', name: '甲校', count: 0 }]);
  });

  it('学费按已公布金额排序，人数对照随考生类别切换，同校多专业一起汇总', () => {
    const rows = [...ROWS, { ...ROWS[2], school: '甲校', schoolId: 'sch_a', type: '公办', tuitionNum: 5200 }];
    const items = buildItems(rows, 2026, 'regular', '');
    const ordered = sortedPlans(items, 'tuition');
    expect(ordered.map((i) => i.row.tuitionNum)).toEqual([4000, 5200, 16000, 18000, null, null]);
    const schools = groupSchools(sortedPlans(items, 'plan'), 'plan');
    expect(schools[0]).toMatchObject({ title: '甲校', total: 170 });
    expect(schools[0].items).toHaveLength(2);
    expect(sortedPlans(items, 'tuition', 'regular', true).map((i) => i.row.tuitionNum)).toEqual([18000, 16000, 5200, 4000, null, null]);
    expect(groupSchools(items, 'plan', true).at(-1)?.title).toBe('甲校');
    const groupedRates = groupSchools(items, 'rate', true).map((row) => row.rate);
    expect(groupedRates).toEqual([...groupedRates].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)));
    expect(comparisonMetric('plan', 'regular', 2026).read(schools[0].items[0])).toBe(400);
    const [veteran] = buildItems(ROWS, 2026, 'veteran', '');
    expect(comparisonMetric('plan', 'veteran', 2026).read(veteran)).toBe(10);
    expect(planSummary([{ ...veteran, plan: null }], 0)).toBe('名额未公布');
    expect(planSummary([{ ...veteran, plan: 0 }], 0)).toBe('计划 0 人');
  });

  it('专项计划的排序与对照列都使用专项分数，屏蔽普通报名指标', () => {
    const items = buildItems([
      { ...ROWS[1], planSpecialNum: 10, minScoreNum: 100, specialMinScoreNum: 150 },
      { ...ROWS[2], planSpecialNum: 15, minScoreNum: 120, specialMinScoreNum: 90 },
    ], 2026, 'special', '');
    const sorts = availableSorts(items, 'special').map(({ value }) => value);
    expect(sorts).toContain('score');
    expect(sorts).not.toContain('applicants');
    expect(sorts).not.toContain('rate');
    const ordered = sortedPlans(items, 'score', 'special');
    expect(ordered.map(comparisonMetric('score', 'special', 2026).read)).toEqual([90, 150]);
  });

  it('退役和免试查询不套用英语与专业课筛选，跨年度不保留无资料的科目条件', () => {
    const query = { year: '2026', course: '高等数学', exactCourse: '1', courseCount: '2', englishWeight: 'low', onlyStable: '1', requireMath: '1' };
    for (const track of ['veteran', 'skill'] as const) {
      const filters = parseQueryFilters({ ...query, track }, INITIAL_FILTERS);
      expect(filters).toMatchObject({ courseQuery: '', exactCourse: false, courseCount: 'all', englishWeight: 'all', onlyStable: false, requireMath: false });
      const items = buildItems(ROWS, 2026, track, '');
      expect(items[1]).toMatchObject({ courses: [], englishWeightPct: null, hasMath: false });
      expect(runQuery(items, filters).diagnostics.topCourses).toEqual([]);
      expect(availableSorts(items, track).some((option) => option.value === 'score')).toBe(false);
    }
    const early = buildItems([{ ...ROWS[1], year: 2023, planSkillNum: 0 }], 2023, 'skill', '');
    expect(runQuery(early, { ...INITIAL_FILTERS, track: 'skill', onlyPositive: false }).list).toHaveLength(0);
    expect(parseQueryFilters({ ...query, track: 'special' }, INITIAL_FILTERS).courseQuery).toBe('高等数学');
    expect(parseQueryFilters({ ...query, year: '2021' }, INITIAL_FILTERS).courseQuery).toBe('');
  });

  it('按类别计算计划、同比、清洗科目并过滤不确定匹配', () => {
    expect(cleanCourse('《基础护理学》200分/90分钟')).toBe('基础护理学');
    expect(cleanCourse('专业综合（C语言、数据结构） 150分/120分钟')).toBe('专业综合（C语言、数据结构）');
    expect(cleanCourse('高级语言程序设计(C语言)（150分）')).toBe('高级语言程序设计（C语言）');
    expect(cleanCourse('专业综合（金融学概论）')).not.toBe(cleanCourse('专业综合（机械制图）'));
    const items = buildItems(ROWS, 2026, 'regular', '护理', VOC_INDEX);
    const a = items.find((i) => i.row.schoolId === 'sch_a')!;
    const b = items.find((i) => i.row.schoolId === 'sch_b')!;
    const c = items.find((i) => i.row.schoolId === 'sch_c')!;
    expect(a.plan).toBe(100);
    expect(a.prevPlan).toBe(80);
    expect(a.yoyPct).toBe(25);
    expect(a.primaryCourse).toBe('基础护理学');
    expect(a.englishWeightPct).toBe(33);
    expect(a.match).toBe('yes');
    expect(b.match).toBe('no');
    expect(c.match).toBe('no');
    expect(c.unmatchedKind).toBe('vague');
  });

  it('分值或编号不能代替专业课名称，缺失科目不参与无数学筛选', () => {
    const items = buildItems([{ ...ROWS[1], examCourse1: '计算机基础', examCourse2: '专业课2 100分/90分钟' }], 2026, 'regular', '');
    expect(items[0]).toMatchObject({ courses: ['计算机基础'], courseCount: 2 });
    expect(runQuery(items, { ...INITIAL_FILTERS, excludeMath: true }).list).toHaveLength(0);
    expect(buildExamStructureStats(items).mathTiers[0].schools).toBe(0);
  });

  it('支持教育部大类覆盖、模糊/未公布口径分流与实时诊断聚合', () => {
    expect(extractJuniorMajors(ROWS.filter((r) => r.year === 2026)).map((i) => i.name)).toContain('护理');
    expect(classifyUnmatchedScope(parseScope('相同或相近专业'))).toBe('vague');
    expect(classifyUnmatchedScope(parseScope('未公布'))).toBe('unavailable');

    const items = buildItems(ROWS, 2026, 'regular', '信息安全技术应用', VOC_INDEX);
    const res = runQuery(items, { ...INITIAL_FILTERS, juniorMajor: '信息安全技术应用' });
    expect(res.list.map((i) => i.row.schoolId)).toEqual(['sch_b', 'sch_d']);
    expect(res.matchCounts).toEqual({ yes: 0, category: 1, unrestricted: 1, exception: 0 });
    expect(res.unmatchedVague.map((i) => i.row.schoolId)).toEqual(['sch_c']);
    expect(res.unmatchedUnavailable.map((i) => i.row.schoolId)).toEqual(['sch_e']);
    expect(res.diagnostics.publicSeatSharePct).toBe(0);
    expect(res.diagnostics.topCourses[0]).toMatchObject({ course: 'C语言程序设计', schools: 2 });
  });

  it('校验地址参数并区分沿用偏好和明确清除专业', () => {
    const prefs = { juniorMajor: '护理', track: 'skill' as const };
    expect(parsePlanYear('2024')).toBe(2024);
    expect(parsePlanYear('2023.5')).toBe(2026);
    expect(parsePlanYear(2027)).toBe(2026);
    expect(parseQueryFilters({}, prefs)).toMatchObject(prefs);
    expect(parseQueryFilters({
      track: 'bad', type: '未知', maxTuition: '-1', courseCount: '3', allMajors: '1', keyword: '甲校', includeEmpty: '1',
    }, prefs)).toMatchObject({
      juniorMajor: '', track: 'regular', schoolType: 'all', maxTuition: null, courseCount: 'all', keyword: '甲校', onlyPositive: false,
    });
  });

  it('同一专业按院校统计，每个备选条件只放宽自身，保留科目与其余限制', () => {
    const base = ROWS[1];
    const items = buildItems([
      base,
      { ...base, schoolId: 'sch_b', type: '民办' },
      { ...base, schoolId: 'sch_c', location: '黄石市' },
      { ...base, schoolId: 'sch_d', type: '民办', location: '荆州市' },
      { ...base, schoolId: 'sch_e', scope: '不限专业' },
      { ...base, schoolId: 'sch_f', scope: '未公布' },
      { ...base, schoolId: 'sch_g', examCourse1: '管理学' },
    ], 2026, 'regular', '护理', VOC_INDEX);
    const result = runQuery(items, {
      ...INITIAL_FILTERS, juniorMajor: '护理', matchLevels: ['yes'],
      schoolType: '公办', city: '武汉市', courseQuery: '护理',
    });
    expect(result).toMatchObject({
      schools: 1, seats: 100,
      typeCounts: { all: 2, 公办: 1, 民办: 1 },
      matchCounts: { yes: 1, unrestricted: 1 },
      categories: [{ name: '医学', count: 1 }],
    });
    expect(result.cities.map((city) => city.name).sort()).toEqual(['武汉市', '黄石市']);
    expect(result.unmatchedUnavailable.map((i) => i.row.schoolId)).toEqual(['sch_f']);
  });

  it('数学分析和高等代数不能归到不含数学的计划', () => {
    const items = buildItems([
      { ...ROWS[1], examCourse1: '数学分析 150分/90分钟' },
      { ...ROWS[2], examCourse1: '高等代数' },
      { ...ROWS[3], examCourse1: '分析化学' },
    ], 2026, 'regular', '');
    const noMath = runQuery(items, { ...INITIAL_FILTERS, excludeMath: true });
    expect(noMath.list.map((i) => i.primaryCourse)).toEqual(['分析化学']);
    expect(runQuery(items, { ...INITIAL_FILTERS, requireMath: true }).schools).toBe(2);
  });

  it('没有对应类别计划的专业不计入可报与待核实名单，省基准独立于专科匹配', () => {
    const rows = [...ROWS, { ...ROWS[4], schoolId: 'sch_f', planVeteranNum: null }];
    const items = buildItems(rows, 2026, 'veteran', '护理', VOC_INDEX);
    expect(items.filter(isEligibleItem).map((i) => i.row.schoolId)).toEqual(['sch_a']);
    expect(buildScopeVerificationList(items, '护理')).toEqual({ vague: [], unavailable: [] });
    expect(buildScopeVerificationList(buildItems(ROWS, 2026, 'regular', '护理', VOC_INDEX), '护理', '民办').vague).toEqual([]);
    expect(buildProvinceBenchmark(items)).toMatchObject({ publicSharePct: 100, overallRatePct: 25, privateRatePct: null });
    const regular = buildItems(ROWS, 2026, 'regular', '护理', VOC_INDEX);
    expect(buildProvinceBenchmark(regular).overallRatePct).toBe(43.5);
  });

  it('同考科目精确匹配，分析分组与查可报筛选返回相同数量', () => {
    const rows = [
      ...ROWS,
      { ...ROWS[5], schoolId: 'sch_f', examCourse1: '管理学原理', examTotalScoreNum: 220, type: '独立学院' },
      { ...ROWS[5], schoolId: 'sch_g', examCourse1: null, tuitionNum: 0 },
    ];
    const items = buildItems(rows, 2026, 'regular', '', VOC_INDEX);
    const select = (params: Record<string, string>) => runQuery(items, parseQueryFilters(params, INITIAL_FILTERS)).list;
    expect(select({ course: '管理学', exactCourse: '1' }).map((i) => i.row.schoolId)).toEqual(['sch_e']);
    expect(select({ course: '管理学' }).map((i) => i.row.schoolId)).toContain('sch_f');
    const { scoreTiers, mathTiers } = buildExamStructureStats(items);
    for (const group of [...scoreTiers, ...mathTiers]) {
      expect(select(group.eligibleParams)).toHaveLength(group.count);
    }
    expect(select({ englishWeight: 'high' })).toHaveLength(2);
    expect(select({ excludeMath: '1' })).toHaveLength(5);
    expect(select({ tier: 'valuePrivate' })).toHaveLength(3);
    expect(select({ tier: 'relaxed' })).toHaveLength(1);
  });

  it('学费筛选保留公办标准学费且不误杀，并支持科目门数/英语权重/稳定性筛选', () => {
    const items = buildItems(ROWS, 2026, 'regular', '', VOC_INDEX);
    const tuition6k = runQuery(items, { ...INITIAL_FILTERS, maxTuition: 6000 });
    expect(tuition6k.list.map((i) => i.row.schoolId)).toEqual(['sch_a', 'sch_c']);

    const priced = parseQueryFilters({ maxTuition: '6000', priced: '1' }, INITIAL_FILTERS);
    expect(runQuery(items, priced).list.map((i) => i.row.schoolId)).toEqual(['sch_c']);

    const oneCourseStableHighEng = runQuery(items, {
      ...INITIAL_FILTERS,
      courseCount: '1',
      englishWeight: 'high',
      onlyStable: true,
    });
    expect(oneCourseStableHighEng.list.map((i) => i.row.schoolId)).toEqual(['sch_d']);

    const midEng = runQuery(items, { ...INITIAL_FILTERS, englishWeight: 'mid' });
    expect(midEng.list.map((i) => i.row.schoolId)).toEqual(['sch_b']);
  });
});

describe('zsb analysis & metrics', () => {
  it('折线断年不相连，量程覆盖超过百分之百的比值，堆积柱按逐年合计绘制', () => {
    expect(linePath([1, 0, null, 4], (i) => i, (n) => n)).toBe('M0 1L1 0M3 4');
    expect(chartTicks(136.8, '%', 150).at(-1)?.value).toBeGreaterThanOrEqual(136.8);
    const frame = chartLayout({
      xData: [2024, 2025, 2026], width: 296, height: 172, unit: '人', marks: [],
      series: [
        { name: '公办', type: 'bar', stack: 's', data: [10, 20, null], color: '#087363' },
        { name: '民办', type: 'bar', stack: 's', data: [5, 28, 15], color: '#658fc9' },
      ],
    });
    expect(frame.ticks.at(-1)?.value).toBeGreaterThanOrEqual(48);
    expect(frame.segments.filter((s) => s.index === 1).map((s) => s.top)).toEqual([frame.y(20), frame.y(48)]);
    expect(frame.segments.filter((s) => s.index === 2)).toHaveLength(1);
  });

  it('历年图按自然年留出断点，零名额与未公布保持区别', () => {
    const series = [{ name: '计划', data: [80, 0] }, { name: '报名', data: [null, 60] }];
    expect(chartTimeline({ xData: [2023, 2025], series })).toEqual({
      xData: [2023, 2024, 2025],
      series: [{ name: '计划', data: [80, null, 0] }, { name: '报名', data: [null, null, 60] }],
    });
    expect(chartChange(65.2, 58.2, '%')).toBe('+7.0 个百分点');
    expect(chartChange(0, 80, '人')).toBe('−100.0%');
    expect(chartChange(20, 0, '人')).toBeNull();
    expect(chartChange(null, 80, '人')).toBeNull();
  });

  it('全校对比保留未分到专业的名额，跨年与分专业不混入校级汇总', () => {
    const school = {
      id: 'sch_a', lastYear: 2026, planByYear: { 2026: 150 },
      latestPlanRegular: 110, latestApplicantsRegular: 500, latestPlanRate: 22,
    };
    const items = buildItems(ROWS, 2026, 'all', '');
    expect(compareSchools(items, [school], 2026, '')[0]).toMatchObject({
      total: 150, regular: 110, applicants: 500, ratePct: 22,
    });
    expect(compareSchools(items, [school], 2026, 'maj_hl')[0]).toMatchObject({
      total: 130, regular: 100, applicants: 400, ratePct: 25, examTotal: 300, admitted: null,
    });
    const previous = buildItems(ROWS, 2025, 'all', '');
    expect(compareSchools(previous, [school], 2025, '')[0]).toMatchObject({
      total: 100, regular: 80, applicants: null, ratePct: null,
    });
  });

  it('只按有计划和报名的专业计算加权比，共同开设的专业排在前面', () => {
    const rows = [ROWS[1], ROWS[2], { ...ROWS[4], schoolId: 'sch_b' }, { ...ROWS[1], schoolId: 'sch_b' }];
    const items = buildItems(rows, 2026, 'all', '');
    expect(sharedMajors(items, ['sch_a', 'sch_b'])[0]).toEqual({ value: 'maj_hl', label: '护理学', count: 2 });
    expect(summarizeAdmissions(items)).toMatchObject({
      total: 410, regular: 320, applicants: 940, sample: 3, partial: true, ratePct: 28.7,
    });
  });

  it('区分计划报名比与实际录取率，保留零值并标明数据缺失', () => {
    expect(formatNumber(45129)).toBe('45,129');
    expect(formatNumber(135.25)).toBe('135.25');
    expect(formatAnnualFee([4000, 4000])).toBe('4,000 元/年');
    expect(formatAnnualFee([4000, 5200])).toBe('4,000–5,200 元/年');
    expect(formatAnnualFee(null)).toBeNull();
    expect(formatPercent(percentOf(45129, 69165))).toBe('65.2%');
    expect(formatPercent(percentOf(42945, 97500))).toBe('44.0%');
    expect(formatPercent(percentOf(null, 75020))).toBe('—');
    expect(formatPercent(percentOf(12, 0))).toBe('—');
    expect(formatPercent(percentOf(0, 12))).toBe('0.0%');
  });

  it('统一报录比四梯队色阶与动态指标生成', () => {
    expect(getRateVisual(null).level).toBe('none');
    expect(getRateVisual(25).level).toBe('tight');
    expect(getRateVisual(45).level).toBe('moderate');
    expect(getRateVisual(75).level).toBe('relaxed');
    expect(getRateVisual(100)).toMatchObject({ level: 'surplus', label: '计划与报名持平' });
    expect(getRateVisual(125)).toMatchObject({ level: 'surplus', label: '计划多于报名' });

    const metrics = buildGuidanceMetrics({ year: 2026, publicSharePct: 19.3, applicantsTotal: 75020, suppPlan: 4925 });
    expect(metrics['公办格局'].value).toBe('19.3%');
    expect(metrics['总量走势'].value).toBe('7.50万');
    expect(metrics['补录机会'].value).toBe('4,925');
  });

  it('类别启用前的预留零值不计同比，启用后已列的零名额予以保留', () => {
    const history = [
      { year: 2023, regular: 35, total: 35, skill: 0 },
      { year: 2024, regular: 25, total: 40, skill: 15 },
      { year: 2025, regular: 30, total: 30, skill: 0 },
    ];
    const row = { ...ROWS[1], year: 2024, history, planSkillNum: 15 };
    const items = buildItems([row], 2024, 'skill', '');
    expect(items[0]).toMatchObject({ plan: 15, prevPlan: null, yoyPct: null });
    const previous = { ...row, year: 2023, planSkillNum: 0 };
    expect(buildItems([previous, row], 2024, 'skill', '')[0].prevPlan).toBeNull();
    const years = history.map(({ year, regular, total }) => ({ year, planRegular: regular, planTotal: total }));
    expect(buildTrackHistorySeries(items, years, 'skill').map((item) => item.totalPlan)).toEqual([null, 15, 0]);
  });

  it('历史计划按类别拆分，普通网报仅统计有普通计划的同一组专业', () => {
    const items = buildItems([
      { ...ROWS[1], history: [{ year: 2026, regular: 100, total: 130, veteran: 20, applicants: 400 }] },
      { ...ROWS[2], planRegularNum: null, history: [{ year: 2026, regular: null, total: 90, veteran: 0, applicants: 140 }] },
    ], 2026, 'all', '');
    const annual = [{ year: 2026, planRegular: 200, planVeteran: 50, planTotal: 500 }];
    expect(calcWeightedRate(items)).toEqual({ ratePct: 25, sampleRows: 1, planSum: 100, applicantsSum: 400 });
    expect(buildTrackHistorySeries(items, annual)[0]).toMatchObject({
      totalPlan: 100, privatePlan: null, ratePct: 25, applicants: 400, provinceSharePct: 50,
    });
    expect(buildTrackHistorySeries(items, annual, 'veteran')[0]).toMatchObject({
      totalPlan: 20, privatePlan: 0, applicants: null, ratePct: null, provinceSharePct: 40,
    });
    expect(buildTrackHistorySeries(items, annual, 'all')[0].totalPlan).toBe(220);
    expect(buildTrackHistorySeries(items, annual, 'special')[0].totalPlan).toBeNull();
  });

  it('学费与住宿费均公布时才估算年度合计', () => {
    const items = buildItems([...ROWS, { ...ROWS[2], schoolId: 'sch_f', schoolDormFeeRange: [800, 1200] }], 2026, 'regular', '');
    const value = buildTuitionCompetitionTiers(items).find((tier) => tier.key === 'valuePrivate');
    expect(value).toMatchObject({ estimatedTotalCostRange: [18800, 19200], dormCoveredSchools: 1 });
    expect(compareAnnualCosts(items, true, 19000).list).toHaveLength(0);
    expect(compareAnnualCosts(items, true, 19200).list.map(({ amount }) => amount)).toEqual([19200]);
    const historical = buildItems([{ ...ROWS[2], year: 2024, schoolDormFeeRange: [800, 1200] }], 2024, 'regular', '');
    expect(compareAnnualCosts(historical, true, null)).toMatchObject({ known: 0, missing: 1, complete: 0 });
  });

  it('按专业对比单科线不借用其他年度、其他专业的满分和最低录取分', () => {
    const school = {
      school: '甲校', schoolId: 'sch_a', badge: null, type: '公办', location: '武汉市',
      totalScoreText: '200 / 300 分', singleCourseLine: '英语 30 分', minScoreRange: null, sourceUrl: null,
    };
    const plans = [
      { ...ROWS[1], examLine: '护理学 60 分', minScoreNum: 120.5 },
      { ...ROWS[1], majorId: 'maj_x', examTotalScoreNum: 200 },
      { ...ROWS[0], examTotalScoreNum: 100 },
    ];
    expect(subjectLines([school], plans, 'maj_hl')[0]).toMatchObject({
      totalScoreText: '300 分', singleCourseLine: '护理学 60 分', minScoreRange: [120.5, 120.5],
    });
    expect(subjectLines([school], plans, 'maj_x')[0]).toMatchObject({ singleCourseLine: '该专业未列明', minScoreRange: null });
    expect(scoreSourceLabel('https://zsb.xdf.cn/')).toBe('转载');
  });

  it('正确计算梯队分布、同考科目最大公约数、考试结构与学费梯度', () => {
    const items = buildItems(ROWS, 2026, 'regular', '', VOC_INDEX);
    const tiers = buildRateTiers(items);
    expect(tiers.find((t) => t.level === 'tight')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'moderate')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'surplus')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'none')?.count).toBe(2);
    for (const tier of tiers) {
      const filters = parseQueryFilters({ rateBand: tier.level, includeEmpty: '1' }, INITIAL_FILTERS);
      expect(runQuery(items, filters).list).toHaveLength(tier.count);
    }
    expect(parseQueryFilters({ track: 'special', rateBand: 'tight', tier: 'relaxed' }, INITIAL_FILTERS))
      .toMatchObject({ rateBand: 'all', tier: 'all' });

    const clusters = buildCourseClusters(items);
    expect(clusters[0].course).toBe('C语言程序设计');
    expect(clusters[0].schools).toBe(2);
    expect(clusters[0].seats).toBe(170);

    const structure = buildExamStructureStats(items);
    expect(structure.scoreTiers.find((s) => s.key === 'score200')?.count).toBe(1);
    expect(structure.scoreTiers.find((s) => s.key === 'score250')?.count).toBe(1);
    expect(structure.scoreTiers.find((s) => s.key === 'score300')?.count).toBe(1);
    expect(structure.mathTiers.find((s) => s.key === 'noMath')?.count).toBe(4);

    const tuitionTiers = buildTuitionCompetitionTiers(items);
    expect(tuitionTiers.find((t) => t.key === 'public')?.schools).toBe(2);
    expect(tuitionTiers.find((t) => t.key === 'valuePrivate')?.schools).toBe(2);
    expect(tuitionTiers.find((t) => t.key === 'relaxed')?.surplusCount).toBe(1);

    const verify = buildScopeVerificationList(items, '');
    expect(verify.vague.map((i) => i.row.schoolId)).toEqual(['sch_c']);
    expect(verify.unavailable.map((i) => i.row.schoolId)).toEqual(['sch_e']);
  });
});
