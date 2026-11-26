// 图表注册中心与 ECharts 适配器。
// 输入统一为 AnalysisResult（长表），每种图表自行转换为 ECharts 所需结构；
// 页面不得写死任何图表数据。

import type { AnalysisColumn, AnalysisResult, AnalysisRow } from '@/lib/bi/types';

export type ChartTypeId =
  | 'line' | 'bar' | 'hbar' | 'stackedBar' | 'area'
  | 'pie' | 'donut' | 'scatter' | 'bubble'
  | 'heatmap' | 'treemap' | 'boxplot' | 'combo';

export type ChartRequirement = {
  id: ChartTypeId;
  label: string;
  icon: string;
  minMetrics: number;
  maxMetrics: number;
  minDims: number;
  maxDims: number;
  description: string;
  needsDistribution?: boolean;
};

export const CHART_TYPES: ChartRequirement[] = [
  { id: 'line', label: '折线图', icon: 'line', minMetrics: 1, maxMetrics: 2, minDims: 1, maxDims: 2, description: '按年份或类别看趋势；缺失值断线' },
  { id: 'area', label: '面积图', icon: 'area', minMetrics: 1, maxMetrics: 2, minDims: 1, maxDims: 2, description: '趋势 + 量级' },
  { id: 'bar', label: '柱状图', icon: 'bar', minMetrics: 1, maxMetrics: 2, minDims: 1, maxDims: 2, description: '类别对比' },
  { id: 'hbar', label: '横向柱状图', icon: 'hbar', minMetrics: 1, maxMetrics: 2, minDims: 1, maxDims: 2, description: '长名称排名' },
  { id: 'stackedBar', label: '堆叠柱状图', icon: 'stack', minMetrics: 1, maxMetrics: 2, minDims: 1, maxDims: 2, description: '结构构成' },
  { id: 'pie', label: '饼图', icon: 'pie', minMetrics: 1, maxMetrics: 1, minDims: 1, maxDims: 1, description: '单指标占比' },
  { id: 'donut', label: '环形图', icon: 'donut', minMetrics: 1, maxMetrics: 1, minDims: 1, maxDims: 1, description: '单指标占比（中空）' },
  { id: 'scatter', label: '散点图', icon: 'scatter', minMetrics: 2, maxMetrics: 2, minDims: 1, maxDims: 2, description: '两指标相关性' },
  { id: 'bubble', label: '气泡图', icon: 'bubble', minMetrics: 3, maxMetrics: 3, minDims: 1, maxDims: 2, description: '三指标：X、Y、大小' },
  { id: 'heatmap', label: '热力图', icon: 'heatmap', minMetrics: 1, maxMetrics: 1, minDims: 2, maxDims: 2, description: '两维度交叉强度' },
  { id: 'treemap', label: '矩形树图', icon: 'treemap', minMetrics: 1, maxMetrics: 1, minDims: 1, maxDims: 2, description: '层级面积占比' },
  { id: 'boxplot', label: '箱线图', icon: 'boxplot', minMetrics: 1, maxMetrics: 1, minDims: 1, maxDims: 1, description: '分布与离群值', needsDistribution: true },
  { id: 'combo', label: '组合图', icon: 'combo', minMetrics: 2, maxMetrics: 2, minDims: 1, maxDims: 1, description: '柱 + 线，双轴' },
];

export const PALETTE = [
  '#0e7490', '#2563eb', '#d97706', '#7c3aed', '#059669', '#dc2626',
  '#0891b2', '#65a30d', '#9333ea', '#ea580c', '#475569', '#be123c',
];

type Option = Record<string, any>;

const formatterCache = new Map<string, Intl.NumberFormat>();
function nf(precision: number): Intl.NumberFormat {
  const key = String(precision);
  let f = formatterCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: precision, minimumFractionDigits: 0 });
    formatterCache.set(key, f);
  }
  return f;
}

