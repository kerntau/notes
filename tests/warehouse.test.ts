import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { executeQuery } from '../lib/bi/engine';
import { buildChartOption } from '../lib/charts/options';

const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data/v1', rel), 'utf8'));
const manifests = read('manifest.json') as { years: { major: number[]; exam: number[] } };
const plans = manifests.years.major.flatMap((y: number) => read(`plans/${y}.json`));
const exams = manifests.years.exam.flatMap((y: number) => read(`exams/${y}.json`));
const annual = read('annual.json');

const base = {
  dataset: 'plans' as const,
  metrics: [{ id: 'plans.planTotal' }],
  dimensions: ['year'],
  filters: [],
  yearRange: [2016, 2026] as [number, number],
  limit: null,
};

describe('发布层数据一致性', () => {
  it('2021 年拆行后计划合计与年度总表一致', () => {
    const r = executeQuery(plans, {
      ...base,
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.majorCount' }, { id: 'plans.programCount' }],
      yearRange: [2021, 2021],
    });
    expect(r.rows[0]['plans.planTotal']).toBe(41370);
    expect(r.rows[0]['plans.majorCount']).toBe(133);
    expect(r.rows[0]['plans.programCount']).toBe(698);
  });

  it('年度录取率按同一年配对重算', () => {
    const r = executeQuery(annual, {
      dataset: 'annual',
      metrics: [{ id: 'annual.admitRateCalc' }],
      dimensions: [],
      filters: [],
      yearRange: [2016, 2026],
      limit: null,
    });
    expect(r.rows[0]['annual.admitRateCalc']).toBeCloseTo(54.1, 1);
  });

  it('年度总表 2026 计划总数为 52,043', () => {
    const r = executeQuery(annual, {
      dataset: 'annual',
      metrics: [{ id: 'annual.planTotal' }],
      dimensions: ['year'],
      filters: [],
      yearRange: [2026, 2026],
      limit: null,
    });
    expect(r.rows[0]['annual.planTotal']).toBe(52043);
  });

  it('考试科目与招生计划按业务键 100% 匹配', () => {
    const planKeys = new Set(plans.map((r: any) => `${r.year}|${r.schoolId}|${r.major}`));
    const missing = exams.filter((r: any) => !planKeys.has(`${r.year}|${r.schoolId}|${r.major}`));
    expect(missing).toHaveLength(0);
  });

  it('计划可按已关联的考试科目分组，且覆盖率可核对', () => {
    const r = executeQuery(plans, {
      dataset: 'plans',
      metrics: [{ id: 'plans.planTotal' }, { id: 'plans.withExam' }],
      dimensions: ['publicCourse'],
      filters: [],
      yearRange: [2022, 2026],
      sort: [{ by: 'plans.planTotal', dir: 'desc' }],
      limit: 5,
    });
    expect(r.rows.length).toBeGreaterThan(0);
    expect(r.meta.metricCoverage['plans.withExam'].have).toBe(2761);
    expect(r.rows[0].publicCourse).toBeTruthy();
  });

  it('文本型非空指标可正确计数', () => {
    const r = executeQuery(exams, {
      dataset: 'exams',
      metrics: [{ id: 'exams.withBooks' }, { id: 'exams.withLine' }],
      dimensions: ['year'],
      filters: [],
      yearRange: [2022, 2026],
      limit: null,
    });
    expect(r.meta.metricCoverage['exams.withBooks'].have).toBeGreaterThan(0);
    expect(r.meta.metricCoverage['exams.withLine'].have).toBeGreaterThan(0);
  });

  it('专业目录关键词搜索可命中 searchText', () => {
    const majors = read('majors.json');
    const r = executeQuery(majors, {
      dataset: 'majors',
      metrics: [{ id: 'majors.majorCount' }],
      dimensions: ['major'],
      filters: [{ field: 'searchText', op: 'contains', values: ['护理'] }],
      yearRange: null,
      limit: 10,
    });
    expect(r.rows.length).toBeGreaterThan(0);
  });

  it('箱线图分布按第一维聚合，可渲染多级分组结果', () => {
    const r = executeQuery(plans, {
      dataset: 'plans',
      metrics: [{ id: 'plans.planTotal' }],
      dimensions: ['year', 'type'],
      filters: [],
      yearRange: [2026, 2026],
      limit: null,
      distributionFor: 'plans.planTotal',
    });
    expect(Object.keys(r.distributions ?? {})).toEqual(['2026']);
    const b = buildChartOption('boxplot', r);
    expect((b.option as any).series[0].data).toHaveLength(1);
  });

  it('2021 年计划类别拆分后业务键唯一', () => {
    const keys = new Set(plans.map((r: any) => `${r.year}|${r.schoolId}|${r.major}|${r.planCategory}`));
    expect(keys.size).toBe(plans.length);
  });

  it('跨数据集关联考试科目不改变计划合计', () => {
    const withExam = plans.filter((r: any) => r.examPublicCourse);
    expect(withExam.length).toBe(2761);
    expect(plans.filter((r: any) => r.year === 2021 && r.examPublicCourse)).toHaveLength(0);
    expect(plans.filter((r: any) => r.year === 2021).reduce((s: number, r: any) => s + (r.planTotalNum ?? 0), 0)).toBe(41370);
  });

  it('院校表每年院校数与年度总表一致', () => {
    const schools = read('schools.json');
    for (const a of annual) {
      const n = new Set(schools.filter((s: any) => s.year === a.year).map((s: any) => s.schoolId)).size;
      expect(n).toBe(Number(a.schoolsTotal));
    }
  });

  it('质量清单记录年度/院校/分专业计划差额', () => {
    const quality = read('quality.json');
    const y2024 = quality.reconciliation.find((r: any) => r.year === 2024);
    expect(y2024.diffAnnualPlansPlan).toBe(4936);
    expect(quality.datasets.plans.uniqueKeys.duplicateBusinessKeys).toBe(0);
  });
});
