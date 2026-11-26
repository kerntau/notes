import { describe, expect, it } from 'vitest';
import { buildChartOption, CHART_TYPES, checkChartCompatibility } from '../lib/charts/options';
import type { AnalysisResult } from '../lib/bi/types';

const dims = [
  { id: 'year', label: '年份', type: 'dimension' as const, dimensionType: 'year' as const },
  { id: 'type', label: '办学性质', type: 'dimension' as const, dimensionType: 'enum' as const },
];
const metrics = [
  { id: 'plans.planTotal', label: '招生计划数', type: 'metric' as const, unit: '人' },
  { id: 'plans.admitted', label: '录取人数', type: 'metric' as const, unit: '人' },
  { id: 'plans.tuitionAvg', label: '平均学费', type: 'metric' as const, unit: '元/年' },
];

function make(overrides: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    dataset: 'plans',
    columns: [...dims, ...metrics],
    rows: [
      { year: 2020, type: '公办', 'plans.planTotal': 100, 'plans.admitted': 50, 'plans.tuitionAvg': 5000 },
      { year: 2020, type: '民办', 'plans.planTotal': 200, 'plans.admitted': null, 'plans.tuitionAvg': 20000 },
      { year: 2021, type: '公办', 'plans.planTotal': 120, 'plans.admitted': 60, 'plans.tuitionAvg': 5200 },
      { year: 2021, type: '民办', 'plans.planTotal': 260, 'plans.admitted': 100, 'plans.tuitionAvg': 21000 },
    ],
    sourceRows: 4,
    groupCount: 4,
    rowCount: 4,
    meta: {
      query: { dataset: 'plans', metrics: [], dimensions: [], filters: [], limit: null },
      datasetLabel: '招生计划',
      grain: '年份 × 院校 × 专业 × 计划类别',
      metricCoverage: {},
      missingRows: 0,
      notes: [],
      caliber: [],
      sources: [],
      elapsedMs: 1,
    },
    distributions: {
      '2020': [10, 20, 30, 40, 50, 100],
      '2021': [15, 25, 35, 45, 55, 65],
    },
    ...overrides,
  };
}

const common = make();
const oneDim = make({ columns: [dims[0], metrics[0]] });
const oneMetric = make({ columns: [...dims, metrics[0]] });
const twoMetrics = make({ columns: [...dims, metrics[0], metrics[1]] });

describe('图表适配器', () => {
  it('13 类图表都有注册项', () => {
    expect(CHART_TYPES).toHaveLength(13);
  });

  it('折线/面积/柱状/横向/堆叠可生成 series', () => {
    const two = make({ columns: [...dims, metrics[0], metrics[1]] });
    for (const type of ['line', 'area', 'bar', 'hbar', 'stackedBar'] as const) {
      const b = buildChartOption(type, two);
      expect(Array.isArray((b.option as any).series)).toBe(true);
      expect((b.option as any).series.length).toBeGreaterThan(0);
    }
  });

  it('饼图/环形图跳过缺失值', () => {
    const b = buildChartOption('pie', oneDim);
    const data = (b.option as any).series[0].data;
    expect(data).toHaveLength(4);
    expect(data.every((d: any) => typeof d.value === 'number')).toBe(true);
  });

  it('散点/气泡需要 2/3 个指标', () => {
    expect(checkChartCompatibility('scatter', 1, 1)).toContain('至少需要 2 个指标');
    const s = buildChartOption('scatter', twoMetrics);
    expect((s.option as any).series.length).toBeGreaterThan(0);
    const bubbleMetrics = [...twoMetrics.columns.filter((c) => c.type === 'metric'), { ...metrics[2], id: 'plans.majorCount', label: '专业数' }];
    const bubble = buildChartOption('bubble', make({ columns: [dims[0], ...bubbleMetrics.slice(0, 3).map((m) => ({ ...m, type: 'metric' as const }))] }));
    expect((bubble.option as any).series.length).toBeGreaterThan(0);
  });

  it('热力图需要两个维度', () => {
    expect(checkChartCompatibility('heatmap', 1, 1)).toContain('至少需要 2 个分组维度');
    const b = buildChartOption('heatmap', oneMetric);
    expect((b.option as any).series[0].type).toBe('heatmap');
    expect((b.option as any).series[0].data.length).toBe(4);
  });

  it('矩形树图可生成层级数据', () => {
    const b = buildChartOption('treemap', oneMetric);
    const data = (b.option as any).series[0].data;
    expect(data.length).toBe(2);
    expect(data[0].children.length).toBe(2);
  });

  it('箱线图需要分布并输出五数概括', () => {
    const b = buildChartOption('boxplot', oneDim);
    const boxes = (b.option as any).series[0].data;
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toHaveLength(5);
    expect(() => buildChartOption('boxplot', make({ columns: [dims[0], metrics[0]], distributions: undefined }))).toThrow(/分布/);
  });

  it('组合图输出双轴与柱线两个系列', () => {
    const b = buildChartOption('combo', make({ columns: [dims[0], metrics[0], metrics[1]] }));
    const option = b.option as any;
    expect(option.series.map((s: any) => s.type)).toEqual(['bar', 'line']);
    expect(option.yAxis).toHaveLength(2);
  });

  it('高基数系列自动截断并给出警告', () => {
    const wide = make({
      columns: [
        { id: 'year', label: '年份', type: 'dimension' as const },
        { id: 'school', label: '院校', type: 'dimension' as const },
        { id: 'plans.planTotal', label: '招生计划数', type: 'metric' as const, unit: '人' },
      ],
      rows: Array.from({ length: 24 }, (_, i) => ({ year: 2020 + (i % 2), school: `学校${i}`, 'plans.planTotal': 100 - i })),
    });
    const line = buildChartOption('line', wide);
    expect((line.option as any).series).toHaveLength(12);
    expect(line.warning).toContain('仅显示');
    const bar = buildChartOption('bar', wide);
    expect((bar.option as any).series).toHaveLength(20);
  });

  it('箱线图跳过无分布分组，不画假零箱', () => {
    const one = make({
      columns: [{ id: 'year', label: '年份', type: 'dimension' as const }, metrics[0]],
      distributions: { '2020': [10, 20, 30] },
    });
    const b = buildChartOption('boxplot', one);
    expect((b.option as any).series[0].data).toHaveLength(1);
    expect(b.warning).toContain('省略');
  });

  it('指标数量不满足时给出明确错误；超出时由容器裁剪', () => {
    expect(() => buildChartOption('combo', oneMetric)).toThrow(/至少需要 2 个指标/);
    const pie = buildChartOption('pie', twoMetrics);
    expect((pie.option as any).series[0].data.length).toBeGreaterThan(0);
  });
});