export function formatNumber(value: unknown, precision = 0): string {
  if (value === null || value === undefined || value === '') return '未公布';
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return nf(precision).format(n);
}

export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100000000) return `${(value / 100000000).toFixed(1)}亿`;
  if (abs >= 10000) return `${(value / 10000).toFixed(abs >= 100000 ? 0 : 1)}万`;
  if (abs >= 1000) return `${(value / 1000).toFixed(abs >= 10000 ? 0 : 1)}千`;
  return String(Math.round(value * 100) / 100);
}

const dimsOf = (result: AnalysisResult): AnalysisColumn[] => result.columns.filter((c) => c.type === 'dimension');
const metricsOf = (result: AnalysisResult): AnalysisColumn[] => result.columns.filter((c) => c.type === 'metric');
const unitOf = (c: AnalysisColumn) => (c.unit ? `（${c.unit}）` : '');

function uniqueValues(rows: AnalysisRow[], id: string): (string | number)[] {
  const seen = new Set<string>();
  const out: (string | number)[] = [];
  for (const r of rows) {
    const v = r[id];
    if (v === null || v === undefined) continue;
    const k = String(v);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(v);
  }
  return out;
}

function valueOf(row: AnalysisRow | undefined, id: string): number | null {
  if (!row) return null;
  const v = row[id];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function baseOption(): Option {
  return {
    color: PALETTE,
    animationDuration: 260,
    textStyle: { fontFamily: 'inherit', color: '#334155', fontSize: 12 },
    aria: { enabled: true },
    legend: {
      type: 'scroll', top: 0, left: 0, right: 0,
      itemWidth: 10, itemHeight: 10, itemGap: 12,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    tooltip: {
      trigger: 'axis', confine: true,
      backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1,
      textStyle: { color: '#0f172a', fontSize: 12 },
      axisPointer: { type: 'shadow' },
    },
    grid: { left: 12, right: 22, top: 44, bottom: 12, containLabel: true },
  };
}

function categoryAxis(data: (string | number)[], rotate = 0, name?: string): Option {
  return {
    type: 'category',
    data,
    name,
    nameTextStyle: { color: '#64748b', fontSize: 11 },
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#cbd5e1' } },
    axisLabel: { color: '#64748b', fontSize: 11, interval: 'auto', hideOverlap: true, rotate, width: 110, overflow: 'truncate' },
  };
}

function valueAxis(name: string | undefined, compact = true): Option {
  return {
    type: 'value',
    name,
    nameTextStyle: { color: '#64748b', fontSize: 11, align: 'left' },
    axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => (compact ? formatCompact(v) : formatNumber(v)) },
    splitLine: { lineStyle: { color: '#e2e8f0', type: 'dashed' } },
  };
}

function metricWarnings(metrics: AnalysisColumn[]): string | undefined {
  const units = new Set(metrics.map((m) => m.unit ?? ''));
  if (units.size > 1) return `所选指标单位不一致（${[...units].filter(Boolean).join(' / ')}），共用坐标轴时请谨慎比较`;
  return undefined;
}

function lineSeries(result: AnalysisResult, area: boolean): { option: Option; warning?: string } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const xDim = dims[0];
  const sDim = dims[1];
  const xValues = uniqueValues(result.rows, xDim.id);
  const byX = new Map<string, AnalysisRow[]>();
  for (const row of result.rows) {
    const k = String(row[xDim.id]);
    const list = byX.get(k) ?? [];
    list.push(row);
    byX.set(k, list);
  }

  let series: Option[] = [];
  const warnings: string[] = [];
  if (sDim) {
    const allS = uniqueValues(result.rows, sDim.id);
    const sValues = allS
      .map((s) => {
        let total = 0;
        for (const row of result.rows) {
          if (String(row[sDim.id]) === String(s)) total += valueOf(row, metrics[0].id) ?? 0;
        }
        return { s, total };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 12)
      .map((x) => x.s);
    if (allS.length > 12) warnings.push(`系列过多（${allS.length} 个），仅显示计划量前 12 个；可增加筛选`);
    series = sValues.flatMap((s) => metrics.map((m) => {
      const data = xValues.map((x) => {
        const row = (byX.get(String(x)) ?? []).find((r) => String(r[sDim.id]) === String(s));
        return valueOf(row, m.id);
      });
      return {
        type: 'line',
        name: metrics.length > 1 ? `${s} · ${m.label}` : String(s),
        data,
        smooth: false,
        showSymbol: xValues.length <= 30,
        symbolSize: 5,
        connectNulls: false,
        areaStyle: area ? { opacity: 0.12 } : undefined,
        emphasis: { focus: 'series' },
      };
    }));
  } else {
    series = metrics.map((m) => ({
      type: 'line',
      name: m.label,
      data: xValues.map((x) => valueOf(byX.get(String(x))?.[0], m.id)),
      smooth: false,
      showSymbol: xValues.length <= 30,
      symbolSize: 5,
      connectNulls: false,
      areaStyle: area ? { opacity: 0.12 } : undefined,
      emphasis: { focus: 'series' },
    }));
  }

  const warn = [metricWarnings(metrics), ...warnings].filter(Boolean).join('；') || undefined;
  return {
    option: {
      ...baseOption(),
      tooltip: { ...baseOption().tooltip, trigger: 'axis', axisPointer: { type: 'line' } },
      xAxis: { ...categoryAxis(xValues, xValues.length > 12 ? 28 : 0), boundaryGap: false },
      yAxis: valueAxis(metrics[0] ? `${metrics[0].label}${unitOf(metrics[0])}` : undefined),
      dataZoom: xValues.length > 15 ? [{ type: 'inside', throttle: 50 }] : undefined,
      series,
    },
    warning: warn,
  };
}

function barSeries(result: AnalysisResult, horizontal: boolean, stacked: boolean): { option: Option; warning?: string } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const catDim = dims[0];
  const sDim = dims[1];
  const categories = uniqueValues(result.rows, catDim.id);
  const byCat = new Map<string, AnalysisRow[]>();
  for (const row of result.rows) {
    const k = String(row[catDim.id]);
    const list = byCat.get(k) ?? [];
    list.push(row);
    byCat.set(k, list);
  }

  let series: Option[] = [];
  const warnings: string[] = [];
  if (sDim) {
    const allS = uniqueValues(result.rows, sDim.id);
    const m = metrics[0];
    const sValues = allS
      .map((s) => {
        let total = 0;
        for (const row of result.rows) {
          if (String(row[sDim.id]) === String(s)) total += valueOf(row, m.id) ?? 0;
        }
        return { s, total };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 20)
      .map((x) => x.s);
    if (allS.length > 20) warnings.push(`系列过多（${allS.length} 个），仅显示计划量前 20 个；可增加筛选`);
    series = sValues.map((s) => ({
      type: 'bar',
      name: String(s),
      stack: stacked ? 'total' : undefined,
      barMaxWidth: 26,
      data: categories.map((c) => {
        const row = (byCat.get(String(c)) ?? []).find((r) => String(r[sDim.id]) === String(s));
        return valueOf(row, m.id);
      }),
      emphasis: { focus: 'series' },
    }));
    if (metrics.length > 1) warnings.push('存在第二维度时仅使用第一个指标绘制');
  } else {
    series = metrics.map((m) => ({
      type: 'bar',
      name: m.label,
      stack: stacked ? 'total' : undefined,
      barMaxWidth: 26,
      data: categories.map((c) => valueOf(byCat.get(String(c))?.[0], m.id)),
      emphasis: { focus: 'series' },
    }));
  }
  const unitWarn = metricWarnings(metrics);
  if (unitWarn) warnings.push(unitWarn);

  const catAxis = categoryAxis(categories, !horizontal && categories.length > 8 ? 30 : 0);
  const valAxis = valueAxis(metrics[0] ? `${metrics[0].label}${unitOf(metrics[0])}` : undefined);
  return {
    option: {
      ...baseOption(),
      xAxis: horizontal ? valAxis : catAxis,
      yAxis: horizontal ? { ...catAxis, inverse: true } : valAxis,
      series,
    },
    warning: warnings.length ? warnings.join('；') : undefined,
  };
}

function pieSeries(result: AnalysisResult, donut: boolean): { option: Option } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const dim = dims[0];
  const metric = metrics[0];
  const data = result.rows
    .map((r) => ({ name: String(r[dim.id] ?? '未公布'), value: valueOf(r, metric.id) }))
    .filter((d): d is { name: string; value: number } => d.value !== null && d.value !== 0);
  if (!data.length) throw new Error('当前结果没有可绘制的数值；缺失值不会按 0 计');
  const total = data.reduce((s, d) => s + d.value, 0);
  return {
    option: {
      ...baseOption(),
      tooltip: {
        ...baseOption().tooltip,
        trigger: 'item',
        formatter: (p: any) => `${p.name}<br/>${metric.label}：${formatNumber(p.value, metric.precision ?? 0)} ${metric.unit ?? ''}<br/>占比：${total ? ((p.value / total) * 100).toFixed(1) : '未公布'}%`,
      },
      legend: { type: 'scroll', orient: 'vertical', right: 0, top: 'middle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11, color: '#475569' } },
      series: [{
        type: 'pie',
        name: metric.label,
        radius: donut ? ['46%', '70%'] : '68%',
        center: ['42%', '52%'],
        data,
        itemStyle: { borderColor: '#fff', borderWidth: 1 },
        label: { fontSize: 11, color: '#475569', formatter: (p: any) => `${p.name}\n${formatNumber(p.value, metric.precision ?? 0)}${metric.unit ?? ''} · ${p.percent}%` },
        labelLine: { length: 10, length2: 8 },
        emphasis: { focus: 'self' },
      }],
    },
  };
}

function scatterSeries(result: AnalysisResult, bubble: boolean): { option: Option; warning?: string } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const [xM, yM, sizeM] = metrics;
  const sDim = dims[1];
  const sizeValues = bubble ? result.rows.map((r) => valueOf(r, sizeM.id)).filter((v): v is number => v !== null) : [];
  const sizeMin = sizeValues.length ? Math.min(...sizeValues) : 0;
  const sizeMax = sizeValues.length ? Math.max(...sizeValues) : 1;
  const sizeOf = (v: number | null) => {
    if (!bubble) return 10;
    if (v === null) return 8;
    if (sizeMax === sizeMin) return 18;
    return 8 + ((v - sizeMin) / (sizeMax - sizeMin)) * 30;
  };

  const groups = new Map<string, AnalysisRow[]>();
  for (const row of result.rows) {
    const k = sDim ? String(row[sDim.id]) : result.meta.datasetLabel;
    const list = groups.get(k) ?? [];
    list.push(row);
    groups.set(k, list);
  }

  const series: Option[] = [];
  for (const [name, list] of groups) {
    const data = list.map((row) => {
      const x = valueOf(row, xM.id);
      const y = valueOf(row, yM.id);
      if (x === null || y === null) return null;
      const dimMap: Record<string, string | number> = {};
      for (const d of dims) dimMap[d.id] = row[d.id] as string | number;
      const label = dims.map((d) => String(row[d.id] ?? '')).join(' / ');
      const value = bubble ? [x, y, valueOf(row, sizeM.id)] : [x, y];
      return { value, name: label, __dims: dimMap, __size: bubble ? valueOf(row, sizeM.id) : null };
    }).filter(Boolean);
    if (!data.length) continue;
    series.push({
      type: 'scatter',
      name,
      data,
      symbolSize: (val: any, params: any) => sizeOf(params?.data?.__size ?? null),
      emphasis: { focus: 'series' },
    });
  }
  if (!series.length) throw new Error('当前结果没有同时具备 X/Y 数值的记录');

  return {
    option: {
      ...baseOption(),
      tooltip: {
        ...baseOption().tooltip,
        trigger: 'item',
        formatter: (p: any) => {
          const d = p.data ?? {};
          const dimsText = d.__dims ? Object.entries(d.__dims).map(([k, v]) => `${k}：${v}`).join('<br/>') : '';
          const sizeText = bubble ? `<br/>${sizeM.label}：${formatNumber(d.__size, sizeM.precision ?? 0)} ${sizeM.unit ?? ''}` : '';
          return `${dimsText}<br/>${xM.label}：${formatNumber(d.value?.[0], xM.precision ?? 0)} ${xM.unit ?? ''}<br/>${yM.label}：${formatNumber(d.value?.[1], yM.precision ?? 0)} ${yM.unit ?? ''}${sizeText}`;
        },
      },
      grid: { ...baseOption().grid, bottom: 28 },
      xAxis: { ...valueAxis(`${xM.label}${unitOf(xM)}`), scale: true },
      yAxis: { ...valueAxis(`${yM.label}${unitOf(yM)}`), scale: true },
      series,
    },
    warning: groups.size > 12 ? `系列过多（${groups.size} 个），建议增加筛选` : undefined,
  };
}

