'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert, Button, Group, MultiSelect, Paper, RangeSlider, SegmentedControl, Select, Skeleton, Stack, Text, Title,
} from '@mantine/core';
import { AlertCircle, Search } from 'lucide-react';
import { useAnalysis, useDimensionValues } from '@/lib/bi/client';
import type { AnalysisQuery, DatasetId, Filter } from '@/lib/bi/types';
import type { ChartTypeId } from '@/lib/charts/options';
import { encodeSearch } from '@/lib/bi/url-state';
import { CaliberPanel } from '@/components/bi/CaliberPanel';
import { ChartView } from '@/components/bi/ChartView';
import { ResultTable } from '@/components/bi/ResultTable';

const DATASET_OPTIONS: { value: DatasetId; label: string }[] = [
  { value: 'annual', label: '年度总表' },
  { value: 'plans', label: '招生计划' },
  { value: 'schools', label: '院校年度' },
];

const METRICS: Record<string, { value: string; label: string }[]> = {
  annual: [
    { value: 'annual.planTotal', label: '招生计划总数' },
    { value: 'annual.applicantsTotal', label: '报名人数' },
    { value: 'annual.admittedTotal', label: '录取总人数' },
    { value: 'annual.planGrowth', label: '计划年度增长率' },
  ],
  plans: [
    { value: 'plans.planTotal', label: '招生计划数' },
    { value: 'plans.publicPlan', label: '公办招生规模' },
    { value: 'plans.privatePlan', label: '民办招生规模' },
    { value: 'plans.schoolCount', label: '院校数量' },
    { value: 'plans.majorCount', label: '专业种类数' },
  ],
  schools: [
    { value: 'schools.plan', label: '院校表计划数' },
    { value: 'schools.publicPlan', label: '公办招生规模' },
    { value: 'schools.privatePlan', label: '民办招生规模' },
    { value: 'schools.schoolCount', label: '院校数量' },
  ],
};

export function TrendExplorer() {
  const [dataset, setDataset] = useState<DatasetId>('annual');
  const [metric, setMetric] = useState('annual.planTotal');
  const [secondDim, setSecondDim] = useState<string>('none');
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [locationFilter, setLocationFilter] = useState<string[]>([]);
  const [chartType, setChartType] = useState<ChartTypeId>('line');
  const [years, setYears] = useState<[number, number]>([2016, 2026]);
  const values = useDimensionValues(dataset);
  const hasType = dataset !== 'annual';
  const hasLocation = dataset !== 'annual';

  const changeDataset = (ds: DatasetId) => {
    setDataset(ds);
    setMetric(METRICS[ds][0].value);
    setSecondDim('none');
    setTypeFilter([]);
    setLocationFilter([]);
    setChartType('line');
  };

  const query = useMemo<AnalysisQuery>(() => {
    const filters: Filter[] = [];
    if (typeFilter.length) filters.push({ field: 'type', op: 'in' as const, values: typeFilter });
    if (locationFilter.length) filters.push({ field: 'location', op: 'in' as const, values: locationFilter });
    return {
      dataset,
      metrics: [{ id: metric }],
      dimensions: secondDim === 'none' ? ['year'] : ['year', secondDim],
      filters,
      yearRange: years,
      sort: [{ by: 'year', dir: 'asc' }],
      limit: secondDim === 'none' ? null : 200,
      distributionFor: null,
    };
  }, [dataset, metric, secondDim, typeFilter, locationFilter, years]);

  const state = useAnalysis(query);

  return (
    <Stack gap="sm">
      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group gap="xs" align="flex-end" wrap="wrap">
          <SegmentedControl
            size="xs"
            value={dataset}
            onChange={(v) => changeDataset(v as DatasetId)}
            data={DATASET_OPTIONS}
          />
          <Select
            size="xs"
            label="指标"
            data={METRICS[dataset]}
            value={metric}
            onChange={(v) => setMetric(v ?? METRICS[dataset][0].value)}
            allowDeselect={false}
            w={170}
          />
          <Select
            size="xs"
            label="第二分组"
            data={[
              { value: 'none', label: '无（按年份）' },
              ...(hasType ? [{ value: 'type', label: '办学性质' }] : []),
              ...(hasLocation ? [{ value: 'location', label: '所在地' }] : []),
            ]}
            value={secondDim}
            onChange={(v) => setSecondDim(v ?? 'none')}
            allowDeselect={false}
            w={130}
          />
          {hasType && (
            <MultiSelect
              size="xs"
              label="办学性质"
              data={[{ value: '公办', label: '公办' }, { value: '民办', label: '民办' }]}
              value={typeFilter}
              onChange={setTypeFilter}
              clearable
              w={130}
            />
          )}
          {hasLocation && (
            <MultiSelect
              size="xs"
              label="所在地"
              data={(values.location ?? []).filter((v) => v.value !== '未公布').map((v) => ({ value: String(v.value), label: String(v.value) }))}
              value={locationFilter}
              onChange={setLocationFilter}
              searchable
              clearable
              w={150}
            />
          )}
          <div>
            <Text size="xs" fw={500} mb={4}>图表</Text>
            <SegmentedControl
              size="xs"
              value={chartType}
              onChange={(v) => setChartType(v as ChartTypeId)}
              data={[
                { label: '折线', value: 'line' },
                { label: '面积', value: 'area' },
                { label: '堆叠', value: 'stackedBar' },
                { label: '柱状', value: 'bar' },
              ]}
            />
          </div>
        </Group>
        <div className="mt-3 max-w-md">
          <Text size="xs" c="dimmed" mb={4}>年份 {years[0]}—{years[1]}</Text>
          <RangeSlider
            min={2016}
            max={2026}
            step={1}
            size="xs"
            value={years}
            onChange={setYears}
            marks={[{ value: 2016, label: '2016' }, { value: 2026, label: '2026' }]}
            mb="sm"
          />
        </div>
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={4}>
          <Title order={2} size="h4">趋势图</Title>
          <Button
            size="compact-xs"
            variant="subtle"
            component={Link}
            href={`/explore${encodeSearch(query, chartType)}`}
            leftSection={<Search size={12} />}
          >
            在探索中打开
          </Button>
        </Group>
        {state.error ? (
          <Alert color="red" variant="light" icon={<AlertCircle size={15} />}>{state.error}</Alert>
        ) : state.loading || !state.result ? (
          <Skeleton height={360} />
        ) : (
          <ChartView result={state.result} type={chartType} height={360} />
        )}
      </Paper>

      {state.result && <CaliberPanel result={state.result} />}

      {state.result && (
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={2} size="h4" mb={6}>明细</Title>
          <ResultTable result={state.result} height={360} />
        </Paper>
      )}
    </Stack>
  );
}
