'use client';

import Link from 'next/link';
import { Alert, Group, Paper, Skeleton, Text } from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import { useAnalysis } from '@/lib/bi/client';
import type { AnalysisQuery } from '@/lib/bi/types';
import { encodeSearch } from '@/lib/bi/url-state';
import { ChartView } from '@/components/bi/ChartView';
import type { ChartTypeId } from '@/lib/charts/options';

const planQuery: AnalysisQuery = {
  dataset: 'annual',
  metrics: [{ id: 'annual.planTotal' }],
  dimensions: ['year'],
  filters: [],
  yearRange: [2016, 2026],
  sort: [{ by: 'year', dir: 'asc' }],
  limit: null,
  distributionFor: null,
};

const structureQuery: AnalysisQuery = {
  dataset: 'schools',
  metrics: [{ id: 'schools.publicPlan' }, { id: 'schools.privatePlan' }],
  dimensions: ['year'],
  filters: [],
  yearRange: [2016, 2026],
  sort: [{ by: 'year', dir: 'asc' }],
  limit: null,
  distributionFor: null,
};

function TrendCard({ title, note, query, chartType }: { title: string; note: string; query: AnalysisQuery; chartType: ChartTypeId }) {
  const state = useAnalysis(query);
  return (
    <Paper withBorder p="sm" radius="md" bg="var(--c-card)">
      <Group justify="space-between" align="flex-start" mb={6}>
        <div>
          <Text fw={600} size="sm">{title}</Text>
          <Text size="xs" c="dimmed">{note}</Text>
        </div>
        <Link
          href={`/explore${encodeSearch(query, chartType)}`}
          style={{ fontSize: 11, color: 'var(--c-accent)' }}
        >
          打开探索 →
        </Link>
      </Group>
      {state.error ? (
        <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="图表加载失败">
          <Text size="xs">{state.error}</Text>
        </Alert>
      ) : state.loading || !state.result ? (
        <Skeleton height={260} radius="sm" />
      ) : (
        <ChartView result={state.result} type={chartType} height={260} />
      )}
    </Paper>
  );
}

export function HomeTrends() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <TrendCard
        title="招生计划总数（2016—2026）"
        note="年度总表口径；2022—2026 为第三方统计"
        query={planQuery}
        chartType="line"
      />
      <TrendCard
        title="公办 / 民办计划结构"
        note="院校表口径；与年度总表存在差额，详情见质量页"
        query={structureQuery}
        chartType="stackedBar"
      />
    </div>
  );
}