function heatmapSeries(result: AnalysisResult): { option: Option } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const [xD, yD] = dims;
  const m = metrics[0];
  const xValues = uniqueValues(result.rows, xD.id);
  const yValues = uniqueValues(result.rows, yD.id);
  const xIndex = new Map(xValues.map((v, i) => [String(v), i]));
  const yIndex = new Map(yValues.map((v, i) => [String(v), i]));
  const values: number[] = [];
  const data = result.rows.map((row) => {
    const x = xIndex.get(String(row[xD.id]));
    const y = yIndex.get(String(row[yD.id]));
    const v = valueOf(row, m.id);
    if (x === undefined || y === undefined || v === null) return null;
    values.push(v);
    return { value: [x, y, v], __dims: { [xD.id]: row[xD.id], [yD.id]: row[yD.id] } };
  }).filter(Boolean);
  if (!data.length) throw new Error('当前结果没有可绘制的数值');
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    option: {
      ...baseOption(),
      tooltip: {
        ...baseOption().tooltip,
        trigger: 'item',
        formatter: (p: any) => {
          const d = p.data?.__dims ?? {};
          return `${Object.entries(d).map(([k, v]) => `${k}：${v}`).join('<br/>')}<br/>${m.label}：${formatNumber(p.data?.value?.[2], m.precision ?? 0)} ${m.unit ?? ''}`;
        },
      },
      grid: { ...baseOption().grid, bottom: 56, top: 28 },
      xAxis: categoryAxis(xValues, xValues.length > 10 ? 30 : 0),
      yAxis: { ...categoryAxis(yValues), axisLabel: { ...categoryAxis(yValues).axisLabel, width: 100 } },
      visualMap: {
        min, max: min === max ? min + 1 : max,
        calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
        textStyle: { fontSize: 10, color: '#64748b' },
        inRange: { color: ['#e0f2fe', '#7dd3fc', '#0e7490'] },
      },
      series: [{
        type: 'heatmap',
        data,
        label: { show: data.length <= 60, fontSize: 10, formatter: (p: any) => formatCompact(p.data?.value?.[2] ?? 0) },
        emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(15,23,42,.25)' } },
      }],
    },
  };
}

