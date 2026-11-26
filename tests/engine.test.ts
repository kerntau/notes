import { describe, expect, it } from 'vitest';
import { executeQuery } from '../lib/bi/engine';
import type { AnalysisQuery } from '../lib/bi/types';

const plans = [
  { year: 2020, school: '甲大学', schoolId: 's1', major: '计算机科学与技术', majorId: 'm1', type: '公办', location: '武汉市', planCategory: '普通', planTotalNum: 10, planRegularNum: 10, planSpecialNum: null, planVeteranNum: null, planSkillNum: null, applicantsNum: null, admittedNum: null, tuitionNum: 5000 },
  { year: 2020, school: '甲大学', schoolId: 's1', major: '护理学', majorId: 'm2', type: '公办', location: '武汉市', planCategory: '普通', planTotalNum: 20, planRegularNum: 20, planSpecialNum: null, planVeteranNum: null, planSkillNum: null, applicantsNum: 100, admittedNum: 20, tuitionNum: null },
  { year: 2021, school: '甲大学', schoolId: 's1', major: '计算机科学与技术', majorId: 'm1', type: '公办', location: '武汉市', planCategory: '普通', planTotalNum: 30, planRegularNum: 30, planSpecialNum: null, planVeteranNum: null, planSkillNum: null, applicantsNum: 150, admittedNum: 30, tuitionNum: 5000 },
  { year: 2021, school: '甲大学', schoolId: 's1', major: '计算机科学与技术', majorId: 'm1', type: '公办', location: '武汉市', planCategory: '专项', planTotalNum: 5, planRegularNum: null, planSpecialNum: 5, planVeteranNum: null, planSkillNum: null, applicantsNum: null, admittedNum: null, tuitionNum: 5000 },
  { year: 2021, school: '乙学院', schoolId: 's2', major: '计算机科学与技术', majorId: 'm1', type: '民办', location: '武汉市', planCategory: '普通', planTotalNum: 40, planRegularNum: 40, planSpecialNum: null, planVeteranNum: null, planSkillNum: null, applicantsNum: 200, admittedNum: 40, tuitionNum: 20000 },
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

describe('BI 查询引擎', () => {
  it('缺失值不参与求和，也不按 0 计', () => {
    const rows = [
      { ...plans[0], planTotalNum: 10 },
      { ...plans[0], planTotalNum: null },
      { ...plans[0], planTotalNum: 5 },
    ];
    const r = executeQuery(rows, q({ dimensions: ['school'] }));
    expect(r.rows[0]['plans.planTotal']).toBe(15);
    expect(r.meta.metricCoverage['plans.planTotal']).toEqual({ have: 2, total: 3, ratio: 0.667 });

    const allNull = executeQuery([{ ...plans[0], planTotalNum: null }], q({ dimensions: ['school'] }));
    expect(allNull.rows[0]['plans.planTotal']).toBeNull();
    expect(allNull.meta.metricCoverage['plans.planTotal'].have).toBe(0);
  });

  it('2021 年按计划类别拆行时求和正确、专业数去重', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.majorCount' }, { id: 'plans.programCount' }],
      dimensions: ['year'],
    }));
    const y2021 = r.rows.find((x) => x.year === 2021)!;
    expect(y2021['plans.planTotal']).toBe(75);
    expect(y2021['plans.majorCount']).toBe(1);
    expect(y2021['plans.programCount']).toBe(2);
    expect(r.meta.metricCoverage['plans.planTotal'].ratio).toBe(1);
  });

  it('专业点均计划按业务键去重', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.avgPlanPerProgram' }],
      dimensions: ['year'],
    }));
    const y2021 = r.rows.find((x) => x.year === 2021)!;
    expect(y2021['plans.avgPlanPerProgram']).toBe(37.5);
  });

  it('均值分母只算有值行', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.tuitionAvg' }],
      dimensions: ['year'],
    }));
    const y2020 = r.rows.find((x) => x.year === 2020)!;
    expect(y2020['plans.tuitionAvg']).toBe(5000);
  });

  it('同比按年份计算，缺失上年返回 null', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.planYoY' }, { id: 'plans.planGrowth' }],
      dimensions: ['year'],
    }));
    const y2020 = r.rows.find((x) => x.year === 2020)!;
    const y2021 = r.rows.find((x) => x.year === 2021)!;
    expect(y2020['plans.planYoY']).toBeNull();
    expect(y2021['plans.planYoY']).toBe(45);
    expect(y2021['plans.planGrowth']).toBeCloseTo(150, 1);
  });

  it('同比多取的上一年只参与计算，不进入结果', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.planYoY' }],
      dimensions: ['year'],
      yearRange: [2021, 2021],
    }));
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].year).toBe(2021);
    expect(r.rows[0]['plans.planYoY']).toBe(45);
    expect(r.sourceRows).toBe(3);
    expect(r.groupCount).toBe(1);
  });

  it('院校属性筛选不放大计划数', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.schoolCount' }],
      dimensions: ['type'],
      filters: [{ field: 'type', op: 'in', values: ['公办'] }],
    }));
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]['plans.planTotal']).toBe(65);
    expect(r.rows[0]['plans.schoolCount']).toBe(1);
  });

  it('全空指标返回 null，覆盖率 0', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planSpecial' }],
      dimensions: ['school'],
      filters: [{ field: 'year', op: 'in', values: [2020] }],
    }));
    expect(r.rows[0]['plans.planSpecial']).toBeNull();
    expect(r.meta.metricCoverage['plans.planSpecial'].have).toBe(0);
  });

  it('TopN 与排序只影响返回行，不影响总数', () => {
    const r = executeQuery(plans, q({
      metrics: [{ id: 'plans.planTotal' }],
      dimensions: ['school'],
      sort: [{ by: 'plans.planTotal', dir: 'desc' }],
      limit: 1,
    }));
    expect(r.groupCount).toBe(2);
    expect(r.rowCount).toBe(1);
    expect(r.rows[0].school).toBe('甲大学');
  });
});
