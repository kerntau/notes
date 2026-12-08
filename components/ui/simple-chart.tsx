'use client';

// 按需懒加载 ECharts 6：现代数据编辑双色体系（ink + cobalt）、轴标签 ≥12px、高对比度柱线与政策节点标线。

import { useEffect, useRef, useState } from 'react';
import type { ECharts } from 'echarts/core';
import { useUiSettings } from '@/lib/ui-settings';

// 现代湖北教育政务风高对比配色体系：藏青/亮蓝、青绿、浅蓝灰与暖金琥珀
const LIGHT_PALETTE = ['#1b457d', '#0f766e', 'rgba(20, 38, 72, 0.24)', '#e59a24', '#b93829'];
const DARK_PALETTE = ['#5b97ff', '#2dd4bf', 'rgba(238, 242, 248, 0.28)', '#eba738', '#f06a5a'];

const LIGHT_COLOR_MAP: Record<string, string> = {
  '#0064fa': '#1b457d',
  '#1c5bd6': '#1b457d',
  '#2b4eff': '#1b457d',
  '#00897b': '#0f766e',
  '#0f8564': '#0f766e',
  '#0f7a5a': '#0f766e',
  '#d46b17': '#141c2b',
  '#b45309': '#b45309',
  '#9fb3d1': 'rgba(27, 69, 125, 0.24)',
  '#cbd5e1': 'rgba(27, 69, 125, 0.24)',
  '#94a3b8': '#64748b',
  '#cf342b': '#b93829',
  '#0e0f11': '#141c2b',
};

