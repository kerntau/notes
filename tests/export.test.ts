import { describe, expect, it } from 'vitest';
import { buildCsv } from '../lib/bi/csv';
import { decodeSearch, encodeSearch } from '../lib/bi/url-state';
import type { AnalysisResult } from '../lib/bi/types';

const result: AnalysisResult = {
  dataset: 'annual',
  columns: [
    { id: 'year', label: '年份', type: 'dimension', dimensionType: 'year' },
    { id: 'annual.planTotal', label: '招生计划总数', type: 'metric', unit: '人', precision: 0 },
  ],
  rows: [
    { year: 2020, 'annual.planTotal': 35590 },
    { year: 2021, 'annual.planTotal': null },
  ],
  sourceRows: 2,
  groupCount: 2,
  rowCount: 2,
  meta: {
    query: { dataset: 'annual', metrics: [], dimensions: [], filters: [], limit: null },
    datasetLabel: '年度总表',
    grain: '年份',
    metricCoverage: { 'annual.planTotal': { have: 1, total: 2, ratio: 0.5 } },
    missingRows: 1,
    notes: ['测试说明'],
    caliber: [{ metricId: 'annual.planTotal', label: '招生计划总数', value: '年度口径' }],
    sources: ['content/data/annual.json'],
    elapsedMs: 2,
  },
};

describe('CSV 导出', () => {
  it('包含口径、覆盖率与未公布', () => {
    const csv = buildCsv(result);
    expect(csv).toContain('# 数据集：年度总表');
    expect(csv).toContain('# 口径 · 招生计划总数：年度口径');
    expect(csv).toContain('# 覆盖 · 招生计划总数：1/2 行（50.0%）');
    expect(csv).toContain('年份,招生计划总数（人）');
    expect(csv).toContain('2020,35590');
    expect(csv).toContain('2021,未公布');
  });

  it('转义逗号与引号', () => {
    const r: AnalysisResult = {
      ...result,
      columns: [
        { id: 'year', label: '年份', type: 'dimension' },
        { id: 'annual.planTotal', label: '备注', type: 'metric', unit: '' },
      ],
      rows: [{ year: 2020, 'annual.planTotal': 'a,"b"' }],
    };
    expect(buildCsv(r)).toContain('2020,"a,""b"""');
  });
});

describe('URL 分享状态', () => {
  it('中文查询可往返', () => {
    const query = {
      dataset: 'plans' as const,
      metrics: [{ id: 'plans.planTotal' }],
      dimensions: ['year', 'type'],
      filters: [{ field: 'type', op: 'in' as const, values: ['公办'] }],
      yearRange: [2016, 2026] as [number, number],
      limit: 20,
    };
    const search = encodeSearch(query, 'bar');
    const parsed = decodeSearch(search);
    expect(parsed?.query).toEqual(query);
    expect(parsed?.chartType).toBe('bar');
  });

  it('无效参数返回 null', () => {
    expect(decodeSearch('?q=not-base64&chart=bar')).toBeNull();
    expect(decodeSearch('')).toBeNull();
  });
});
