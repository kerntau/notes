'use client';

// 按需懒加载 ECharts 6：支持政策节点 markLine、Tooltip 同比增减，并自动适配暗色模式与中英双语。

import { useEffect, useRef, useState } from 'react';
import type { ECharts } from 'echarts/core';
import { useUiSettings } from '@/lib/ui-settings';

const LIGHT_PALETTE = ['#1c5bd6', '#0f8564', '#d46b17', '#94a3b8', '#cf342b'];
const DARK_PALETTE = ['#5b93ff', '#34d399', '#f59e0b', '#64748b', '#f87171'];

const DARK_COLOR_MAP: Record<string, string> = {
  '#1c5bd6': '#5b93ff',
  '#0f8564': '#34d399',
  '#d46b17': '#f59e0b',
  '#9fb3d1': '#4c6386',
  '#cbd5e1': '#4c6386',
  '#94a3b8': '#64748b',
  '#cf342b': '#f87171',
};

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
  const { isDark, isEn } = useUiSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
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

  // 仅在首次进入视口时初始化 ECharts 实例，组件卸载时统一销毁；切换数据时复用实例平滑过渡无闪烁。
  useEffect(() => {
    if (!inView || !canvasRef.current) return;
    let alive = true;
    let ro: ResizeObserver | null = null;

    loadECharts().then((echarts) => {
      if (!alive || !canvasRef.current) return;
      if (!chartRef.current) {
        chartRef.current = echarts.init(canvasRef.current);
      }
      setReady(true);
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => chartRef.current?.resize());
        ro.observe(canvasRef.current);
      }
    }).catch(() => {});

    return () => {
      alive = false;
      ro?.disconnect();
      chartRef.current?.dispose();
      chartRef.current = null;
      setReady(false);
    };
  }, [inView]);

  useEffect(() => {
    const chart = chartRef.current;
    const el = canvasRef.current;
    if (!ready || !chart || !el) return;

    const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
    const mapColor = (c?: string, idx = 0) => {
      const base = c ?? palette[idx % palette.length];
      return isDark ? (DARK_COLOR_MAP[base.toLowerCase()] ?? base) : base;
    };

    const fDelta = 1;
    const colors = isDark
      ? {
          fg: '#eef3fb',
          fgSub: '#b7c5dc',
          muted: '#8598b5',
          axisLine: '#31466d',
          splitLine: '#20304d',
          markLine: '#4c6386',
          markBg: 'rgba(17, 26, 46, 0.92)',
          markBorder: '#31466d',
          tooltipBg: 'rgba(17, 26, 46, 0.97)',
          tooltipBorder: '#31466d',
          tooltipShadow: '0 12px 28px -6px rgba(2, 6, 18, 0.65)',
          divider: '#243656',
          pointerShadow: 'rgba(91, 147, 255, 0.08)',
          pointerLine: 'rgba(91, 147, 255, 0.4)',
          pointBorder: '#111a2e',
          up: '#34d399',
          down: '#f59e0b',
        }
      : {
          fg: '#141b29',
          fgSub: '#435066',
          muted: '#707d92',
          axisLine: '#cfd8e5',
          splitLine: '#edf1f6',
          markLine: '#94a3b8',
          markBg: 'rgba(248, 250, 252, 0.92)',
          markBorder: '#d7e0ec',
          tooltipBg: 'rgba(255, 255, 255, 0.98)',
          tooltipBorder: '#cfd8e5',
          tooltipShadow: '0 10px 26px -6px rgba(15, 37, 66, 0.14)',
          divider: '#e5eaf1',
          pointerShadow: 'rgba(28, 91, 214, 0.05)',
          pointerLine: 'rgba(28, 91, 214, 0.3)',
          pointBorder: '#ffffff',
          up: '#0f8564',
          down: '#d46b17',
        };

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const computedFont =
      typeof window !== 'undefined'
        ? getComputedStyle(document.body).fontFamily
        : 'ui-sans-serif, system-ui, sans-serif';
    const hasRightAxis = Boolean(rightUnit) || series.some((s) => s.yAxisIndex === 1);
    const isNarrow = el.clientWidth > 0 && el.clientWidth < 460;

    const xStrings = xData.map((v) => String(v));
    const activeMarks = (markLines ?? []).filter((m) => xStrings.includes(String(m.x)));
    const markNoteByX = new Map(activeMarks.map((m) => [String(m.x), m.label]));

    // 估算每个政策节点标签的水平像素位置，相邻过近时自动高低错层，彻底杜绝横排文字重叠
    const plotWidth = Math.max(240, (el.clientWidth || 640) - (hasRightAxis ? 90 : 56));
    const stepPx = xStrings.length > 1 ? plotWidth / (xStrings.length - 1) : plotWidth;
    const markMeta = activeMarks.map((m) => {
      const xIdx = xStrings.indexOf(String(m.x));
      return { m, xIdx, px: xIdx * stepPx, tier: 0 };
    });
    markMeta.sort((a, b) => a.xIdx - b.xIdx);
    let hasStaggeredMarks = false;
    for (let i = 1; i < markMeta.length; i++) {
      if (markMeta[i].px - markMeta[i - 1].px < 138 && markMeta[i - 1].tier === 0) {
        markMeta[i].tier = 1;
        hasStaggeredMarks = true;
      }
    }

    const formatUnitDisplay = (u: string) => {
      if (!isEn) return u;
      if (u === '人') return '';
      if (u === '所') return ' schools';
      return u;
    };

    const formatY = (v: number, u: string) => {
      if (u === '%') return `${v}%`;
      if (isEn) {
        if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
        return String(v);
      }
      if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v % 10000 === 0 ? 0 : 1)}万`;
      return String(v);
    };

    const markLineOption =
      activeMarks.length > 0 && !isNarrow
        ? {
            silent: true,
            symbol: ['none', 'none'],
            lineStyle: { type: 'dashed' as const, width: 1.2, color: colors.markLine },
            label: {
              show: true,
              position: 'end' as const,
              rotate: 0,
              distance: 6,
              fontSize: 10 + fDelta,
              color: colors.fgSub,
              backgroundColor: colors.markBg,
              borderColor: colors.markBorder,
              borderWidth: 1,
              borderRadius: 4,
              padding: [3, 6],
            },
            data: markMeta.map(({ m, xIdx, tier }) => {
              const mc = m.color ? mapColor(m.color) : colors.fgSub;
              const align =
                xIdx >= xStrings.length - 1
                  ? ('right' as const)
                  : xIdx === 0
                    ? ('left' as const)
                    : ('center' as const);
              return {
                xAxis: String(m.x),
                lineStyle: m.color ? { color: mc, type: 'dashed' as const, width: 1.2 } : undefined,
                label: {
                  formatter: m.label,
                  color: mc,
                  align,
                  distance: tier === 1 ? 28 : 6,
                },
              };
            }),
          }
        : activeMarks.length > 0
          ? {
              silent: true,
              symbol: ['none', 'none'],
              lineStyle: { type: 'dashed' as const, width: 1, color: colors.markLine },
              label: { show: false },
              data: activeMarks.map((m) => ({ xAxis: String(m.x) })),
            }
          : undefined;

    chart.setOption(
      {
        color: palette,
        animation: !reduceMotion,
        animationDuration: 360,
        animationDurationUpdate: 260,
        animationEasing: 'cubicOut',
        animationEasingUpdate: 'cubicOut',
        textStyle: {
          fontFamily: computedFont,
        },
        grid: {
          left: isNarrow ? 2 : 8,
          right: hasRightAxis ? (isNarrow ? 4 : 10) : (isNarrow ? 6 : 14),
          top: activeMarks.length > 0 && !isNarrow ? (hasStaggeredMarks ? 80 : 60) : 38,
          bottom: 4,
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
          textStyle: { color: colors.fgSub, fontSize: (isNarrow ? 11 : 12) + fDelta },
        },
        tooltip: {
          trigger: 'axis',
          confine: true,
          backgroundColor: colors.tooltipBg,
          borderColor: colors.tooltipBorder,
          borderWidth: 1,
          padding: [10, 14],
          extraCssText: `border-radius: 8px; box-shadow: ${colors.tooltipShadow};`,
          textStyle: { color: colors.fg, fontSize: 12 + fDelta },
          axisPointer: {
            type: series.some((s) => s.type === 'bar') ? 'shadow' : 'line',
            shadowStyle: { color: colors.pointerShadow },
            lineStyle: { color: colors.pointerLine, width: 1.5, type: 'dashed' },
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
              const unitSuffix = u === '%' ? '%' : (formatUnitDisplay(u) ? ` ${formatUnitDisplay(u)}` : '');
              const valStr = val !== null
                ? `${val.toLocaleString(isEn ? 'en-US' : 'zh-CN')}${unitSuffix}`
                : (isEn ? 'N/A' : '未公布');

              let yoyHtml = '';
              if (showYoY && val !== null && idx > 0 && s) {
                const prev = s.data[idx - 1];
                if (typeof prev === 'number' && Number.isFinite(prev)) {
                  if (u === '%') {
                    const diff = Math.round((val - prev) * 10) / 10;
                    if (diff !== 0) {
                      const cls = diff > 0 ? colors.up : colors.down;
                      yoyHtml = `<span style="margin-left:6px;font-size:${11 + fDelta}px;color:${cls};">${diff > 0 ? `+${diff}` : diff}pp</span>`;
                    }
                  } else if (prev > 0) {
                    const pct = Math.round(((val - prev) / prev) * 1000) / 10;
                    if (pct !== 0) {
                      const cls = pct > 0 ? colors.up : colors.down;
                      yoyHtml = `<span style="margin-left:6px;font-size:${11 + fDelta}px;color:${cls};">${pct > 0 ? `+${pct}%` : `${pct}%`}</span>`;
                    }
                  }
                }
              }

              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                <span style="display:inline-flex;align-items:center;gap:6px;color:${colors.fgSub};">
                  <span style="width:8px;height:8px;border-radius:2px;background:${item.color};display:inline-block;"></span>
                  ${item.seriesName}
                </span>
                <span style="font-variant-numeric:tabular-nums;white-space:nowrap;">
                  <strong style="color:${colors.fg};">${valStr}</strong>${yoyHtml}
                </span>
              </div>`;
            });
            const noteHtml = note
              ? `<div style="margin-top:6px;padding-top:5px;border-top:1px dashed ${colors.divider};font-size:${11 + fDelta}px;color:${colors.down};">${isEn ? 'Policy milestone: ' : '政策节点：'}${note}</div>`
              : '';
            const headerLabel = /^\d{4}$/.test(title) ? (isEn ? title : `${title} 年`) : title;
            return `<div style="font-weight:600;color:${colors.fg};margin-bottom:4px;border-bottom:1px solid ${colors.divider};padding-bottom:4px;">${headerLabel}</div>${lines.join('')}${noteHtml}`;
          },
        },
        xAxis: {
          type: 'category',
          data: xStrings,
          boundaryGap: series.some((s) => s.type === 'bar'),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: colors.axisLine } },
          axisLabel: { color: colors.muted, fontSize: (isNarrow ? 10 : 11) + fDelta },
        },
        yAxis: hasRightAxis
          ? [
              {
                type: 'value',
                axisLabel: { color: colors.muted, fontSize: (isNarrow ? 10 : 11) + fDelta, formatter: (v: number) => formatY(v, unit) },
                splitLine: { lineStyle: { color: colors.splitLine, type: 'dashed' } },
              },
              {
                type: 'value',
                max: (rightUnit ?? '%') === '%' ? 100 : undefined,
                axisLabel: { color: colors.muted, fontSize: (isNarrow ? 10 : 11) + fDelta, formatter: (v: number) => formatY(v, rightUnit ?? '%') },
                splitLine: { show: false },
              },
            ]
          : {
              type: 'value',
              axisLabel: { color: colors.muted, fontSize: (isNarrow ? 10 : 11) + fDelta, formatter: (v: number) => formatY(v, unit) },
              splitLine: { lineStyle: { color: colors.splitLine, type: 'dashed' } },
            },
        series: series.map((s, idx) => {
          const color = mapColor(s.color, idx);
          const attachMarkLine = idx === 0 && markLineOption ? { markLine: markLineOption } : {};
          if (s.type === 'bar') {
            return {
              name: s.name,
              type: 'bar',
              stack: s.stack,
              yAxisIndex: s.yAxisIndex ?? 0,
              barMaxWidth: isNarrow ? 14 : 24,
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
            itemStyle: { color, borderColor: colors.pointBorder, borderWidth: 1.5 },
            ...attachMarkLine,
          };
        }),
      },
      true,
    );
  }, [ready, xData, series, unit, rightUnit, markLines, showYoY, isDark, isEn]);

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
