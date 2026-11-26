// 图表类型与查询的适配：补齐/裁剪指标与维度，保证所选图表可渲染。
import type { AnalysisQuery } from './types';
import { getDataset, getMetric } from './registry';
import { getChartRequirement, type ChartTypeId } from '@/lib/charts/options';

export function adaptQueryForChart(query: AnalysisQuery, type: ChartTypeId): { query: AnalysisQuery; changed: boolean } {
  const req = getChartRequirement(type);
  const ds = getDataset(query.dataset);
  let metrics = [...query.metrics];
  let dimensions = [...query.dimensions];
  let changed = false;

  while (metrics.length < req.minMetrics) {
    const id = ds.metrics.find((m) => !metrics.some((x) => x.id === m));
    if (!id) break;
    metrics.push({ id });
    changed = true;
  }
  while (dimensions.length < req.minDims) {
    const id = ds.dimensions.find((d) => !dimensions.includes(d));
    if (!id) break;
    dimensions.push(id);
    changed = true;
  }

  const first = metrics[0] ? getMetric(metrics[0].id) : null;
  const supportsDistribution = Boolean(first && ['sum', 'mean', 'median', 'min', 'max'].includes(first.kind));
  return {
    query: {
      ...query,
      metrics,
      dimensions,
      distributionFor: type === 'boxplot' && supportsDistribution ? metrics[0]?.id ?? null : null,
    },
    changed,
  };
}
