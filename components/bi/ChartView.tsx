'use client';

// ECharts 容器：只接收 AnalysisResult，不关心页面与数据集。
// 点击图元时把维度/取值回传给工作台，用于交叉筛选与下钻。

import { useEffect, useMemo, useRef } from 'react';
import { Alert, Box } from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import { echarts } from '@/lib/charts/echarts';
import { buildChartOption, getChartRequirement, type ChartTypeId } from '@/lib/charts/options';
import type { AnalysisResult } from '@/lib/bi/types';

export type DrillFilter = { dimension: string; value: string | number };

type Props = {
  result: AnalysisResult;
  type: ChartTypeId;
  height?: number;
  onDrill?: (filters: DrillFilter[]) => void;
};

export function ChartView({ result, type, height = 360, onDrill }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof echarts.init> | null>(null);

  const chartResult = useMemo(() => {
    const req = getChartRequirement(type);
    const dims = result.columns.filter((c) => c.type === 'dimension');
    const metrics = result.columns.filter((c) => c.type === 'metric');
    const columns = [...dims.slice(0, req.maxDims), ...metrics.slice(0, req.maxMetrics)];
    const truncated = columns.length !== result.columns.length;
    return {
      result: truncated ? { ...result, columns } : result,
      truncated,
      usedDims: Math.min(dims.length, req.maxDims),
      usedMetrics: Math.min(metrics.length, req.maxMetrics),
      totalDims: dims.length,
      totalMetrics: metrics.length,
    };
  }, [result, type]);

  const built = useMemo(() => {
    if (!result.rows.length) return { error: '当前条件下无数据；可调整筛选或年份范围' as string };
    try {
      return buildChartOption(type, chartResult.result);
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [chartResult, result.rows.length, type]);

  useEffect(() => {
    if (!containerRef.current || 'error' in built) return;
    const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    chart.setOption(built.option, { notMerge: true });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
    // built 变化时只更新 option，不重建实例
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean('error' in built)]);

  useEffect(() => {
    if (!chartRef.current || 'error' in built) return;
    chartRef.current.setOption(built.option, { notMerge: true });
    requestAnimationFrame(() => chartRef.current?.resize());
  }, [built]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !onDrill || 'error' in built) return;
    const dims = chartResult.result.columns.filter((c) => c.type === 'dimension').map((c) => c.id);
    const metricLabels = new Set(result.columns.filter((c) => c.type === 'metric').map((c) => c.label));

    const handler = (params: any) => {
      if (params.componentType !== 'series') return;
      const filters: DrillFilter[] = [];
      const push = (dimension: string | undefined, value: unknown) => {
        if (!dimension || value === undefined || value === null || value === '') return;
        filters.push({ dimension, value: value as string | number });
      };

      const custom = params.data?.__dims as Record<string, string | number> | undefined;
      if (custom) {
        for (const d of dims) push(d, custom[d]);
      } else if (type === 'treemap' && Array.isArray(params.treePathInfo)) {
        const names = params.treePathInfo.map((n: any) => n.name).filter(Boolean);
        const tail = names.slice(-dims.length);
        dims.forEach((d, i) => push(d, tail[i]));
      } else {
        push(dims[0], params.name);
        if (dims[1] && params.seriesName && !metricLabels.has(params.seriesName)) {
          const raw = String(params.seriesName);
          push(dims[1], raw.includes(' · ') ? raw.split(' · ')[0] : raw);
        }
        if (dims[1] && params.seriesName && metricLabels.has(params.seriesName) && type === 'heatmap') {
          push(dims[1], params.name);
        }
      }

      const unique = filters.filter((f, i) => filters.findIndex((x) => x.dimension === f.dimension) === i);
      if (unique.length) onDrill?.(unique);
    };

    chart.on('click', handler);
    return () => { chart.off('click', handler); };
  }, [chartResult, result, type, onDrill, built]);

  if ('error' in built) {
    return (
      <Alert color="gray" variant="light" icon={<AlertCircle size={16} />} title="图表暂不可用">
        {built.error}
      </Alert>
    );
  }

  return (
    <Box style={{ position: 'relative' }}>
      <div ref={containerRef} style={{ width: '100%', height }} role="img" aria-label={`${result.meta.datasetLabel}图表`} />
      {(built.warning || chartResult.truncated) && (
        <Box mt={4} style={{ fontSize: 11, color: 'var(--mantine-color-dimmed)' }}>
          {chartResult.truncated && (
            <div>
              图表仅使用前 {chartResult.usedDims} 个分组、前 {chartResult.usedMetrics} 个指标；
              明细表保留全部 {chartResult.totalDims} 维 / {chartResult.totalMetrics} 指标。
            </div>
          )}
          {built.warning}
        </Box>
      )}
    </Box>
  );
}
