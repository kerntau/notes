import { describe, expect, it } from 'vitest';
import {
  buildItems,
  cleanCourse,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  type PlanRow,
} from '@/lib/zsb/query';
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
    tuitionNum: 5200, scope: '520201护理、520202助产', examCourse1: '基础护理学200分/90分钟',
  },
  {
    year: 2026, school: '乙校', schoolId: 'sch_b', type: '民办', location: '荆州市',
    major: '计算机科学与技术', majorId: 'maj_cs', majorCategory: '工学',
    planTotalNum: 90, planRegularNum: 70, planVeteranNum: 0, applicantsNum: 140, planRatePct: 50,
    tuitionNum: 18000, scope: '计算机类', examCourse1: '高等数学',
  },
  {
    year: 2026, school: '丙校', schoolId: 'sch_c', type: '公办', location: '咸宁市',
    major: '学前教育', majorId: 'maj_xq', majorCategory: '教育学',
    planTotalNum: 60, planRegularNum: 50, planVeteranNum: 0,
    tuitionNum: 4000, scope: '可接受相近、相关的专科专业考生报名', examCourse1: '学前教育学',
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
    expect(a.match).toBe('yes');
    expect(b.match).toBe('no');
    expect(c.match).toBe('no');
  });

  it('支持教育部大类覆盖与实时分面计数', () => {
    expect(extractJuniorMajors(ROWS.filter((r) => r.year === 2026)).map((i) => i.name)).toContain('护理');
    const items = buildItems(ROWS, 2026, 'regular', '信息安全技术应用', VOC_INDEX);
    const res = runQuery(items, { ...INITIAL_FILTERS, juniorMajor: '信息安全技术应用' });
    expect(res.list).toHaveLength(1);
    expect(res.list[0].row.schoolId).toBe('sch_b');
    expect(res.matchCounts).toEqual({ yes: 0, category: 1, unrestricted: 0 });
  });
});
