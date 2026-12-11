'use client';

// 按需懒加载 ECharts 6：仅当图表接近视口时动态加载 echarts/core，支持政策节点 markLine 与 Tooltip 同比增减。

import { useEffect, useRef, useState } from 'react';
import type { ECharts } from 'echarts/core';

const PALETTE = ['#1c5bd6', '#0f8564', '#d46b17', '#94a3b8', '#cf342b'];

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

export type ChartMarkLine = {
  x: string | number;
  label: string;
  color?: string;
};

let echartsPromise: Promise<typeof import('echarts/core')> | null = null;

function loadECharts(): Promise<typeof import('echarts/core')> {
  if (!echartsPromise) {
    echartsPromise = Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers'),
    ]).then(([echarts, { BarChart, LineChart }, { GridComponent, LegendComponent, MarkLineComponent, TooltipComponent }, { CanvasRenderer }]) => {
      echarts.use([LineChart, BarChart, GridComponent, LegendComponent, MarkLineComponent, TooltipComponent, CanvasRenderer]);
      return echarts;
    }).catch((err) => {
      echartsPromise = null;
      throw err;
    });
  }
  return echartsPromise;
}

export function SimpleChart({
  xData,
  series,
  height = 280,
  unit = '人',
  rightUnit,
  markLines,
  showYoY = true,
}: {
  xData: (string | number)[];
  series: SeriesInput[];
  height?: number;
  unit?: string;
  rightUnit?: string;
  markLines?: ChartMarkLine[];
  showYoY?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.top < window.innerHeight + 220 && rect.bottom > -220) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '220px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView) return;
    const el = canvasRef.current;
    if (!el) return;

    let disposed = false;
    let chart: ECharts | null = null;
    let ro: ResizeObserver | null = null;

    loadECharts().then((echarts) => {
      if (disposed || !canvasRef.current) return;
      chart = echarts.init(canvasRef.current);
      const hasRightAxis = Boolean(rightUnit) || series.some((s) => s.yAxisIndex === 1);
      const isNarrow = canvasRef.current.clientWidth > 0 && canvasRef.current.clientWidth < 460;

      const xStrings = xData.map((v) => String(v));
      const activeMarks = (markLines ?? []).filter((m) => xStrings.includes(String(m.x)));
      const markNoteByX = new Map(activeMarks.map((m) => [String(m.x), m.label]));

      const formatY = (v: number, u: string) => {
        if (u === '%') return `${v}%`;
        if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v % 10000 === 0 ? 0 : 1)}万`;
        return String(v);
      };

      const markLineOption =
        activeMarks.length > 0 && !isNarrow
          ? {
              silent: true,
              symbol: ['none', 'none'],
              lineStyle: { type: 'dashed' as const, width: 1.2, color: '#94a3b8' },
              label: {
                show: true,
                position: 'end' as const,
                rotate: 0,
                distance: 6,
                fontSize: 11,
                fontWeight: 500 as const,
                color: '#5c6b82',
                backgroundColor: 'rgba(248, 250, 252, 0.94)',
                borderRadius: 4,
                padding: [2, 6],
              },
              data: activeMarks.map((m) => {
                const idx = xStrings.indexOf(String(m.x));
                const align =
                  idx >= xStrings.length - 1
                    ? ('right' as const)
                    : idx <= 0
                      ? ('left' as const)
                      : ('center' as const);
                return {
                  xAxis: String(m.x),
                  lineStyle: m.color ? { color: m.color, type: 'dashed' as const, width: 1.2 } : undefined,
                  label: {
                    formatter: m.label,
                    color: m.color ?? '#5c6b82',
                    align,
                  },
                };
              }),
            }
          : activeMarks.length > 0
            ? {
                silent: true,
                symbol: ['none', 'none'],
                lineStyle: { type: 'dashed' as const, width: 1, color: '#cbd5e1' },
                label: { show: false },
                data: activeMarks.map((m) => ({ xAxis: String(m.x) })),
              }
            : undefined;

      chart.setOption({
        color: PALETTE,
        animationDuration: 420,
        animationEasing: 'cubicOut',
        grid: {
          left: isNarrow ? 4 : 8,
          right: hasRightAxis ? (isNarrow ? 6 : 10) : (isNarrow ? 8 : 14),
          top: activeMarks.length > 0 && !isNarrow ? (series.length > 1 ? 62 : 44) : 36,
          bottom: 6,
          containLabel: true,
        },
        legend: {
          show: series.length > 1,
          top: 0,
          left: 0,
          icon: 'roundRect',
          itemWidth: 10,
          itemHeight: 6,
          itemGap: isNarrow ? 10 : 16,
          textStyle: { color: '#435066', fontSize: isNarrow ? 11 : 12 },
        },
        tooltip: {
          trigger: 'axis',
          confine: true,
          backgroundColor: 'rgba(255,255,255,0.98)',
          borderColor: '#cfd8e5',
          borderWidth: 1,
          padding: [10, 14],
          extraCssText: 'border-radius: 8px; box-shadow: 0 10px 26px -6px rgba(15,37,66,0.14);',
          textStyle: { color: '#141b29', fontSize: 12 },
          axisPointer: {
            type: series.some((s) => s.type === 'bar') ? 'shadow' : 'line',
            shadowStyle: { color: 'rgba(28, 91, 214, 0.05)' },
            lineStyle: { color: 'rgba(28, 91, 214, 0.3)', width: 1.5, type: 'dashed' },
          },
          formatter: (params: unknown) => {
            const items = Array.isArray(params) ? params : [];
            if (!items.length) return '';
            const first = items[0] as { axisValueLabel?: string; dataIndex?: number };
            const title = String(first.axisValueLabel ?? '');
            const idx = typeof first.dataIndex === 'number' ? first.dataIndex : -1;
            const note = markNoteByX.get(title);
            const lines = items.map((p) => {
              const item = p as { seriesName: string; value: unknown; color: string; seriesIndex: number };
              const s = series[item.seriesIndex];
              const u = s?.unit ?? (s?.yAxisIndex === 1 ? (rightUnit ?? '%') : unit);
              const val = typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : null;
              const valStr = val !== null
                ? `${val.toLocaleString('zh-CN')}${u === '%' ? '%' : ` ${u}`}`
                : '未公布';

              let yoyHtml = '';
              if (showYoY && val !== null && idx > 0 && s) {
                const prev = s.data[idx - 1];
                if (typeof prev === 'number' && Number.isFinite(prev)) {
                  if (u === '%') {
                    const diff = Math.round((val - prev) * 10) / 10;
                    if (diff !== 0) {
                      const cls = diff > 0 ? '#0f8564' : '#d46b17';
                      yoyHtml = `<span style="margin-left:6px;font-size:11px;color:${cls};">${diff > 0 ? `+${diff}` : diff}pp</span>`;
                    }
                  } else if (prev > 0) {
                    const pct = Math.round(((val - prev) / prev) * 1000) / 10;
                    if (pct !== 0) {
                      const cls = pct > 0 ? '#0f8564' : '#d46b17';
                      yoyHtml = `<span style="margin-left:6px;font-size:11px;color:${cls};">${pct > 0 ? `+${pct}%` : `${pct}%`}</span>`;
                    }
                  }
                }
              }

              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                <span style="display:inline-flex;align-items:center;gap:6px;color:#435066;">
                  <span style="width:8px;height:8px;border-radius:2px;background:${item.color};display:inline-block;"></span>
                  ${item.seriesName}
                </span>
                <span style="font-variant-numeric:tabular-nums;white-space:nowrap;">
                  <strong style="color:#141b29;">${valStr}</strong>${yoyHtml}
                </span>
              </div>`;
            });
            const noteHtml = note
              ? `<div style="margin-top:6px;padding-top:5px;border-top:1px dashed #e5eaf1;font-size:11px;color:#d46b17;">政策节点：${note}</div>`
              : '';
            const headerLabel = /^\d{4}$/.test(title) ? `${title} 年` : title;
            return `<div style="font-weight:600;color:#141b29;margin-bottom:4px;border-bottom:1px solid #e5eaf1;padding-bottom:4px;">${headerLabel}</div>${lines.join('')}${noteHtml}`;
          },
        },
        xAxis: {
          type: 'category',
          data: xStrings,
          boundaryGap: series.some((s) => s.type === 'bar'),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: '#cfd8e5' } },
          axisLabel: { color: '#707d92', fontSize: isNarrow ? 10 : 11 },
        },
        yAxis: hasRightAxis
          ? [
              {
                type: 'value',
                axisLabel: { color: '#707d92', fontSize: isNarrow ? 10 : 11, formatter: (v: number) => formatY(v, unit) },
                splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } },
              },
              {
                type: 'value',
                max: (rightUnit ?? '%') === '%' ? 100 : undefined,
                axisLabel: { color: '#707d92', fontSize: isNarrow ? 10 : 11, formatter: (v: number) => formatY(v, rightUnit ?? '%') },
                splitLine: { show: false },
              },
            ]
          : {
              type: 'value',
              axisLabel: { color: '#707d92', fontSize: isNarrow ? 10 : 11, formatter: (v: number) => formatY(v, unit) },
              splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } },
            },
        series: series.map((s, idx) => {
          const color = s.color ?? PALETTE[idx % PALETTE.length];
          const attachMarkLine = idx === 0 && markLineOption ? { markLine: markLineOption } : {};
          if (s.type === 'bar') {
            return {
              name: s.name,
              type: 'bar',
              stack: s.stack,
              yAxisIndex: s.yAxisIndex ?? 0,
              barMaxWidth: isNarrow ? 16 : 24,
              data: s.data,
              itemStyle: {
                color,
                borderRadius: s.stack ? [0, 0, 0, 0] : [4, 4, 0, 0],
              },
              ...attachMarkLine,
            };
          }
          return {
            name: s.name,
            type: 'line',
            yAxisIndex: s.yAxisIndex ?? 0,
            data: s.data,
            smooth: 0.15,
            showSymbol: xData.length <= 16,
            symbol: 'circle',
            symbolSize: isNarrow ? 5 : 6,
            connectNulls: false,
            lineStyle: { width: 2.2, color, type: s.dashed ? 'dashed' : 'solid' },
            itemStyle: { color, borderColor: '#ffffff', borderWidth: 1.5 },
            ...attachMarkLine,
          };
        }),
      });

      setReady(true);
      requestAnimationFrame(() => {
        if (!disposed && canvasRef.current && canvasRef.current.clientWidth > 0) {
          chart?.resize();
        }
      });
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0 && rect.height > 0) {
            chart?.resize();
          }
        });
        ro.observe(canvasRef.current);
      }
    }).catch(() => {});

    return () => {
      disposed = true;
      ro?.disconnect();
      chart?.dispose();
    };
  }, [inView, xData, series, unit, rightUnit, markLines, showYoY]);

  return (
    <div ref={containerRef} className="relative w-full" style={{ height }}>
      {!ready && (
        <div
          aria-hidden
          className="absolute inset-0 flex items-end gap-2.5 rounded-md bg-[var(--c-bg)]/70 p-4"
        >
          {[38, 52, 46, 68, 76, 62, 84, 72].map((pct, i) => (
            <div
              key={i}
              className="flex-1 animate-pulse rounded-t-sm bg-[var(--c-border)]"
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      )}
      <div
        ref={canvasRef}
        className="h-full w-full transition-opacity duration-300"
        style={{ opacity: ready ? 1 : 0 }}
      />
    </div>
  );
}
