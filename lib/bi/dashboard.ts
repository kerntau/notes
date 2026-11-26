// 看板预设与全局筛选合并。预设只是查询配置，不是静态图表。

import type { AnalysisQuery, Filter } from './types';
import { DATASETS, getDimension } from './registry';
import type { ChartTypeId } from '@/lib/charts/options';
import type { DashboardCard, DashboardConfig } from '@/lib/storage/dashboards';

const PRESET_TIME = '2026-01-01T00:00:00.000Z';

function q(
  dataset: AnalysisQuery['dataset'],
  metrics: string[],
  dimensions: string[],
  extra: Partial<AnalysisQuery> = {},
): AnalysisQuery {
  return {
    dataset,
    metrics: metrics.map((id) => ({ id })),
    dimensions,
    filters: [],
    yearRange: DATASETS[dataset].defaultYearRange ?? null,
    sort: [],
    limit: 20,
    distributionFor: null,
    ...extra,
  };
}

function card(title: string, query: AnalysisQuery, chartType: ChartTypeId, width: 4 | 6 | 12 = 6): DashboardCard {
  return { id: `card_${title}`, title, query, chartType, width, height: 380 };
}

function preset(id: string, name: string, description: string, cards: DashboardCard[]): DashboardConfig {
  return {
    schemaVersion: 1,
    id,
    name,
    description,
    createdAt: PRESET_TIME,
    updatedAt: PRESET_TIME,
    globalFilters: [],
    globalYearRange: null,
    cards,
  };
}

const filter = (field: string, values: (string | number)[]): Filter => ({ field, op: 'in', values });

export const PRESET_DASHBOARDS: DashboardConfig[] = [
  preset('preset-overview', '全省招生总览', '计划、报名与结构的总量视角', [
    card('计划与报名趋势', q('annual', ['annual.planTotal', 'annual.applicantsTotal'], ['year'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'line', 12),
    card('公办/民办计划结构', q('plans', ['plans.planTotal'], ['year', 'type'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'stackedBar', 6),
    card('2026 专业计划 Top 15', q('plans', ['plans.planTotal'], ['major'], { yearRange: [2026, 2026], sort: [{ by: 'plans.planTotal', dir: 'desc' }], limit: 15 }), 'bar', 6),
    card('计划年度增长率', q('annual', ['annual.planGrowth'], ['year'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'bar', 12),
  ]),
  preset('preset-public', '公办院校', '公办院校的计划、专业点与专业结构', [
    card('公办计划趋势', q('schools', ['schools.publicPlan'], ['year'], { filters: [filter('type', ['公办'])], limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'line', 12),
    card('2026 公办院校计划 Top 15', q('schools', ['schools.plan'], ['school'], { filters: [filter('type', ['公办'])], yearRange: [2026, 2026], sort: [{ by: 'schools.plan', dir: 'desc' }], limit: 15 }), 'hbar', 6),
    card('2026 公办专业点 Top 15', q('schools', ['schools.majorPoints'], ['school'], { filters: [filter('type', ['公办'])], yearRange: [2026, 2026], sort: [{ by: 'schools.majorPoints', dir: 'desc' }], limit: 15 }), 'bar', 6),
    card('2026 公办专业计划', q('plans', ['plans.planTotal'], ['major'], { filters: [filter('type', ['公办'])], yearRange: [2026, 2026], sort: [{ by: 'plans.planTotal', dir: 'desc' }], limit: 15 }), 'bar', 12),
  ]),
  preset('preset-private', '民办院校', '民办院校的规模与结构', [
    card('民办计划趋势', q('schools', ['schools.privatePlan'], ['year'], { filters: [filter('type', ['民办'])], limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'line', 12),
    card('2026 民办院校计划 Top 15', q('schools', ['schools.plan'], ['school'], { filters: [filter('type', ['民办'])], yearRange: [2026, 2026], sort: [{ by: 'schools.plan', dir: 'desc' }], limit: 15 }), 'hbar', 6),
    card('2026 民办专业点 Top 15', q('schools', ['schools.majorPoints'], ['school'], { filters: [filter('type', ['民办'])], yearRange: [2026, 2026], sort: [{ by: 'schools.majorPoints', dir: 'desc' }], limit: 15 }), 'bar', 6),
    card('2026 民办专业计划', q('plans', ['plans.planTotal'], ['major'], { filters: [filter('type', ['民办'])], yearRange: [2026, 2026], sort: [{ by: 'plans.planTotal', dir: 'desc' }], limit: 15 }), 'bar', 12),
  ]),
  preset('preset-majors', '专业招生', '专业热度、学科结构与院校分布', [
    card('2026 专业计划 Top 20', q('plans', ['plans.planTotal'], ['major'], { yearRange: [2026, 2026], sort: [{ by: 'plans.planTotal', dir: 'desc' }], limit: 20 }), 'bar', 12),
    card('2026 学科门类专业点', q('plans', ['plans.programCount'], ['majorCategory'], { yearRange: [2026, 2026], sort: [{ by: 'plans.programCount', dir: 'desc' }], limit: 15 }), 'bar', 6),
    card('学科门类计划结构', q('plans', ['plans.planTotal'], ['majorCategory'], { yearRange: [2026, 2026], sort: [{ by: 'plans.planTotal', dir: 'desc' }], limit: 15 }), 'treemap', 6),
    card('专业历年计划 Top 15', q('majors', ['majors.planTotal'], ['major'], { sort: [{ by: 'majors.planTotal', dir: 'desc' }], limit: 15 }), 'hbar', 12),
  ]),
  preset('preset-trends', '历年趋势', '2016—2026 规模、报名与结构变化', [
    card('计划总数趋势', q('annual', ['annual.planTotal'], ['year'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'line', 12),
    card('报名与录取', q('annual', ['annual.applicantsTotal', 'annual.admittedTotal'], ['year'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'line', 6),
    card('计划增长率', q('annual', ['annual.planGrowth'], ['year'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'bar', 6),
    card('公办/民办结构', q('plans', ['plans.planTotal'], ['year', 'type'], { limit: null, sort: [{ by: 'year', dir: 'asc' }] }), 'stackedBar', 12),
  ]),
];

/** 全局筛选与卡片查询合并；不支持的字段跳过。 */
export function mergeDashboardQuery(
  query: AnalysisQuery,
  globalFilters: Filter[],
  globalYearRange: [number, number] | null,
): AnalysisQuery {
  const merged: Filter[] = query.filters.map((f) => ({ ...f, values: [...f.values] }));

  for (const gf of globalFilters) {
    if (!getDimension(query.dataset, gf.field)) continue;
    const existing = merged.find((f) => f.field === gf.field && f.op === gf.op);
    if (!existing) {
      merged.push({ ...gf, values: [...gf.values] });
      continue;
    }
    if (gf.op === 'in' || gf.op === 'eq') {
      const set = new Set(existing.values.map(String));
      const inter = gf.values.filter((v) => set.has(String(v)));
      existing.values = inter.length ? inter : ['__无匹配__'];
    }
  }

  let yearRange = query.yearRange ?? null;
  if (globalYearRange) {
    if (yearRange) {
      yearRange = [Math.max(yearRange[0], globalYearRange[0]), Math.min(yearRange[1], globalYearRange[1])];
    } else {
      yearRange = globalYearRange;
    }
  }
  return { ...query, filters: merged, yearRange };
}
