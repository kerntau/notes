import { describe, expect, it } from 'vitest';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildRateTiers,
  buildScopeVerificationList,
  buildTuitionCompetitionTiers,
} from '@/lib/zsb/analysis';
import { buildGuidanceMetrics, getRateVisual } from '@/lib/zsb/metrics';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import {
  buildItems,
  cleanCourse,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  type PlanRow,
} from '@/lib/zsb/query';
import { classifyUnmatchedScope, parseScope } from '@/lib/zsb/scope';
import { buildVocationalIndex } from '@/lib/zsb/vocational';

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
  it('按类别计算计划、同比、清洗科目并过滤不确定匹配', () => {
    expect(cleanCourse('《基础护理学》200分/90分钟')).toBe('基础护理学');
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

  it('支持教育部大类覆盖、模糊/未公布口径分流与实时诊断聚合', () => {
    expect(extractJuniorMajors(ROWS.filter((r) => r.year === 2026)).map((i) => i.name)).toContain('护理');
    expect(classifyUnmatchedScope(parseScope('相同或相近专业'))).toBe('vague');
    expect(classifyUnmatchedScope(parseScope('未公布'))).toBe('unavailable');

    const items = buildItems(ROWS, 2026, 'regular', '信息安全技术应用', VOC_INDEX);
    const res = runQuery(items, { ...INITIAL_FILTERS, juniorMajor: '信息安全技术应用' });
    expect(res.list.map((i) => i.row.schoolId)).toEqual(['sch_b', 'sch_d']);
    expect(res.matchCounts).toEqual({ yes: 0, category: 1, unrestricted: 1 });
    expect(res.unmatchedVague.map((i) => i.row.schoolId)).toEqual(['sch_c']);
    expect(res.unmatchedUnavailable.map((i) => i.row.schoolId)).toEqual(['sch_e']);
    expect(res.diagnostics.publicSeatSharePct).toBe(0);
    expect(res.diagnostics.topCourses[0]).toMatchObject({ course: 'C语言程序设计', schools: 2 });
  });

  it('学费筛选保留公办标准学费且不误杀，并支持科目门数/英语权重/稳定性筛选', () => {
    const items = buildItems(ROWS, 2026, 'regular', '', VOC_INDEX);
    const tuition6k = runQuery(items, { ...INITIAL_FILTERS, maxTuition: 6000 });
    expect(tuition6k.list.map((i) => i.row.schoolId)).toEqual(['sch_a', 'sch_c']);

    const oneCourseStableHighEng = runQuery(items, {
      ...INITIAL_FILTERS,
      courseCount: '1',
      englishWeight: 'high',
      onlyStable: true,
    });
    expect(oneCourseStableHighEng.list.map((i) => i.row.schoolId)).toEqual(['sch_d']);

    const midEng = runQuery(items, { ...INITIAL_FILTERS, englishWeight: 'mid' });
    expect(midEng.list.map((i) => i.row.schoolId)).toEqual(['sch_b']);

    // 专业课与关键词过滤兼容空白差异与专业代码检索
    const rowsWithSpacedCourse: PlanRow[] = [
      { ...ROWS[3], code: '080902', examCourse1: '《C 语言程序设计》' },
    ];
    const spacedItems = buildItems(rowsWithSpacedCourse, 2026, 'regular', '', VOC_INDEX);
    expect(runQuery(spacedItems, { ...INITIAL_FILTERS, courseQuery: 'c语言' }).list).toHaveLength(1);
    expect(runQuery(spacedItems, { ...INITIAL_FILTERS, keyword: '080902' }).list).toHaveLength(1);
  });
});

describe('zsb analysis & metrics', () => {
  it('统一报录比四梯队色阶与动态指标生成', () => {
    expect(getRateVisual(null).level).toBe('none');
    expect(getRateVisual(25).level).toBe('tight');
    expect(getRateVisual(45).level).toBe('moderate');
    expect(getRateVisual(75).level).toBe('relaxed');
    expect(getRateVisual(125).level).toBe('surplus');

    const metrics = buildGuidanceMetrics({ year: 2026, publicSharePct: 19.3, applicantsTotal: 75020, suppPlan: 4925 });
    expect(metrics['公办格局'].value).toBe('19.3%');
    expect(metrics['总量走势'].value).toBe('7.50万');
    expect(metrics['补录机会'].value).toBe('4,925');
  });

  it('正确计算梯队分布、同考科目最大公约数、考试结构与学费梯度', () => {
    const items = buildItems(ROWS, 2026, 'regular', '', VOC_INDEX);
    const tiers = buildRateTiers(items);
    expect(tiers.find((t) => t.level === 'tight')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'moderate')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'surplus')?.count).toBe(1);
    expect(tiers.find((t) => t.level === 'none')?.count).toBe(2);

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

  it('支持拼音首字母、全拼与中文跳字容错检索', () => {
    const py = { py: 'hubeishifandaxue', pyInit: 'hbsfdx' };
    expect(scoreFuzzyMatch('hbsf', '湖北师范大学', [], py)).toBeGreaterThan(60);
    expect(scoreFuzzyMatch('hubeishifan', '湖北师范大学', [], py)).toBeGreaterThan(50);
    expect(scoreFuzzyMatch('湖师大', '湖北师范大学', [], py)).toBeGreaterThan(30);
    expect(scoreFuzzyMatch('zzzz', '湖北师范大学', [], py)).toBe(0);
  });
});
