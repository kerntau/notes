import { describe, expect, it } from 'vitest';
import { mergeDashboardQuery, PRESET_DASHBOARDS } from '../lib/bi/dashboard';
import { validateQuery } from '../lib/bi/engine';
import type { AnalysisQuery } from '../lib/bi/types';

const base: AnalysisQuery = {
  dataset: 'schools',
  metrics: [{ id: 'schools.plan' }],
  dimensions: ['year'],
  filters: [],
  yearRange: [2016, 2026],
  sort: [],
  limit: null,
  distributionFor: null,
};

describe('看板全局筛选', () => {
  it('年份取交集', () => {
    const q = mergeDashboardQuery(base, [], [2020, 2024]);
    expect(q.yearRange).toEqual([2020, 2024]);
  });

  it('支持字段追加筛选；不支持字段跳过', () => {
    const q = mergeDashboardQuery(base, [
      { field: 'type', op: 'in', values: ['公办'] },
      { field: 'major', op: 'in', values: ['护理学'] },
    ], null);
    expect(q.filters).toEqual([{ field: 'type', op: 'in', values: ['公办'] }]);
  });

  it('同字段筛选取交集，空交集用哨兵值', () => {
    const card = { ...base, filters: [{ field: 'type', op: 'in' as const, values: ['公办'] }] };
    const q = mergeDashboardQuery(card, [{ field: 'type', op: 'in', values: ['民办'] }], null);
    expect(q.filters[0].values).toEqual(['__无匹配__']);
  });

  it('预设查询均通过注册中心校验', () => {
    for (const preset of PRESET_DASHBOARDS) {
      for (const card of preset.cards) {
        expect(validateQuery(card.query)).toEqual([]);
      }
    }
  });
});
