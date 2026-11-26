// 各数据集的默认查询与默认图表，供探索页与看板共用。
import type { AnalysisQuery, DatasetId } from './types';
import { getDataset } from './registry';
import type { ChartTypeId } from '@/lib/charts/options';

export function defaultChartFor(dataset: DatasetId): ChartTypeId {
  if (dataset === 'plans') return 'stackedBar';
  if (dataset === 'majors') return 'hbar';
  if (dataset === 'exams' || dataset === 'policy') return 'bar';
  return 'line';
}

export function defaultExploreQuery(dataset: DatasetId): AnalysisQuery {
  const base = getDataset(dataset);
  const yearRange = base.defaultYearRange ?? null;
  if (dataset === 'annual') {
    return { dataset, metrics: [{ id: 'annual.planTotal' }, { id: 'annual.applicantsTotal' }], dimensions: ['year'], filters: [], yearRange, sort: [{ by: 'year', dir: 'asc' }], limit: null, distributionFor: null };
  }
  if (dataset === 'schools') {
    return { dataset, metrics: [{ id: 'schools.plan' }], dimensions: ['year', 'type'], filters: [], yearRange, sort: [{ by: 'year', dir: 'asc' }], limit: null, distributionFor: null };
  }
  if (dataset === 'plans') {
    return { dataset, metrics: [{ id: 'plans.planTotal' }], dimensions: ['year', 'type'], filters: [], yearRange, sort: [{ by: 'year', dir: 'asc' }], limit: null, distributionFor: null };
  }
  if (dataset === 'exams') {
    return { dataset, metrics: [{ id: 'exams.examCount' }], dimensions: ['year'], filters: [], yearRange, sort: [{ by: 'year', dir: 'asc' }], limit: null, distributionFor: null };
  }
  if (dataset === 'majors') {
    return { dataset, metrics: [{ id: 'majors.planTotal' }], dimensions: ['major'], filters: [], yearRange: null, sort: [{ by: 'majors.planTotal', dir: 'desc' }], limit: 20, distributionFor: null };
  }
  return { dataset, metrics: [{ id: 'policy.docCount' }], dimensions: ['year'], filters: [], yearRange, sort: [{ by: 'year', dir: 'asc' }], limit: null, distributionFor: null };
}
