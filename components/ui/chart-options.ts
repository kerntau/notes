import { CHART_COLORS, formatNumber, formatPercent } from '@/lib/zsb/metrics';

export type SeriesInput = {
  name: string;
  data: (number | null)[];
  type?: 'line' | 'bar';
  color?: string;
  stack?: string;
  unit?: string;
  dashed?: boolean;
};

export type ChartMarkLine = { x: string | number; label: string; color?: string };

type ChartData = {
  xData: (string | number)[];
  series: SeriesInput[];
};

const palette = [CHART_COLORS.plan, CHART_COLORS.public, CHART_COLORS.applicants, CHART_COLORS.private, CHART_COLORS.rate];

/** 用缺失值补齐跳过的年份，避免把停招前后的两条记录画成连续增长。 */
export function chartTimeline({ xData, series }: ChartData): ChartData {
  if (xData.length < 2) return { xData, series };
  const years = xData.map(Number);
  const ordered = years.every((year, index) =>
    Number.isInteger(year) && year >= 1900 && year < 2100 && (!index || year > years[index - 1]));
  const count = years[years.length - 1] - years[0] + 1;
  if (!ordered || count === years.length) return { xData, series };
  const positions = new Map(years.map((year, index) => [year, index]));
  const timeline = Array.from({ length: count }, (_, i) => years[0] + i);
  return {
    xData: timeline,
    series: series.map((item) => ({
      ...item,
      data: timeline.map((year) => item.data[positions.get(year) ?? -1] ?? null),
    })),
  };
}

/** 折线、图例和读数使用同一颜色。 */
export function chartInk(item: SeriesInput, index: number) {
  return item.color ?? palette[index % palette.length];
}

/** 同比百分率的差按百分点展示，人数只在有正数基期时计算涨幅。 */
export function chartChange(current: number | null, previous: number | null, unit: string) {
  if (current == null || previous == null) return null;
  const points = unit === '%';
  if (!points && previous <= 0) return null;
  if (current === previous) return '持平';
  const magnitude = Math.abs(current - previous) * (points ? 1 : 100 / previous);
  const suffix = points ? ' 个百分点' : '%';
  if (magnitude < 0.05) return (current > previous ? '升幅' : '降幅') + '不足 0.1' + suffix;
  return (current > previous ? '+' : '−') + (Math.round(magnitude * 10) / 10).toFixed(1) + suffix;
}

/** 人数大于一万时仅将坐标轴缩写为万，端点和逐年读数保留原始精度。 */
function axisValue(value: number, unit: string, scaled: boolean) {
  if (unit === '%') return formatNumber(value) + '%';
  return value && scaled ? formatNumber(value / 10000) + '万' : formatNumber(value);
}

/** 左轴始终从零起，人数轴仅使用整数步长，比例允许超过 100%。 */
export function chartTicks(maximum: number, unit: string, height: number) {
  const target = height < 140 ? 4 : 5;
  const raw = Math.max(maximum, 1) / target;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const scale = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * power >= raw) ?? 10;
  const step = unit === '人' ? Math.max(1, Math.ceil(power * scale)) : power * scale;
  const intervals = Math.max(1, Math.ceil(maximum / step));
  return Array.from({ length: intervals + 1 }, (_, i) => {
    const value = Math.round(step * i * 1000) / 1000;
    return { value, label: axisValue(value, unit, maximum >= 10000) };
  });
}

/** 每段折线只连接相邻的已知值。 */
export function linePath(data: (number | null)[], x: (n: number) => number, y: (n: number) => number) {
  let path = '';
  let previous = false;
  for (let i = 0; i < data.length; i++) {
    const value = data[i];
    if (value != null && Number.isFinite(value)) {
      path += (previous ? 'L' : 'M') + x(i) + ' ' + y(value);
      previous = true;
    } else {
      previous = false;
    }
  }
  return path;
}

type EndLabel = { name: string; color: string; label: string; y: number; baseline: number };