function treemapSeries(result: AnalysisResult): { option: Option } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const m = metrics[0];
  const d0 = dims[0];
  const d1 = dims[1];
  let data: Option[] = [];
  if (d1) {
    const groups = new Map<string, Option[]>();
    for (const row of result.rows) {
      const v = valueOf(row, m.id);
      if (v === null) continue;
      const parent = String(row[d0.id] ?? '未公布');
      const child = String(row[d1.id] ?? '未公布');
      const list = groups.get(parent) ?? [];
      list.push({ name: child, value: v, __dims: { [d0.id]: parent, [d1.id]: child } });
      groups.set(parent, list);
    }
    data = [...groups.entries()].map(([name, children]) => ({ name, children, __dims: { [d0.id]: name } }));
  } else {
    data = result.rows.map((row) => {
      const v = valueOf(row, m.id);
      if (v === null) return null;
      const name = String(row[d0.id] ?? '未公布');
      return { name, value: v, __dims: { [d0.id]: name } };
    }).filter(Boolean) as Option[];
  }
  if (!data.length) throw new Error('当前结果没有可绘制的数值');
  return {
    option: {
      ...baseOption(),
      tooltip: {
        ...baseOption().tooltip,
        trigger: 'item',
        formatter: (p: any) => {
          const d = p.data?.__dims ?? {};
          return `${Object.entries(d).map(([k, v]) => `${k}：${v}`).join('<br/>')}<br/>${m.label}：${formatNumber(p.value, m.precision ?? 0)} ${m.unit ?? ''}`;
        },
      },
      series: [{
        type: 'treemap',
        data,
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        left: 0, right: 0, top: 8, bottom: 0,
        label: { show: true, fontSize: 11, color: '#fff', formatter: (p: any) => `${p.name}\n${formatCompact(p.value ?? 0)}` },
        upperLabel: { show: Boolean(d1), height: 18, fontSize: 11, color: '#fff' },
        itemStyle: { borderColor: '#fff', borderWidth: 1, gapWidth: 1 },
        levels: d1 ? [
          { itemStyle: { borderWidth: 0, gapWidth: 2 } },
          { colorSaturation: [0.35, 0.55], itemStyle: { borderWidth: 1, gapWidth: 1 } },
        ] : undefined,
      }],
    },
  };
}

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
}

