// 统一查询引擎：所有图表、明细表、导出、看板都走 executeQuery。
// 采用 Arquero 做过滤、分组与聚合；数值字段已在发布层完成严格解析，
// 缺失保持 null，绝不当 0。Arquero 的 mean/min/median 会忽略 null，
// 但 count 会计行数，因此覆盖率单独用 have 标记计算。

import * as aq from 'arquero';
import type {
  AggKind,
  AnalysisColumn,
  AnalysisQuery,
  AnalysisResult,
  AnalysisRow,
  DatasetId,
  Filter,
  MetricCoverage,
  MetricDef,
} from './types';
import { DATASETS, getDataset, getDimension, getMetric } from './registry';

export type Row = Record<string, unknown>;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBlank = (v: unknown) => v === null || v === undefined || String(v).trim() === '' || String(v).trim() === '未公布';

function resolveField(dataset: DatasetId, name: string): string {
  return DATASETS[dataset].fields[name] ?? name;
}

function compareValues(a: unknown, b: unknown): number {
  if (isBlank(a) && isBlank(b)) return 0;
  if (isBlank(a)) return 1;
  if (isBlank(b)) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'zh-CN', { numeric: true });
}

function dimensionKey(row: AnalysisRow, dimensions: string[]): string {
  return dimensions.map((d) => String(row[d] ?? '未公布')).join('\u0001');
}

export function distributionKey(dimensions: string[], row: AnalysisRow): string {
  return dimensionKey(row, dimensions);
}

type Slot = {
  metric: MetricDef;
  index: number;
  agg: AggKind;
  hidden: boolean;
  valueField: string;
  haveField: string;
  scopeField: string;
  keyField?: string;
  numField?: string;
  denField?: string;
  denKeyField?: string;
};

function effectiveAgg(metric: MetricDef, requested?: AggKind): AggKind {
  if (requested && metric.aggOptions?.includes(requested)) return requested;
  if (metric.kind === 'sum' || metric.kind === 'mean' || metric.kind === 'median' || metric.kind === 'min' || metric.kind === 'max') {
    return metric.kind;
  }
  return 'sum';
}

function scopeTest(metric: MetricDef, row: Row): boolean {
  if (!metric.metricFilter) return true;
  return metric.metricFilter.values.map(String).includes(String(row[metric.metricFilter.field] ?? ''));
}

function makeSlots(metrics: MetricDef[]): Slot[] {
  return metrics.map((metric, index) => {
    const mf = metric.field ? resolveField(metric.dataset, metric.field) : undefined;
    return {
      metric,
      index,
      agg: effectiveAgg(metric, undefined),
      hidden: false,
      valueField: mf ?? '',
      haveField: '',
      scopeField: '',
      keyField: '',
      numField: metric.numerator ? resolveField(metric.dataset, metric.numerator) : undefined,
      denField: metric.denominator ? resolveField(metric.dataset, metric.denominator) : undefined,
      denKeyField: '',
    };
  });
}

function metricFields(metric: MetricDef): string[] {
  if (metric.kind === 'ratio') {
    return [
      metric.numerator ? resolveField(metric.dataset, metric.numerator) : '',
      metric.denominator ? resolveField(metric.dataset, metric.denominator) : '',
      ...(metric.denominatorDistinct ?? []).map((f) => resolveField(metric.dataset, f)),
    ].filter(Boolean);
  }
  if (metric.kind === 'count') return [];
  if (metric.fields) return metric.fields.map((f) => resolveField(metric.dataset, f));
  return metric.field ? [resolveField(metric.dataset, metric.field)] : [];
}

function hasMetricValue(metric: MetricDef, row: Row): boolean {
  if (!scopeTest(metric, row)) return false;
  if (metric.kind === 'delta' || metric.kind === 'growth') return false;
  if (metric.kind === 'count') return true;
  if (metric.kind === 'ratio') {
    const n = metric.numerator ? row[resolveField(metric.dataset, metric.numerator)] : null;
    const d = metric.denominator ? row[resolveField(metric.dataset, metric.denominator)] : null;
    if (metric.denominatorDistinct) {
      return isNum(n) && metric.denominatorDistinct.every((f) => !isBlank(row[resolveField(metric.dataset, f)]));
    }
    return isNum(n) && isNum(d);
  }
  const fields = metricFields(metric);
  if (!fields.length) return true;
  return fields.every((f) => !isBlank(row[f]));
}

