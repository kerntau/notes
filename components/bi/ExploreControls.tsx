'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Accordion, Badge, Box, Button, Divider, Group, MultiSelect, RangeSlider,
  SegmentedControl, Select, SimpleGrid, Stack, Text, TextInput, Tooltip, UnstyledButton,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  Box as BoxIcon, Bubbles, ChartArea, ChartBar, ChartColumn, ChartLine, ChartPie,
  ChartScatter, CircleDot, Combine, Grid3X3, LayoutGrid, Layers, Search, SlidersHorizontal,
} from 'lucide-react';
import type { AggKind, AnalysisQuery, DatasetId, Filter } from '@/lib/bi/types';
import { DATASETS, getMetric, listDimensions, listMetrics } from '@/lib/bi/registry';
import { CHART_TYPES, checkChartCompatibility, type ChartTypeId } from '@/lib/charts/options';
import type { DimensionValue } from '@/lib/bi/load';

const CHART_ICONS: Record<ChartTypeId, React.ComponentType<{ size?: number }>> = {
  line: ChartLine,
  area: ChartArea,
  bar: ChartColumn,
  hbar: ChartBar,
  stackedBar: Layers,
  pie: ChartPie,
  donut: CircleDot,
  scatter: ChartScatter,
  bubble: Bubbles,
  heatmap: Grid3X3,
  treemap: LayoutGrid,
  boxplot: BoxIcon,
  combo: Combine,
};

const FILTER_DIMS: Record<DatasetId, string[]> = {
  annual: [],
  schools: ['type', 'location', 'school', 'authority', 'confidence'],
  plans: ['type', 'location', 'school', 'major', 'majorCategory', 'planCategory', 'sourceType', 'confidence', 'publicCourse'],
  exams: ['type', 'location', 'school', 'major', 'majorCategory', 'confidence'],
  majors: ['majorCategory', 'code'],
  policy: [],
};

const AGG_OPTIONS = [
  { value: '', label: '默认口径' },
  { value: 'sum', label: '求和' },
  { value: 'mean', label: '平均' },
  { value: 'median', label: '中位数' },
  { value: 'max', label: '最大值' },
  { value: 'min', label: '最小值' },
];

function optionData(values: DimensionValue[] | undefined) {
  return (values ?? []).map((v) => ({
    value: String(v.value),
    label: `${v.value}（${v.count}）`,
  }));
}

function KeywordFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [debounced] = useDebouncedValue(text, 350);
  useEffect(() => {
    if (debounced !== value) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => { setText(value); }, [value]);
  return (
    <TextInput
      size="xs"
      label="关键词"
      placeholder="院校、专业、科目、教材、备注…"
      leftSection={<Search size={13} />}
      value={text}
      onChange={(e) => setText(e.currentTarget.value)}
    />
  );
}

function YearRange({ query, onChange }: { query: AnalysisQuery; onChange: (q: AnalysisQuery) => void }) {
  const years = DATASETS[query.dataset].years;
  const min = years?.[0] ?? 2016;
  const max = years?.[years.length - 1] ?? 2026;
  const current = query.yearRange ?? [min, max];
  const [local, setLocal] = useState<[number, number]>([current[0], current[1]]);
  useEffect(() => { setLocal([current[0], current[1]]); }, [current[0], current[1]]);
  if (!years || years.length <= 1) {
    return <Text size="xs" c="dimmed">该数据集不支持年份筛选。</Text>;
  }
  return (
    <Stack gap={4}>
      <Group justify="space-between">
        <Text size="xs" fw={500}>年份范围</Text>
        <Badge size="xs" variant="light" className="tnum">{local[0]}—{local[1]}</Badge>
      </Group>
      <RangeSlider
        min={min}
        max={max}
        step={1}
        value={local}
        onChange={(v) => setLocal([v[0], v[1]])}
        onChangeEnd={(v) => onChange({ ...query, yearRange: [v[0], v[1]] })}
        marks={[{ value: min, label: String(min) }, { value: max, label: String(max) }]}
        size="xs"
        mb="sm"
        aria-label="年份范围"
      />
    </Stack>
  );
}

