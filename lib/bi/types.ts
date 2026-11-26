// BI 查询引擎的公共类型。所有页面、图表、明细表、导出共用。

export type DatasetId = 'annual' | 'schools' | 'plans' | 'exams' | 'majors' | 'policy';

export type AggKind = 'sum' | 'mean' | 'median' | 'min' | 'max' | 'count' | 'countDistinct';

export type MetricKind =
  | 'sum'
  | 'mean'
  | 'median'
  | 'min'
  | 'max'
  | 'count'
  | 'countNonNull'
  | 'countDistinct'
  | 'ratio'
  | 'delta'
  | 'growth';

export type DimensionType = 'year' | 'number' | 'string' | 'enum';

export type FilterOp = 'in' | 'eq' | 'contains' | 'range';

export type Filter = {
  field: string;
  op: FilterOp;
  values: (string | number)[];
};

export type MetricSelection = { id: string; agg?: AggKind };

export type SortSpec = { by: string; dir: 'asc' | 'desc' };

export type MetricDef = {
  id: string;
  label: string;
  dataset: DatasetId;
  kind: MetricKind;
  /** 单字段指标 */
  field?: string;
  /** 复合去重键 */
  fields?: string[];
  /** ratio 的分子/分母字段 */
  numerator?: string;
  denominator?: string;
  /** ratio 的分母为去重计数时使用 */
  denominatorDistinct?: string[];
  /** ratio 结果缩放，百分比指标用 100 */
  scale?: number;
  /** delta/growth 的基准指标 id */
  baseMetric?: string;
  unit: string;
  precision?: number;
  /** 该指标只统计满足条件的行 */
  metricFilter?: { field: string; values: (string | number)[] };
  /** 允许用户在界面上覆盖的聚合方式 */
  aggOptions?: AggKind[];
  formula: string;
  caliber: string;
  source: string;
  description?: string;
};

export type DimensionDef = {
  id: string;
  label: string;
  dataset: DatasetId;
  field: string;
  type: DimensionType;
  description?: string;
};

export type DatasetDef = {
  id: DatasetId;
  label: string;
  grain: string;
  shard: 'annual.json' | 'schools.json' | 'plans/{year}.json' | 'exams/{year}.json' | 'majors.json' | 'policy.json';
  years?: readonly number[];
  defaultYearRange?: [number, number] | null;
  /** 维度 id → 发布层行字段 */
  fields: Record<string, string>;
  dimensions: string[];
  metrics: string[];
  note: string;
};

export type AnalysisQuery = {
  dataset: DatasetId;
  metrics: MetricSelection[];
  dimensions: string[];
  filters: Filter[];
  yearRange?: [number, number] | null;
  sort?: SortSpec[];
  limit?: number | null;
  /** 箱线图：返回该指标的原始值分布 */
  distributionFor?: string | null;
  /** 详情页：返回过滤后的原始行，避免重复加载分片 */
  includeRaw?: boolean;
};

export type AnalysisColumn = {
  id: string;
  label: string;
  type: 'dimension' | 'metric';
  unit?: string;
  precision?: number;
  dimensionType?: DimensionType;
};

export type AnalysisRow = Record<string, string | number | null>;

export type MetricCoverage = { have: number; total: number; ratio: number };

export type AnalysisResult = {
  dataset: DatasetId;
  rows: AnalysisRow[];
  columns: AnalysisColumn[];
  /** 过滤后参与分组的行数 */
  sourceRows: number;
  groupCount: number;
  /** 返回给界面的行数（应用 limit 后） */
  rowCount: number;
  meta: {
    query: AnalysisQuery;
    datasetLabel: string;
    grain: string;
    metricCoverage: Record<string, MetricCoverage>;
    missingRows: number;
    notes: string[];
    caliber: { metricId: string; label: string; value: string }[];
    sources: string[];
    elapsedMs: number;
  };
  distributions?: Record<string, number[]>;
  /** 仅在 query.includeRaw 时返回 */
  rawRows?: Record<string, unknown>[];
};

export type RelationDef = {
  from: string;
  to: string;
  via: string;
  cardinality: string;
  note: string;
};

export type DataRow = Record<string, unknown>;