function boxplotSeries(result: AnalysisResult): { option: Option; warning?: string } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const dim = dims[0];
  const m = metrics[0];
  if (!result.distributions) throw new Error('箱线图需要原始分布；请在查询中启用分布统计');
  const allCategories = uniqueValues(result.rows, dim.id);
  const categories: (string | number)[] = [];
  const boxes: number[][] = [];
  const outliers: { value: [number, number] }[] = [];
  let skipped = 0;
  for (const category of allCategories) {
    const key = String(category);
    const values = (result.distributions[key] ?? []).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (!values.length) { skipped++; continue; }
    const i = categories.length;
    categories.push(category);
    const q1 = quantile(values, 0.25);
    const med = quantile(values, 0.5);
    const q3 = quantile(values, 0.75);
    const iqr = q3 - q1;
    const lowBound = q1 - 1.5 * iqr;
    const highBound = q3 + 1.5 * iqr;
    const whiskerLow = values.find((v) => v >= lowBound) ?? values[0];
    const whiskerHigh = [...values].reverse().find((v) => v <= highBound) ?? values[values.length - 1];
    boxes.push([whiskerLow, q1, med, q3, whiskerHigh]);
    for (const v of values) {
      if (v < whiskerLow || v > whiskerHigh) outliers.push({ value: [i, v] });
    }
  }
  if (!boxes.length) throw new Error('当前结果没有可用的原始分布');
  return {
    option: {
      ...baseOption(),
      tooltip: {
        ...baseOption().tooltip,
        trigger: 'item',
        formatter: (p: any) => {
          if (p.seriesType === 'scatter') return `离群值：${formatNumber(p.value?.[1], m.precision ?? 0)} ${m.unit ?? ''}`;
          const v = p.value ?? [];
          return `${p.name}<br/>最小 ${formatNumber(v[0], m.precision ?? 0)}<br/>Q1 ${formatNumber(v[1], m.precision ?? 0)}<br/>中位数 ${formatNumber(v[2], m.precision ?? 0)}<br/>Q3 ${formatNumber(v[3], m.precision ?? 0)}<br/>最大 ${formatNumber(v[4], m.precision ?? 0)}`;
        },
      },
      xAxis: categoryAxis(categories, categories.length > 10 ? 30 : 0),
      yAxis: valueAxis(`${m.label}${unitOf(m)}`),
      series: [
        { type: 'boxplot', name: m.label, data: boxes, boxWidth: ['20%', '45%'], itemStyle: { borderColor: '#0e7490' }, emphasis: { itemStyle: { borderColor: '#2563eb' } } },
        { type: 'scatter', name: '离群值', data: outliers, symbolSize: 4, itemStyle: { color: '#dc2626' } },
      ],
    },
    warning: `${skipped ? `有 ${skipped} 个分组无原始分布，已省略；` : ''}箱线图基于查询命中的原始记录；缺失值不参与分布`,
  };
}

