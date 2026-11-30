'use client';

// 按需懒加载 ECharts 6：现代数据编辑双色体系（ink + cobalt）、轴标签 ≥12px、高对比度柱线与政策节点标线。

import { useEffect, useRef, useState } from 'react';
import type { ECharts } from 'echarts/core';
import { useUiSettings } from '@/lib/ui-settings';

// 双色克制体系：主系列钴蓝 / 墨色，辅系列 30% 透明度，第三系列用墨色虚线或语义色
const LIGHT_PALETTE = ['#2b4eff', '#0e0f11', 'rgba(14, 15, 17, 0.30)', '#0f7a5a', '#b45309'];
const DARK_PALETTE = ['#7c93ff', '#f4f4f2', 'rgba(244, 244, 242, 0.32)', '#4ade9e', '#f0b429'];

// 将传入的旧色值或语义色统一映射为高对比度现代编辑色板（消除发灰的低对比度灰柱）
const LIGHT_COLOR_MAP: Record<string, string> = {
  '#1c5bd6': '#2b4eff',
  '#2b4eff': '#2b4eff',
  '#0f8564': '#2b4eff',
  '#0f7a5a': '#0f7a5a',
  '#d46b17': '#0e0f11',
  '#b45309': '#b45309',
  '#9fb3d1': 'rgba(14, 15, 17, 0.28)',
  '#cbd5e1': 'rgba(14, 15, 17, 0.28)',
  '#94a3b8': '#5a5f66',
  '#cf342b': '#c8332b',
  '#0e0f11': '#0e0f11',
};