function filterMatches(row: Row, filters: Filter[], dataset: DatasetId): boolean {
  for (const f of filters) {
    const field = resolveField(dataset, f.field);
    const v = row[field];
    if (f.op === 'in' || f.op === 'eq') {
      if (!f.values.length) continue;
      const hit = f.values.some((x) => String(x) === String(v ?? '未公布'));
      if (!hit) return false;
    } else if (f.op === 'contains') {
      const needle = String(f.values[0] ?? '').trim();
      if (!needle) continue;
      if (!String(v ?? '').toLocaleLowerCase('zh-CN').includes(needle.toLocaleLowerCase('zh-CN'))) return false;
    } else if (f.op === 'range') {
      const n = typeof v === 'number' ? v : Number(v);
      const min = Number(f.values[0]);
      const max = Number(f.values[1]);
      if (!Number.isFinite(n)) return false;
      if (Number.isFinite(min) && n < min) return false;
      if (Number.isFinite(max) && n > max) return false;
    }
  }
  return true;
}

function buildDerived(slots: Slot[]): Record<string, unknown> {
  const derive: Record<string, unknown> = {};
  for (const slot of slots) {
    const { metric, index } = slot;
    const scope = (row: Row) => scopeTest(metric, row);
    derive[`__scope${index}`] = aq.escape((row: Row) => (scope(row) ? 1 : 0));

    if (metric.kind === 'ratio') {
      const nf = slot.numField;
      const df = slot.denField;
      const paired = (row: Row) => {
        if (!scope(row)) return false;
        const n = nf ? row[nf] : null;
        if (!isNum(n)) return false;
        if (metric.denominatorDistinct) {
          return metric.denominatorDistinct.every((f) => !isBlank(row[resolveField(metric.dataset, f)]));
        }
        const d = df ? row[df] : null;
        return isNum(d);
      };
      derive[`__n${index}`] = aq.escape((row: Row) => (paired(row) && nf ? row[nf] : null));
      derive[`__d${index}`] = aq.escape((row: Row) => (paired(row) && df ? row[df] : null));
      if (metric.denominatorDistinct) {
        derive[`__dk${index}`] = aq.escape((row: Row) => {
          if (!paired(row)) return null;
          const values = metric.denominatorDistinct!.map((f) => row[resolveField(metric.dataset, f)]);
          return values.map(String).join('\u0001');
        });
      }
      derive[`__h${index}`] = aq.escape((row: Row) => (paired(row) ? 1 : 0));
      continue;
    }

    if (metric.kind === 'count') {
      derive[`__h${index}`] = aq.escape(() => 1);
      continue;
    }

    const fields = metricFields(metric);
    if (metric.kind === 'countNonNull') {
      derive[`__h${index}`] = aq.escape((row: Row) => (scope(row) && fields.every((f) => !isBlank(row[f])) ? 1 : 0));
      continue;
    }
    if (metric.kind === 'countDistinct') {
      derive[`__k${index}`] = aq.escape((row: Row) => {
        if (!scope(row)) return null;
        const values = fields.map((f) => row[f]);
        return values.every((v) => !isBlank(v)) ? values.map(String).join('\u0001') : null;
      });
      derive[`__h${index}`] = aq.escape((row: Row) => (scope(row) && fields.every((f) => !isBlank(row[f])) ? 1 : 0));
      continue;
    }

    const field = fields[0];
    derive[`__v${index}`] = aq.escape((row: Row) => (scope(row) && field && isNum(row[field]) ? row[field] : null));
    derive[`__h${index}`] = aq.escape((row: Row) => (scope(row) && field && isNum(row[field]) ? 1 : 0));
  }
  derive.__anyValue = aq.escape((row: Row) => {
    // 任一适用指标（含隐藏的同比基准）有值即不算缺失；全部指标都不适用时也不算缺失。
    let applicable = false;
    for (const slot of slots) {
      const m = slot.metric;
      if (m.metricFilter && !scopeTest(m, row)) continue;
      applicable = true;
      if (hasMetricValue(m, row)) return 1;
    }
    return applicable ? 0 : 1;
  });
  return derive;
}