function comboSeries(result: AnalysisResult): { option: Option; warning?: string } {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const dim = dims[0];
  const categories = uniqueValues(result.rows, dim.id);
  const byCat = new Map(result.rows.map((r) => [String(r[dim.id]), r]));
  const [barM, lineM] = metrics;
  return {
    option: {
      ...baseOption(),
      xAxis: categoryAxis(categories, categories.length > 12 ? 30 : 0),
      yAxis: [
        valueAxis(`${barM.label}${unitOf(barM)}`),
        { ...valueAxis(`${lineM.label}${unitOf(lineM)}`), splitLine: { show: false } },
      ],
      series: [
        { type: 'bar', name: barM.label, data: categories.map((c) => valueOf(byCat.get(String(c)), barM.id)), barMaxWidth: 26, yAxisIndex: 0 },
        { type: 'line', name: lineM.label, data: categories.map((c) => valueOf(byCat.get(String(c)), lineM.id)), yAxisIndex: 1, smooth: false, symbolSize: 5, connectNulls: false },
      ],
    },
  };
}

export type ChartBuild = { option: Option; warning?: string };

export function getChartRequirement(type: ChartTypeId): ChartRequirement {
  const r = CHART_TYPES.find((c) => c.id === type);
  if (!r) throw new Error(`未知图表类型：${type}`);
  return r;
}