const DARK_COLOR_MAP: Record<string, string> = {
  '#0064fa': '#5b97ff',
  '#1c5bd6': '#5b97ff',
  '#2b4eff': '#5b97ff',
  '#00897b': '#2dd4bf',
  '#0f8564': '#2dd4bf',
  '#0f7a5a': '#2dd4bf',
  '#d46b17': '#eef2f8',
  '#b45309': '#fbbf24',
  '#9fb3d1': 'rgba(154, 167, 188, 0.30)',
  '#cbd5e1': 'rgba(154, 167, 188, 0.30)',
  '#94a3b8': '#9aa7bc',
  '#cf342b': '#f06a5a',
  '#0e0f11': '#eef2f8',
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
  const { isDark, isEn, elderMode } = useUiSettings();
  const chartFontSize = elderMode ? 14 : 12;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const [layoutTier, setLayoutTier] = useState(0);

  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const resolveColor = (c?: string, idx = 0) => {
    const base = c ?? palette[idx % palette.length];
    const key = base.toLowerCase();
    return isDark ? (DARK_COLOR_MAP[key] ?? base) : (LIGHT_COLOR_MAP[key] ?? base);
  };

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
        ro = new ResizeObserver(() => {
          chartRef.current?.resize();
          const w = canvasRef.current?.clientWidth ?? 0;
          if (w > 0) {
            const nextTier = w < 480 ? 1 : w < 720 ? 2 : 3;
            setLayoutTier((prev) => (prev === nextTier ? prev : nextTier));
          }
        });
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

    const colors = isDark
      ? {
          fg: '#eef2f8',
          fgSub: '#9aa7bc',
          muted: '#9aa7bc',
          axisLine: '#2c3749',
          splitLine: '#1f2836',
          markLine: '#4a5a75',
          markBg: '#161c26',
          markBorder: '#2c3749',
          tooltipBg: '#161c26',
          tooltipBorder: '#2c3749',
          tooltipShadow: '0 10px 28px rgba(0, 0, 0, 0.5)',
          divider: '#253042',
          pointerShadow: 'rgba(91, 151, 255, 0.09)',
          pointerLine: 'rgba(91, 151, 255, 0.45)',
          pointBorder: '#161c26',
          up: '#2dd4bf',
          down: '#fbbf24',
        }
      : {
          fg: '#141c2b',
          fgSub: '#475569',
          muted: '#64748b',
          axisLine: '#d6deea',
          splitLine: '#edf1f7',
          markLine: '#7c8ca3',
          markBg: '#ffffff',
          markBorder: '#d6deea',
          tooltipBg: '#ffffff',
          tooltipBorder: '#cbd5e1',
          tooltipShadow: '0 8px 24px rgba(15, 29, 56, 0.12)',
          divider: '#e2e8f0',
          pointerShadow: 'rgba(27, 69, 125, 0.06)',
          pointerLine: 'rgba(27, 69, 125, 0.35)',
          pointBorder: '#ffffff',
          up: '#0f766e',
          down: '#b45309',
        };

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const computedFont =
      typeof window !== 'undefined'
        ? getComputedStyle(document.body).fontFamily
        : 'ui-sans-serif, system-ui, sans-serif';
    const hasRightAxis = Boolean(rightUnit) || series.some((s) => s.yAxisIndex === 1);
    const hasBar = series.some((s) => s.type === 'bar');
    const isNarrow = el.clientWidth > 0 && el.clientWidth < 480;

    const xStrings = xData.map((v) => String(v));
    const activeMarks = (markLines ?? []).filter((m) => xStrings.includes(String(m.x)));
    const markNoteByX = new Map(activeMarks.map((m) => [String(m.x), m.label]));

    const estimateLabelWidth = (text: string): number => {
      let units = 0;
      for (const ch of text) {
        units += ch.charCodeAt(0) > 255 ? 1 : 0.62;
      }
      return Math.ceil(units * chartFontSize + 18);
    };

    const plotWidth = Math.max(240, (el.clientWidth || 640) - (hasRightAxis ? 84 : 46));
    const n = xStrings.length;
    const getCenterPx = (xIdx: number): number => {
      if (n <= 1) return plotWidth / 2;
      return hasBar ? ((xIdx + 0.5) / n) * plotWidth : (xIdx / (n - 1)) * plotWidth;
    };

    const markMeta = activeMarks.map((m) => {
      const xIdx = xStrings.indexOf(String(m.x));
      const align: 'left' | 'center' | 'right' =
        xIdx >= n - 1 ? 'right' : xIdx === 0 ? 'left' : 'center';
      const cx = getCenterPx(xIdx);
      const w = estimateLabelWidth(m.label);
      const leftEdge = align === 'left' ? cx : align === 'right' ? cx - w : cx - w / 2;
      const rightEdge = align === 'left' ? cx + w : align === 'right' ? cx : cx + w / 2;
      return { m, xIdx, align, leftEdge, rightEdge, tier: 0 };
    });
    markMeta.sort((a, b) => a.xIdx - b.xIdx);
    let hasStaggeredMarks = false;
    const tierRightEdge: [number, number] = [-Infinity, -Infinity];
    for (let i = 0; i < markMeta.length; i++) {
      const cur = markMeta[i];
      if (cur.leftEdge - tierRightEdge[0] < 16) {
        cur.tier = 1;
        tierRightEdge[1] = Math.max(tierRightEdge[1], cur.rightEdge);
        hasStaggeredMarks = true;
      } else {
        cur.tier = 0;
        tierRightEdge[0] = Math.max(tierRightEdge[0], cur.rightEdge);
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
            lineStyle: { type: 'dashed' as const, width: 1, color: colors.markLine },
            label: {
              show: true,
              position: 'end' as const,
              rotate: 0,
              distance: 6,
              fontSize: chartFontSize,
              color: colors.fgSub,
              backgroundColor: colors.markBg,
              borderColor: colors.markBorder,
              borderWidth: 1,
              borderRadius: 4,
              padding: [3, 6],
            },
            data: markMeta.map(({ m, align, tier }) => {
              const mc = m.color ? resolveColor(m.color) : colors.fgSub;
              return {
                xAxis: String(m.x),
                lineStyle: m.color ? { color: mc, type: 'dashed' as const, width: 1 } : undefined,
                label: {
                  formatter: m.label,
                  color: mc,
                  align,
                  distance: tier === 1 ? 30 : 6,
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
        animationDuration: 300,
        animationDurationUpdate: 220,
        animationEasing: 'cubicOut',
        animationEasingUpdate: 'cubicOut',
        textStyle: {
          fontFamily: computedFont,
        },
        grid: {
          left: 2,
          right: hasRightAxis ? 4 : 8,
          top: activeMarks.length > 0 && !isNarrow ? (hasStaggeredMarks ? 68 : 42) : 16,
          bottom: 12,
          containLabel: true,
        },
        legend: { show: false },
        tooltip: {
          trigger: 'axis',
          confine: true,
          backgroundColor: colors.tooltipBg,
          borderColor: colors.tooltipBorder,
          borderWidth: 1,
          padding: [10, 12],
          extraCssText: `border-radius: 8px; box-shadow: ${colors.tooltipShadow};`,
          textStyle: { color: colors.fg, fontSize: chartFontSize },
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
                      yoyHtml = `<span style="margin-left:6px;font-size:12px;color:${cls};">${diff > 0 ? `+${diff}` : diff}pp</span>`;
                    }
                  } else if (prev > 0) {
                    const pct = Math.round(((val - prev) / prev) * 1000) / 10;
                    if (pct !== 0) {
                      const cls = pct > 0 ? colors.up : colors.down;
                      yoyHtml = `<span style="margin-left:6px;font-size:12px;color:${cls};">${pct > 0 ? `+${pct}%` : `${pct}%`}</span>`;
                    }
                  }
                }
              }

              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:4px;font-size:12px;">
                <span style="display:inline-flex;align-items:center;gap:6px;color:${colors.fgSub};">
                  <span style="width:8px;height:8px;border-radius:1px;background:${item.color};display:inline-block;"></span>
                  ${item.seriesName}
                </span>
                <span style="font-variant-numeric:tabular-nums;white-space:nowrap;">
                  <strong style="color:${colors.fg};">${valStr}</strong>${yoyHtml}
                </span>
              </div>`;
            });
            const noteHtml = note
              ? `<div style="margin-top:6px;padding-top:5px;border-top:1px solid ${colors.divider};font-size:12px;color:${colors.down};">${isEn ? 'Milestone: ' : '政策节点：'}${note}</div>`
              : '';
            const headerLabel = /^\d{4}$/.test(title) ? (isEn ? title : `${title} 年`) : title;
            return `<div style="font-weight:600;font-size:12px;color:${colors.fg};margin-bottom:4px;border-bottom:1px solid ${colors.divider};padding-bottom:4px;">${headerLabel}</div>${lines.join('')}${noteHtml}`;
          },
        },
        xAxis: {
          type: 'category',
          data: xStrings,
          boundaryGap: hasBar,
          axisTick: { show: false },
          axisLine: { lineStyle: { color: colors.axisLine, width: 1 } },
          axisLabel: {
            color: colors.muted,
            fontSize: chartFontSize,
            margin: 10,
            interval: isNarrow && xStrings.length > 6 ? 1 : 'auto',
          },
        },
        yAxis: hasRightAxis
          ? [
              {
                type: 'value',
                axisLabel: { color: colors.muted, fontSize: chartFontSize, formatter: (v: number) => formatY(v, unit) },
                splitLine: { lineStyle: { color: colors.splitLine, type: 'dashed' } },
              },
              {
                type: 'value',
                max: (rightUnit ?? '%') === '%' ? 100 : undefined,
                axisLabel: { color: colors.muted, fontSize: chartFontSize, formatter: (v: number) => formatY(v, rightUnit ?? '%') },
                splitLine: { show: false },
              },
            ]
          : {
              type: 'value',
              axisLabel: { color: colors.muted, fontSize: chartFontSize, formatter: (v: number) => formatY(v, unit) },
              splitLine: { lineStyle: { color: colors.splitLine, type: 'dashed' } },
            },
        series: series.map((s, idx) => {
          const color = resolveColor(s.color, idx);
          const attachMarkLine = idx === 0 && markLineOption ? { markLine: markLineOption } : {};

          if (s.type === 'bar') {
            return {
              name: s.name,
              type: 'bar',
              stack: s.stack,
              yAxisIndex: s.yAxisIndex ?? 0,
              barMaxWidth: isNarrow ? 16 : 26,
              data: s.data,
              itemStyle: {
                color,
                borderRadius: s.stack ? [0, 0, 0, 0] : [5, 5, 0, 0],
              },
              ...attachMarkLine,
            };
          }
          return {
            name: s.name,
            type: 'line',
            yAxisIndex: s.yAxisIndex ?? 0,
            data: s.data,
            smooth: 0.25,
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
  }, [ready, layoutTier, xData, series, unit, rightUnit, markLines, showYoY, isDark, isEn, chartFontSize]);

  return (
    <div ref={containerRef} className="w-full space-y-2">
      {/* 行内系列标签：替代 ECharts 默认图例，信息层次更紧凑清晰 */}
      {series.length > 0 && (
        <div className="tnum flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--c-fg-sub)]">
          {series.map((s, idx) => {
            const swatchColor = resolveColor(s.color, idx);
            const latestVal = [...s.data].reverse().find((v) => typeof v === 'number' && Number.isFinite(v));
            const u = s.unit ?? (s.yAxisIndex === 1 ? (rightUnit ?? '%') : unit);
            const valLabel =
              latestVal != null
                ? u === '%'
                  ? `${latestVal}%`
                  : latestVal.toLocaleString(isEn ? 'en-US' : 'zh-CN')
                : null;
            return (
              <span key={s.name} className="inline-flex items-center gap-2">
                <span
                  aria-hidden
                  className={
                    s.type === 'bar'
                      ? 'inline-block h-2.5 w-2.5 rounded-[1px]'
                      : s.dashed
                        ? 'inline-block h-0 w-3.5'
                        : 'inline-block h-[2.5px] w-3.5'
                  }
                  style={{
                    backgroundColor: s.dashed ? 'transparent' : swatchColor,
                    borderBottom: s.dashed ? `2px dashed ${swatchColor}` : undefined,
                  }}
                />
                <span className="font-medium text-[var(--c-fg)]">{s.name}</span>
                {valLabel && <span className="text-[var(--c-muted-fg)]">{valLabel}</span>}
              </span>
            );
          })}
        </div>
      )}

      <div className="relative w-full" style={{ height }}>
        {!ready && (
          <div
            aria-hidden
            className="absolute inset-0 flex items-end gap-2.5 rounded-sm bg-[var(--c-surface)]/70 p-4"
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
        <div ref={canvasRef} className="h-full w-full" />
      </div>
    </div>
  );
}
