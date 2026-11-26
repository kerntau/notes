import { describe, expect, it } from 'vitest';
import { executeQuery } from '../lib/bi/engine';
import type { AnalysisQuery } from '../lib/bi/types';

const plans = [
  { year: 2020, school: '甲大学', schoolId: 's1', major: '计算机', majorId: 'm1', type: '公办', planCategory: '普通', planTotalNum: 10, planRegularNum: 10, applicantsNum: 100, admittedNum: 20, tuitionNum: 5000 },
  { year: 2020, school: '甲大学', schoolId: 's1', major: '护理', majorId: 'm2', type: '公办', planCategory: '普通', planTotalNum: 20, planRegularNum: 20, applicantsNum: 200, admittedNum: null, tuitionNum: 8000 },
  { year: 2021, school: '甲大学', schoolId: 's1', major: '计算机', majorId: 'm1', type: '公办', planCategory: '普通', planTotalNum: 30, planRegularNum: 30, applicantsNum: 150, admittedNum: 30, tuitionNum: 5000 },
  { year: 2021, school: '甲大学', schoolId: 's1', major: '计算机', majorId: 'm1', type: '公办', planCategory: '专项', planTotalNum: 5, planRegularNum: null, applicantsNum: null, admittedNum: null, tuitionNum: 5000 },
  { year: 2021, school: '乙学院', schoolId: 's2', major: '计算机', majorId: 'm1', type: '民办', planCategory: '普通', planTotalNum: 40, planRegularNum: 40, applicantsNum: 200, admittedNum: 40, tuitionNum: 20000 },
];

const q = (overrides: Partial<AnalysisQuery>): AnalysisQuery => ({
  dataset: 'plans',
  metrics: [{ id: 'plans.planTotal' }],
  dimensions: ['year'],
  filters: [],
  yearRange: [2020, 2021],
  limit: null,
  ...overrides,
});

describe('审查修复回归', () => {
  it('比例指标按同一行配对分子分母', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.admitRateCalc' }],
      dimensions: ['year'],
    }));
    expect(r.rows[0]['plans.admitRateCalc']).toBe(20);
    expect(r.meta.metricCoverage['plans.admitRateCalc']).toMatchObject({ have: 3, total: 5 });
  });

  it('聚合方式覆盖按 slot.agg 计算', () => {
    const mean = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal', agg: 'mean' }],
      dimensions: ['year'],
    }));
    expect(mean.rows.find((r) => r.year === 2021)!['plans.planTotal']).toBe(25);

    const max = executeQuery(plans, q({
      metrics: [{ id: 'plans.tuitionAvg', agg: 'max' }],
      dimensions: ['year'],
    }));
    expect(max.rows.find((r) => r.year === 2021)!['plans.tuitionAvg']).toBe(20000);
  });

  it('同比指标在无年份维度时返回结果行而非空表', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planYoY' }],
      dimensions: ['school'],
      yearRange: [2020, 2021],
    }));
    expect(r.rows).toHaveLength(2);
    expect(r.rows.every((x) => x['plans.planYoY'] === null)).toBe(true);
    expect(r.sourceRows).toBe(5);
  });

  it('同比指标覆盖率为可计算年份比例', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.planYoY' }],
      dimensions: ['year'],
    }));
    expect(r.meta.metricCoverage['plans.planYoY']).toMatchObject({ have: 1, total: 2 });
    expect(r.meta.missingRows).toBe(0);
  });

  it('文本型非空指标全空返回 null 且覆盖率为 0', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.withExam' }],
      dimensions: ['year'],
    }));
    expect(r.rows.every((x) => x['plans.withExam'] === null)).toBe(true);
    expect(r.meta.metricCoverage['plans.withExam'].have).toBe(0);
  });

  it('指标不属于数据集时直接报错', () => {
    expect(() => executeQuery(plans, q({ metrics: [{ id: 'annual.planTotal' }] }))).toThrow(/不属于数据集/);
  });
});