export function ExploreControls({
  query,
  onChange,
  chartType,
  onChartType,
  values,
}: {
  query: AnalysisQuery;
  onChange: (q: AnalysisQuery) => void;
  chartType: ChartTypeId;
  onChartType: (t: ChartTypeId) => void;
  values: Record<string, DimensionValue[]>;
}) {
  const dataset = DATASETS[query.dataset];
  const metrics = useMemo(() => listMetrics(query.dataset), [query.dataset]);
  const dimensions = useMemo(() => listDimensions(query.dataset), [query.dataset]);
  const metricIds = query.metrics.map((m) => m.id);
  const keyword = query.filters.find((f) => f.field === 'searchText' && f.op === 'contains')?.values[0] ?? '';
  const sortValue = query.sort?.[0]?.by ?? '';
  const sortDir = query.sort?.[0]?.dir ?? 'desc';
  const limitValue = query.limit === null || query.limit === undefined ? 'all' : String(query.limit);
  const aggValue = query.metrics.find((m) => m.agg)?.agg ?? '';
  const firstMetric = query.metrics[0] ? getMetric(query.metrics[0].id) : null;
  const boxplotSupported = Boolean(firstMetric && ['sum', 'mean', 'median', 'min', 'max'].includes(firstMetric.kind));

  const setFilters = (next: Filter[]) => onChange({ ...query, filters: next });
  const setFilter = (field: string, vals: string[]) => {
    const rest = query.filters.filter((f) => f.field !== field);
    setFilters(vals.length ? [...rest, { field, op: 'in', values: vals }] : rest);
  };
  const setKeyword = (val: string) => {
    const rest = query.filters.filter((f) => !(f.field === 'searchText' && f.op === 'contains'));
    setFilters(val.trim() ? [...rest, { field: 'searchText', op: 'contains', values: [val.trim()] }] : rest);
  };

  const filterCount = query.filters.filter((f) => !(f.field === 'searchText')).length;

  return (
    <Accordion multiple defaultValue={['base', 'filters', 'chart']} variant="separated" radius="md">
      <Accordion.Item value="base">
        <Accordion.Control icon={<SlidersHorizontal size={14} />}>指标与分组</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="xs">
            <MultiSelect
              size="xs"
              label="指标"
              description="最多 3 个；图表类型会限制可用数量"
              data={metrics.map((m) => ({ value: m.id, label: `${m.label}${m.unit ? `（${m.unit}）` : ''}` }))}
              value={metricIds}
              onChange={(ids) => {
                if (!ids.length) return;
                const next = ids.map((id) => {
                  const old = query.metrics.find((m) => m.id === id);
                  return old?.agg ? { id, agg: old.agg } : { id };
                });
                onChange({ ...query, metrics: next });
              }}
              maxValues={3}
              searchable
              clearable={false}
            />
            <MultiSelect
              size="xs"
              label="分组维度"
              description="一级/二级/三级分组；图表最多两维"
              data={dimensions.map((d) => ({ value: d.id, label: d.label }))}
              value={query.dimensions}
              onChange={(ids) => { if (ids.length) onChange({ ...query, dimensions: ids }); }}
              maxValues={3}
              searchable
              clearable
            />
            <YearRange query={query} onChange={onChange} />
            {query.dataset === 'majors' && (
              <Text size="xs" c="dimmed">专业目录为跨年实体汇总；逐年明细请切换到「招生计划」。</Text>
            )}
            <KeywordFilter value={String(keyword)} onChange={setKeyword} />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item value="filters">
        <Accordion.Control icon={<SlidersHorizontal size={14} />}>
          筛选条件{filterCount ? `（${filterCount}）` : ''}
        </Accordion.Control>
        <Accordion.Panel>
          {FILTER_DIMS[query.dataset].length === 0 ? (
            <Text size="xs" c="dimmed">该数据集没有额外的枚举筛选；可用年份和关键词。</Text>
          ) : (
            <Stack gap="xs">
              {FILTER_DIMS[query.dataset].map((field) => {
                const dim = dimensions.find((d) => d.id === field);
                if (!dim) return null;
                const selected = query.filters.find((f) => f.field === field && f.op === 'in')?.values.map(String) ?? [];
                const data = optionData(values[field]);
                return (
                  <MultiSelect
                    key={field}
                    size="xs"
                    label={dim.label}
                    data={data}
                    value={selected}
                    onChange={(vals) => setFilter(field, vals)}
                    searchable={data.length > 12}
                    clearable
                    nothingFoundMessage="无匹配取值"
                  />
                );
              })}
            </Stack>
          )}
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item value="chart">
        <Accordion.Control icon={<ChartLine size={14} />}>图表与排序</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm">
            <Box>
              <Text size="xs" fw={500} mb={4}>图表类型</Text>
              <SimpleGrid cols={5} spacing={4}>
                {CHART_TYPES.map((c) => {
                  const Icon = CHART_ICONS[c.id];
                  const baseReason = checkChartCompatibility(c.id, query.dimensions.length, query.metrics.length);
                  const reason = baseReason ?? (c.id === 'boxplot' && !boxplotSupported ? '当前指标没有原始数值分布，请改用求和/平均类指标' : null);
                  const active = chartType === c.id;
                  return (
                    <Tooltip key={c.id} label={reason ?? c.description} multiline w={220} position="top">
                      <UnstyledButton
                        onClick={() => onChartType(c.id)}
                        disabled={c.id === 'boxplot' && !boxplotSupported}
                        aria-label={c.label}
                        style={{
                          opacity: reason ? 0.55 : 1,
                          padding: '6px 2px',
                          borderRadius: 6,
                          border: '1px solid var(--c-border)',
                          background: active ? 'var(--c-muted)' : undefined,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 2,
                        }}
                      >
                        <Icon size={16} />
                        <Text style={{ fontSize: 9, lineHeight: 1.1 }} c={active ? 'var(--c-fg)' : 'dimmed'}>
                          {c.label.replace('图', '')}
                        </Text>
                      </UnstyledButton>
                    </Tooltip>
                  );
                })}
              </SimpleGrid>
              <Text size="xs" c="dimmed" mt={4}>
                {CHART_TYPES.find((c) => c.id === chartType)?.label}：{CHART_TYPES.find((c) => c.id === chartType)?.description}
              </Text>
            </Box>

            <Divider />

            <Group grow gap="xs" align="flex-end">
              <Select
                size="xs"
                label="排序"
                data={[
                  { value: '', label: '默认（年份升序 / 首指标降序）' },
                  ...query.metrics.map((m) => ({ value: m.id, label: getMetric(m.id)?.label ?? m.id })),
                  ...query.dimensions.map((d) => ({ value: d, label: dimensions.find((x) => x.id === d)?.label ?? d })),
                ]}
                value={sortValue}
                onChange={(v) => onChange({ ...query, sort: v ? [{ by: v, dir: sortDir }] : [] })}
                allowDeselect={false}
              />
              <SegmentedControl
                size="xs"
                value={sortDir}
                onChange={(v) => {
                  if (!sortValue) return;
                  onChange({ ...query, sort: [{ by: sortValue, dir: v as 'asc' | 'desc' }] });
                }}
                data={[{ label: '降序', value: 'desc' }, { label: '升序', value: 'asc' }]}
              />
            </Group>

            <Group grow gap="xs" align="flex-end">
              <Select
                size="xs"
                label="显示条数（Top N）"
                data={[
                  { value: '10', label: '前 10 组' },
                  { value: '20', label: '前 20 组' },
                  { value: '50', label: '前 50 组' },
                  { value: '100', label: '前 100 组' },
                  { value: 'all', label: '全部' },
                ]}
                value={limitValue}
                onChange={(v) => onChange({ ...query, limit: !v || v === 'all' ? null : Number(v) })}
                allowDeselect={false}
              />
              <Select
                size="xs"
                label="聚合方式"
                description="仅对可聚合指标生效"
                data={AGG_OPTIONS}
                value={aggValue}
                onChange={(v) => {
                  onChange({
                    ...query,
                    metrics: query.metrics.map((m) => {
                      const def = getMetric(m.id);
                      if (!def?.aggOptions) return m;
                      return v && def.aggOptions.includes(v as AggKind) ? { ...m, agg: v as AggKind } : { id: m.id };
                    }),
                  });
                }}
                allowDeselect={false}
              />
            </Group>
            <Text size="xs" c="dimmed">
              提示：比率、同比等派生指标由引擎计算，不受聚合方式影响。
            </Text>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