function buildRollup(slots: Slot[], distributionSlot: number | null) {
  const rollup: Record<string, unknown> = { __rows: (aq.op as any).count() };
  for (const slot of slots) {
    const i = slot.index;
    const m = slot.metric;
    const op = aq.op as any;
    if (m.kind === 'ratio') {
      rollup[`s${i}`] = op.sum(`__n${i}`);
      rollup[`d${i}`] = m.denominatorDistinct ? op.array_agg_distinct(`__dk${i}`) : op.sum(`__d${i}`);
      rollup[`h${i}`] = op.sum(`__h${i}`);
      rollup[`r${i}`] = op.sum(`__scope${i}`);
      continue;
    }
    if (m.kind === 'count') {
      rollup[`h${i}`] = op.sum(`__scope${i}`);
      rollup[`r${i}`] = op.sum(`__scope${i}`);
      continue;
    }
    if (m.kind === 'countDistinct') {
      rollup[`s${i}`] = op.array_agg_distinct(`__k${i}`);
      rollup[`h${i}`] = op.sum(`__h${i}`);
      rollup[`r${i}`] = op.sum(`__scope${i}`);
      continue;
    }
    if (m.kind === 'countNonNull') {
      rollup[`s${i}`] = op.sum(`__h${i}`);
      rollup[`h${i}`] = op.sum(`__h${i}`);
      rollup[`r${i}`] = op.sum(`__scope${i}`);
      continue;
    }
    if (slot.agg === 'sum') rollup[`s${i}`] = op.sum(`__v${i}`);
    else if (slot.agg === 'mean') { rollup[`s${i}`] = op.sum(`__v${i}`); rollup[`h${i}`] = op.sum(`__h${i}`); }
    else if (slot.agg === 'median') rollup[`s${i}`] = op.median(`__v${i}`);
    else if (slot.agg === 'min') rollup[`s${i}`] = op.min(`__v${i}`);
    else if (slot.agg === 'max') rollup[`s${i}`] = op.max(`__v${i}`);
    else if (slot.agg === 'count') rollup[`s${i}`] = op.count();
    else if (slot.agg === 'countDistinct') rollup[`s${i}`] = op.array_agg_distinct(`__k${i}`);
    if (!rollup[`h${i}`]) rollup[`h${i}`] = op.sum(`__h${i}`);
    rollup[`r${i}`] = op.sum(`__scope${i}`);
    if (distributionSlot === i) rollup[`dist${i}`] = op.array_agg(`__v${i}`);
  }
  return rollup;
}

function metricValue(slot: Slot, row: Row): number | null {
  const i = slot.index;
  const m = slot.metric;
  const s = row[`s${i}`];
  const h = Number(row[`h${i}`] ?? 0);
  if (m.kind === 'count') return Number(row[`h${i}`] ?? 0);
  if (m.kind === 'countNonNull') return h > 0 ? h : null;
  if (m.kind === 'countDistinct') {
    const arr = Array.isArray(s) ? s : [];
    return arr.length ? arr.length : h > 0 ? 0 : null;
  }
  if (m.kind === 'ratio') {
    const rawDen = row[`d${i}`];
    const den = m.denominatorDistinct ? (Array.isArray(rawDen) ? rawDen.length : 0) : Number(rawDen ?? NaN);
    const num = Number(row[`s${i}`] ?? NaN);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0 || h === 0) return null;
    return (num / den) * (m.scale ?? 1);
  }
  if (!isNum(s)) return null;
  if (['sum', 'mean', 'median', 'min', 'max'].includes(m.kind)) {
    if (slot.agg === 'mean') return h > 0 ? s / h : null;
    return s;
  }
  return s;
}

function roundMetric(v: number | null, precision?: number): number | null {
  if (v === null) return null;
  const p = precision ?? 2;
  const f = 10 ** p;
  return Math.round(v * f) / f;
}