const DARK_COLOR_MAP: Record<string, string> = {
  '#1c5bd6': '#7c93ff',
  '#2b4eff': '#7c93ff',
  '#0f8564': '#7c93ff',
  '#0f7a5a': '#4ade9e',
  '#d46b17': '#f4f4f2',
  '#b45309': '#f0b429',
  '#9fb3d1': 'rgba(244, 244, 242, 0.30)',
  '#cbd5e1': 'rgba(244, 244, 242, 0.30)',
  '#94a3b8': '#a3a6ad',
  '#cf342b': '#f87171',
  '#0e0f11': '#f4f4f2',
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

    const colors = isDark
      ? {
          fg: '#f4f4f2',
          fgSub: '#a3a6ad',
          muted: '#a3a6ad',
          axisLine: '#3a3d42',
          splitLine: '#24262b',
          markLine: '#5a5f66',
          markBg: '#1b1c20',
          markBorder: '#3a3d42',
          tooltipBg: '#1b1c20',
          tooltipBorder: '#3a3d42',
          tooltipShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          divider: '#2a2c30',
          pointerShadow: 'rgba(124, 147, 255, 0.08)',
          pointerLine: 'rgba(124, 147, 255, 0.45)',
          pointBorder: '#1b1c20',
          up: '#4ade9e',
          down: '#f0b429',
        }
      : {
          fg: '#0e0f11',
          fgSub: '#5a5f66',
          muted: '#5a5f66',
          axisLine: '#d9dad7',
          splitLine: '#ecece9',
          markLine: '#8a8f98',
          markBg: '#ffffff',
          markBorder: '#d9dad7',
          tooltipBg: '#ffffff',
          tooltipBorder: '#c9cbc7',
          tooltipShadow: '0 8px 24px rgba(14, 15, 17, 0.1)',
          divider: '#e3e4e2',
          pointerShadow: 'rgba(43, 78, 255, 0.05)',
          pointerLine: 'rgba(43, 78, 255, 0.35)',
          pointBorder: '#ffffff',
          up: '#0f7a5a',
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
    const isNarrow = el.clientWidth > 0 && el.clientWidth < 480;

    const xStrings = xData.map((v) => String(v));
    const activeMarks = (markLines ?? []).filter((m) => xStrings.includes(String(m.x)));
    const markNoteByX = new Map(activeMarks.map((m) => [String(m.x), m.label]));

    const plotWidth = Math.max(240, (el.clientWidth || 640) - (hasRightAxis ? 96 : 58));
    const stepPx = xStrings.length > 1 ? plotWidth / (xStrings.length - 1) : plotWidth;
    const markMeta = activeMarks.map((m) => {
      const xIdx = xStrings.indexOf(String(m.x));
      return { m, xIdx, px: xIdx * stepPx, tier: 0 };
    });
    markMeta.sort((a, b) => a.xIdx - b.xIdx);
    let hasStaggeredMarks = false;
    for (let i = 1; i < markMeta.length; i++) {
      if (markMeta[i].px - markMeta[i - 1].px < 146 && markMeta[i - 1].tier === 0) {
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
            lineStyle: { type: 'dashed' as const, width: 1, color: colors.markLine },
            label: {
              show: true,
              position: 'end' as const,
              rotate: 0,
              distance: 6,
              fontSize: 12,
              color: colors.fgSub,
              backgroundColor: colors.markBg,
              borderColor: colors.markBorder,
              borderWidth: 1,
              borderRadius: 2,
              padding: [3, 6],
            },
            data: markMeta.map(({ m, xIdx, tier }) => {
              const mc = m.color ? resolveColor(m.color) : colors.fgSub;
              const align =
                xIdx >= xStrings.length - 1
                  ? ('right' as const)
                  : xIdx === 0
                    ? ('left' as const)
                    : ('center' as const);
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
          left: isNarrow ? 4 : 8,
          right: hasRightAxis ? (isNarrow ? 6 : 12) : (isNarrow ? 8 : 14),
          top: activeMarks.length > 0 && !isNarrow ? (hasStaggeredMarks ? 68 : 44) : 18,
          bottom: 4,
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
          extraCssText: `border-radius: 4px; box-shadow: ${colors.tooltipShadow};`,
          textStyle: { color: colors.fg, fontSize: 12 },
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
          boundaryGap: series.some((s) => s.type === 'bar'),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: colors.axisLine, width: 1 } },
          axisLabel: {
            color: colors.muted,
            fontSize: 12,
            interval: isNarrow && xStrings.length > 6 ? 1 : 'auto',
          },
        },
        yAxis: hasRightAxis
          ? [
              {
                type: 'value',
                axisLabel: { color: colors.muted, fontSize: 12, formatter: (v: number) => formatY(v, unit) },
                splitLine: { lineStyle: { color: colors.splitLine, type: 'solid' } },
              },
              {
                type: 'value',
                max: (rightUnit ?? '%') === '%' ? 100 : undefined,
                axisLabel: { color: colors.muted, fontSize: 12, formatter: (v: number) => formatY(v, rightUnit ?? '%') },
                splitLine: { show: false },
              },
            ]
          : {
              type: 'value',
              axisLabel: { color: colors.muted, fontSize: 12, formatter: (v: number) => formatY(v, unit) },
              splitLine: { lineStyle: { color: colors.splitLine, type: 'solid' } },
            },
        series: series.map((s, idx) => {
          const color = resolveColor(s.color, idx);
          const attachMarkLine = idx === 0 && markLineOption ? { markLine: markLineOption } : {};
          const lastValidIdx = s.data.reduce<number>((acc, v, i) => (typeof v === 'number' && Number.isFinite(v) ? i : acc), -1);
          const u = s.unit ?? (s.yAxisIndex === 1 ? (rightUnit ?? '%') : unit);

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
                borderRadius: s.stack ? [0, 0, 0, 0] : [2, 2, 0, 0],
              },
              ...attachMarkLine,
            };
          }
          return {
            name: s.name,
            type: 'line',
            yAxisIndex: s.yAxisIndex ?? 0,
            data: s.data.map((val, di) =>
              di === lastValidIdx && val !== null && !isNarrow && series.length <= 2
                ? {
                    value: val,
                  label: {
                    show: true,
                    position: 'left' as const,
                    distance: 8,
                    offset: [0, -10],
                    fontSize: 12,
                    fontWeight: 600,
                    color,
                    backgroundColor: colors.tooltipBg,
                    padding: [1, 4],
                    borderRadius: 2,
                    formatter: () => formatY(val, u),
                  },
                  }
                : val,
            ),
            smooth: 0.1,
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
                  className={s.type === 'bar' ? 'inline-block h-2.5 w-2.5 rounded-[1px]' : 'inline-block h-[2.5px] w-3.5'}
                  style={{
                    backgroundColor: swatchColor,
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