// 从上到下排开标注，触底后向上回推，只移动文字及引线，数据点坐标不变。
function placeLabels(labels: EndLabel[], top: number, bottom: number) {
  labels.sort((a, b) => a.y - b.y);
  let minimum = top;
  for (const label of labels) {
    label.baseline = Math.max(minimum, label.y);
    minimum = label.baseline + 18;
  }
  let maximum = bottom;
  for (let i = labels.length - 1; i >= 0; i--) {
    labels[i].baseline = Math.min(maximum, labels[i].baseline);
    maximum = labels[i].baseline - 18;
  }
  return labels;
}

/** 按可视宽度排刻度与柱组。同一绘图区只允许一种单位，堆叠柱用逐年分组总和确定量程。 */
export function chartLayout({ xData, series, width, height, unit, marks }: ChartData & {
  width: number;
  height: number;
  unit: string;
  marks: ChartMarkLine[];
}) {
  const years = xData.map(String);
  const count = years.length;
  const compact = width < 460;
  const visibleMarks = marks.filter((mark) => years.includes(String(mark.x)));
  const top = width >= 540 && visibleMarks.length > 0 ? 34 : 12;
  const bottom = height - 29;
  const bars = series.filter((item) => item.type === 'bar');
  const groups = [...new Set(bars.map((item) => item.stack ?? item.name))];
  const stacks = new Map(groups.map((name) => [name, new Array<number>(count).fill(0)]));
  let maximum = 0;
  for (const item of series) {
    const stack = item.type === 'bar' && stacks.get(item.stack ?? item.name);
    for (let i = 0; i < count; i++) {
      const value = item.data[i];
      if (value == null || !Number.isFinite(value)) continue;
      if (stack) stack[i] += value;
      maximum = Math.max(maximum, stack ? stack[i] : value);
    }
  }
  const ticks = chartTicks(maximum, unit, bottom - top);
  const ceiling = ticks.at(-1)!.value;
  const left = Math.max(25, ...ticks.map(({ label }) => label.length * (compact ? 7 : 7.6) + (label.includes('万') ? 5 : 0) + 9));
  const y = (v: number) => bottom - (bottom - top) * v / ceiling;
  const labels: EndLabel[] = [];
  if (!bars.length && width >= 290 && count > 1) {
    for (const item of series) {
      const value = item.data.at(-1);
      if (value == null) continue;
      labels.push({
        name: item.name, color: item.color!, y: y(value), baseline: 0,
        label: unit === '%' ? formatPercent(value) : formatNumber(value),
      });
    }
  }
  const right = width - Math.max(18, ...labels.map(({ label }) => label.length * 7.6 + 14));
  const band = !!bars.length || count === 1;
  const step = (right - left) / Math.max(1, count - (band ? 0 : 1));
  const start = left + (band ? step / 2 : 0);
  const x = (i: number) => start + step * i;
  const stride = Math.max(1, Math.ceil((compact ? 39 : 49) / step));
  const ticksX = years.flatMap((year, i) => {
    const edge = i === 0 || i === count - 1;
    if (!edge && (i % stride !== 0 || (count - 1 - i) * step < 38)) return [];
    return [{ year, i }];
  });

  const segments: { name: string; index: number; top: number; bottom: number; x: number; width: number; cap: boolean; color: string }[] = [];
  const column = Math.min(compact ? 22 : 39, step * (groups.length > 1 ? 0.75 : 0.6) / Math.max(1, groups.length));
  for (const [groupIndex, group] of groups.entries()) {
    const grouped = bars.filter((item) => (item.stack ?? item.name) === group);
    for (let i = 0; i < count; i++) {
      const stack = grouped.filter((item) => (item.data[i] ?? 0) > 0);
      let total = 0;
      for (const item of stack) {
        const from = total;
        total += item.data[i]!;
        segments.push({
          name: item.name, index: i, top: y(total), bottom: y(from),
          x: x(i) + column * (groupIndex - groups.length / 2) + 1,
          width: Math.max(1, column - 2), cap: item === stack.at(-1), color: item.color!,
        });
      }
    }
  }
  return {
    x, y, step, start, top, bottom, left, right, ticks, ticksX, compact, segments,
    labels: placeLabels(labels, top, bottom),
    marks: width >= 540 ? visibleMarks : [],
    lines: series.filter((item) => item.type !== 'bar'),
  };
}