export function executeQuery(rows: Row[], query: AnalysisQuery): AnalysisResult {
  const started = Date.now();
  const dataset = getDataset(query.dataset);
  const dims = query.dimensions
    .map((id) => getDimension(query.dataset, id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const selected = query.metrics
    .map((m) => getMetric(m.id))
    .filter((m): m is MetricDef => Boolean(m));

  if (!selected.length) throw new Error('查询至少需要一个指标');
  for (const m of selected) {
    if (m.dataset !== query.dataset) throw new Error(`指标 ${m.id} 不属于数据集 ${query.dataset}`);
  }
  if (dims.length > 3) throw new Error('最多支持三级分组');

  // delta/growth 需要先把基准指标算出来
  const slots: Slot[] = selected.map((metric, index) => {
    const s = makeSlots([metric])[0];
    s.index = index;
    s.agg = effectiveAgg(metric, query.metrics.find((m) => m.id === metric.id)?.agg);
    return s;
  });
  for (const slot of [...slots]) {
    const baseId = slot.metric.baseMetric;
    if (!baseId) continue;
    if (!slots.some((s) => s.metric.id === baseId)) {
      const base = getMetric(baseId);
      if (base) {
        const extra = makeSlots([base])[0];
        extra.index = slots.length;
        extra.hidden = true;
        slots.push(extra);
      }
    }
  }

  const distributionMetricId = query.distributionFor;
  const distributionSlot = distributionMetricId ? slots.findIndex((s) => s.metric.id === distributionMetricId) : -1;

  const yoyRequested = selected.some((m) => m.kind === 'delta' || m.kind === 'growth');
  const hasYearDim = dims.some((d) => d.id === 'year');
  const yoyActive = yoyRequested && hasYearDim;
  const yearField = resolveField(query.dataset, 'year');
  const yearFrom = query.yearRange && query.dataset !== 'majors'
    ? query.yearRange[0] - (yoyActive ? 1 : 0)
    : null;

  let table = aq.from(rows);
  table = table.derive(buildDerived(slots) as any);
  table = table.filter(aq.escape((row: Row) => {
    if (query.yearRange && query.dataset !== 'majors') {
      const y = Number(row[yearField]);
      if (!Number.isFinite(y) || y < (yearFrom ?? query.yearRange[0]) || y > query.yearRange[1]) return false;
    }
    return filterMatches(row, query.filters, query.dataset);
  }));

  const filteredObjects = table.objects() as Row[];
  const sourceRows = (yoyActive && query.yearRange && query.dataset !== 'majors'
    ? filteredObjects.filter((r) => Number(r[yearField]) >= (query.yearRange as [number, number])[0])
    : filteredObjects).length;
  const dimFields = dims.map((d) => d.field);
  const rollup = buildRollup(slots, distributionSlot >= 0 ? slots[distributionSlot].index : null);
  // 若存在隐藏基准指标，distributionSlot 的索引已在 slots 内对齐
  const grouped = dimFields.length
    ? table.groupby(...dimFields).rollup(rollup as any)
    : table.rollup(rollup as any);

  const groupedRows = grouped.objects() as Row[];
  const outRows: AnalysisRow[] = groupedRows.map((row) => {
    const out: AnalysisRow = {};
    dims.forEach((d, idx) => {
      const v = row[dimFields[idx]];
      out[d.id] = isBlank(v) ? '未公布' : (v as string | number);
    });
    for (const slot of slots) {
      out[slot.metric.id] = roundMetric(metricValue(slot, row), slot.metric.precision);
    }
    return out;
  });

  // 年度变化：同一分组（去掉 year）与上一年比较
  const yearDim = dims.find((d) => d.id === 'year');
  const notes: string[] = [];
  if (yearDim) {
    const otherDims = dims.filter((d) => d.id !== 'year').map((d) => d.id);
    for (const slot of slots) {
      if (slot.hidden) continue;
      const m = slot.metric;
      if (m.kind !== 'delta' && m.kind !== 'growth') continue;
      const baseSlot = slots.find((s) => s.metric.id === m.baseMetric);
      if (!baseSlot) { outRows.forEach((r) => { r[m.id] = null; }); continue; }
      const map = new Map<string, number | null>();
      for (const r of outRows) {
        const y = Number(r.year);
        if (!Number.isFinite(y)) continue;
        const key = otherDims.map((d) => String(r[d] ?? '未公布')).join('\u0001');
        map.set(`${key}\u0002${y}`, (r[baseSlot.metric.id] as number | null) ?? null);
      }
      for (const r of outRows) {
        const y = Number(r.year);
        const key = otherDims.map((d) => String(r[d] ?? '未公布')).join('\u0001');
        const cur = (r[baseSlot.metric.id] as number | null) ?? null;
        const prev = map.get(`${key}\u0002${y - 1}`) ?? null;
        if (cur === null || prev === null) { r[m.id] = null; continue; }
        if (m.kind === 'delta') r[m.id] = roundMetric(cur - prev, m.precision);
        else {
          r[m.id] = prev === 0 ? null : roundMetric(((cur - prev) / prev) * 100, m.precision ?? 1);
        }
      }
    }
  } else {
    for (const slot of slots) {
      if (slot.metric.kind === 'delta' || slot.metric.kind === 'growth') {
        outRows.forEach((r) => { r[slot.metric.id] = null; });
        notes.push(`${slot.metric.label} 需要年份维度，当前查询未按年份分组`);
      }
    }
  }
  // 隐藏的同比基准只服务于计算，不返回给界面
  for (const slot of slots) {
    if (slot.hidden) outRows.forEach((r) => { delete r[slot.metric.id]; });
  }

  // 为计算同比多取的上一年的分组只参与计算，不进入结果
  const visibleRows = yoyActive && query.yearRange && query.dataset !== 'majors'
    ? outRows.filter((r) => Number(r.year) >= (query.yearRange as [number, number])[0])
    : outRows;
  const visibleGrouped = yoyActive && query.yearRange && query.dataset !== 'majors'
    ? groupedRows.filter((row) => Number(row[yearField]) >= (query.yearRange as [number, number])[0])
    : groupedRows;

  // 排序：默认年份升序或首个指标降序
  const sort = query.sort?.length
    ? query.sort
    : yearDim
      ? [{ by: 'year', dir: 'asc' as const }]
      : [{ by: selected[0].id, dir: 'desc' as const }];
  visibleRows.sort((a, b) => {
    for (const s of sort) {
      const av = a[s.by];
      const bv = b[s.by];
      const aBlank = isBlank(av);
      const bBlank = isBlank(bv);
      if (aBlank || bBlank) {
        if (aBlank && bBlank) continue;
        return aBlank ? 1 : -1; // 缺失始终排在最后，不随升降序翻转
      }
      const c = compareValues(av, bv);
      if (c) return s.dir === 'asc' ? c : -c;
    }
    return 0;
  });

  const groupCount = visibleRows.length;
  const limit = query.limit && query.limit > 0 ? query.limit : null;
  const returned = limit ? visibleRows.slice(0, limit) : visibleRows;
  if (limit && groupCount > returned.length) {
    notes.push(`按当前排序仅显示前 ${returned.length} 组，共 ${groupCount} 组`);
  }

  // 覆盖率：逐指标汇总（每个分组只归属一次）
  const metricCoverage: Record<string, MetricCoverage> = {};
  for (const slot of slots) {
    if (slot.hidden) continue;
    if (slot.metric.kind === 'delta' || slot.metric.kind === 'growth') {
      const have = visibleRows.filter((r) => typeof r[slot.metric.id] === 'number').length;
      const total = visibleRows.length;
      metricCoverage[slot.metric.id] = { have, total, ratio: total ? Math.round((have / total) * 1000) / 1000 : 0 };
      continue;
    }
    let have = 0;
    let total = 0;
    for (const row of visibleGrouped) {
      have += Number(row[`h${slot.index}`] ?? 0);
      total += Number(row[`r${slot.index}`] ?? 0);
    }
    metricCoverage[slot.metric.id] = { have, total, ratio: total ? Math.round((have / total) * 1000) / 1000 : 0 };
  }

  const overallMissing = (yoyActive && query.yearRange && query.dataset !== 'majors'
    ? filteredObjects.filter((r) => Number(r[yearField]) >= (query.yearRange as [number, number])[0])
    : filteredObjects).filter((r) => Number(r.__anyValue ?? 0) === 0).length;

  const metricNotes = slots.filter((s) => !s.hidden).map((s) => {
    const cov = metricCoverage[s.metric.id];
    if (!cov) return '';
    if (cov.ratio < 1) return `${s.metric.label} 可计算 ${cov.have}/${cov.total} 行（${(cov.ratio * 100).toFixed(1)}%）`;
    return '';
  }).filter(Boolean);
  notes.push(...metricNotes);

  if (query.dataset === 'plans') {
    notes.push('分专业计划合计与年度总表可能存在差额；两者口径不同，已分别标注');
    if (rows.some((r) => Number(r.year) === 2021)) {
      notes.push('2021 年同一专业按计划类别拆行；专业数、专业点数已按业务键去重，计划求和不受影响');
    }
  }
  if (query.dataset === 'schools') notes.push('院校表计划口径逐年不同，跨年比较前请查看质量页的口径说明');
  if (query.dataset === 'exams') notes.push('考试科目记录缺失的院校/专业不代表未招生，仅代表未采集到公开科目');
  if (query.dataset === 'majors') notes.push('专业目录为跨年实体汇总，不支持年份筛选；逐年明细请切换到「招生计划」');

  const missingRows = overallMissing;
  const columns: AnalysisColumn[] = [
    ...dims.map((d) => ({ id: d.id, label: d.label, type: 'dimension' as const, dimensionType: d.type })),
    ...selected.map((m) => ({ id: m.id, label: m.label, type: 'metric' as const, unit: m.unit, precision: m.precision })),
  ];

  const distributions: Record<string, number[]> | undefined = distributionSlot >= 0
    ? Object.fromEntries(visibleGrouped.map((row) => {
        const keyRow: AnalysisRow = {};
        dims.forEach((d, idx) => { keyRow[d.id] = row[dimFields[idx]] as string | number; });
        const arr = row[`dist${slots[distributionSlot].index}`];
        // 箱线图只按第一维展示，分布键与图表适配器保持一致
        return [dimensionKey(keyRow, dims.slice(0, 1).map((d) => d.id)), Array.isArray(arr) ? arr.filter(isNum) : []];
      }))
    : undefined;

  return {
    dataset: query.dataset,
    rows: returned,
    columns,
    sourceRows,
    groupCount,
    rowCount: returned.length,
    meta: {
      query,
      datasetLabel: dataset.label,
      grain: dataset.grain,
      metricCoverage,
      missingRows,
      notes,
      caliber: selected.map((m) => ({ metricId: m.id, label: m.label, value: m.caliber })),
      sources: [...new Set(selected.map((m) => m.source))],
      elapsedMs: Date.now() - started,
    },
    distributions,
    ...(query.includeRaw ? { rawRows: filteredObjects as Record<string, unknown>[] } : {}),
  };
}

export function defaultQuery(dataset: DatasetId): AnalysisQuery {
  const ds = getDataset(dataset);
  const metrics = ds.metrics.slice(0, 2).map((id) => ({ id }));
  return {
    dataset,
    metrics,
    dimensions: ds.dimensions.slice(0, 1),
    filters: [],
    yearRange: ds.defaultYearRange ?? null,
    sort: [],
    limit: 20,
    distributionFor: null,
  };
}

/** 供 UI 预检：返回错误信息，不抛异常。 */
export function validateQuery(query: AnalysisQuery): string[] {
  const errors: string[] = [];
  if (!DATASETS[query.dataset]) errors.push(`未知数据集：${query.dataset}`);
  if (!query.metrics.length) errors.push('至少选择一个指标');
  for (const m of query.metrics) {
    const def = getMetric(m.id);
    if (!def) errors.push(`未知指标：${m.id}`);
    else if (def.dataset !== query.dataset) errors.push(`指标 ${m.id} 不属于数据集 ${query.dataset}`);
  }
  if (query.dimensions.length > 3) errors.push('最多三级分组');
  for (const d of query.dimensions) {
    if (!getDimension(query.dataset, d)) errors.push(`数据集 ${query.dataset} 不支持维度 ${d}`);
  }
  return errors;
}