export function checkChartCompatibility(type: ChartTypeId, dimCount: number, metricCount: number): string | null {
  const r = getChartRequirement(type);
  if (metricCount < r.minMetrics) return `${r.label}至少需要 ${r.minMetrics} 个指标`;
  if (dimCount < r.minDims) return `${r.label}至少需要 ${r.minDims} 个分组维度`;
  return null;
}

export function buildChartOption(type: ChartTypeId, result: AnalysisResult): ChartBuild {
  const dims = dimsOf(result);
  const metrics = metricsOf(result);
  const err = checkChartCompatibility(type, dims.length, metrics.length);
  if (err) throw new Error(err);
  switch (type) {
    case 'line': return lineSeries(result, false);
    case 'area': return lineSeries(result, true);
    case 'bar': return barSeries(result, false, false);
    case 'hbar': return barSeries(result, true, false);
    case 'stackedBar': return barSeries(result, false, true);
    case 'pie': return pieSeries(result, false);
    case 'donut': return pieSeries(result, true);
    case 'scatter': return scatterSeries(result, false);
    case 'bubble': return scatterSeries(result, true);
    case 'heatmap': return heatmapSeries(result);
    case 'treemap': return treemapSeries(result);
    case 'boxplot': return boxplotSeries(result);
    case 'combo': return comboSeries(result);
    default: throw new Error(`未知图表类型：${type}`);
  }
}
