'use client';

// 按需 ECharts 封装：支持折线、分组/堆叠柱状图与双 Y 轴（人/所 + %），清晰展示招考结构与竞争趋势。

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const PALETTE = ['#1652e0', '#059669', '#f59e0b', '#6366f1', '#ec4899'];

export type SeriesInput = {
  name: string;
  data: (number | null)[];
  type?: 'line' | 'bar';
  color?: string;
  stack?: string;
  yAxisIndex?: 0 | 1;
  unit?: string;
  dashed?: boolean;
};

export function SimpleChart({
  xData,
  series,
  height = 280,
  unit = '人',
  rightUnit,
}: {
  xData: (string | number)[];
  series: SeriesInput[];
  height?: number;
  unit?: string;
  rightUnit?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = echarts.init(el);
    const hasRightAxis = Boolean(rightUnit) || series.some((s) => s.yAxisIndex === 1);

    const formatY = (v: number, u: string) => {
      if (u === '%') return `${v}%`;
      if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v % 10000 === 0 ? 0 : 1)}万`;
      return String(v);
    };

    chart.setOption({
      color: PALETTE,
      animationDuration: 340,
      animationEasing: 'cubicOut',
      grid: { left: 10, right: hasRightAxis ? 14 : 18, top: 40, bottom: 8, containLabel: true },
      legend: {
        show: series.length > 1,
        top: 0,
        left: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 16,
        textStyle: { color: '#475569', fontSize: 12 },
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        backgroundColor: 'rgba(255,255,255,0.97)',
        borderColor: 'rgba(15,23,42,0.12)',
        borderWidth: 1,
        padding: [10, 14],
        extraCssText: 'border-radius: 10px; box-shadow: 0 10px 28px rgba(15,23,42,0.10);',
        textStyle: { color: '#0f172a', fontSize: 12 },
        axisPointer: {
          type: series.some((s) => s.type === 'bar') ? 'shadow' : 'line',
          shadowStyle: { color: 'rgba(22, 82, 224, 0.05)' },
          lineStyle: { color: 'rgba(22, 82, 224, 0.25)', width: 1.5 },
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const title = String((items[0] as { axisValueLabel?: string }).axisValueLabel ?? '');
          const lines = items.map((p) => {
            const item = p as { seriesName: string; value: unknown; color: string; seriesIndex: number };
            const s = series[item.seriesIndex];
            const u = s?.unit ?? (s?.yAxisIndex === 1 ? (rightUnit ?? '%') : unit);
            const valStr = typeof item.value === 'number' && Number.isFinite(item.value)
              ? `${item.value.toLocaleString('zh-CN')}${u === '%' ? '%' : ` ${u}`}`
              : '未公布';
            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:#475569;">
                <span style="width:8px;height:8px;border-radius:999px;background:${item.color};display:inline-block;"></span>
                ${item.seriesName}
              </span>
              <strong style="font-variant-numeric:tabular-nums;color:#0f172a;">${valStr}</strong>
            </div>`;
          });
          return `<div style="font-weight:600;color:#0f172a;margin-bottom:4px;">${title} 年</div>${lines.join('')}`;
        },
      },
      xAxis: {
        type: 'category',
        data: xData,
        boundaryGap: series.some((s) => s.type === 'bar'),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#64748b', fontSize: 11 },
      },
      yAxis: hasRightAxis
        ? [
            {
              type: 'value',
              axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => formatY(v, unit) },
              splitLine: { lineStyle: { color: 'rgba(15,23,42,0.06)', type: 'dashed' } },
            },
            {
              type: 'value',
              max: (rightUnit ?? '%') === '%' ? 100 : undefined,
              axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => formatY(v, rightUnit ?? '%') },
              splitLine: { show: false },
            },
          ]
        : {
            type: 'value',
            axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => formatY(v, unit) },
            splitLine: { lineStyle: { color: 'rgba(15,23,42,0.06)', type: 'dashed' } },
          },
      series: series.map((s, idx) => {
        const color = s.color ?? PALETTE[idx % PALETTE.length];
        if (s.type === 'bar') {
          return {
            name: s.name,
            type: 'bar',
            stack: s.stack,
            yAxisIndex: s.yAxisIndex ?? 0,
            barMaxWidth: 26,
            data: s.data,
            itemStyle: {
              color,
              borderRadius: s.stack ? [0, 0, 0, 0] : [5, 5, 0, 0],
            },
          };
        }
        return {
          name: s.name,
          type: 'line',
          yAxisIndex: s.yAxisIndex ?? 0,
          data: s.data,
          smooth: 0.28,
          showSymbol: xData.length <= 20,
          symbol: 'circle',
          symbolSize: 6.5,
          connectNulls: false,
          lineStyle: { width: 2.5, color, type: s.dashed ? 'dashed' : 'solid' },
          itemStyle: { color, borderColor: '#ffffff', borderWidth: 1.5 },
          areaStyle: s.yAxisIndex === 1 || s.dashed
            ? undefined
            : {
                opacity: 0.11,
                color: {
                  type: 'linear',
                  x: 0, y: 0, x2: 0, y2: 1,
                  colorStops: [
                    { offset: 0, color },
                    { offset: 1, color: 'rgba(255,255,255,0)' },
                  ],
                },
              },
        };
      }),
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [xData, series, unit, rightUnit]);

  return <div ref={ref} style={{ width: '100%', height }} />;
}
