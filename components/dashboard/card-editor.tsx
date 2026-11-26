'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Group, Modal, Select, Skeleton, Stack, Text, TextInput,
} from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import { useAnalysis, useDimensionValues } from '@/lib/bi/client';
import { adaptQueryForChart } from '@/lib/bi/query-adapt';
import { getChartRequirement, type ChartTypeId } from '@/lib/charts/options';
import type { AnalysisQuery } from '@/lib/bi/types';
import type { DashboardCard } from '@/lib/storage/dashboards';
import { ExploreControls } from '@/components/bi/ExploreControls';
import { ChartView } from '@/components/bi/ChartView';

function cloneQuery(q: AnalysisQuery): AnalysisQuery {
  return JSON.parse(JSON.stringify(q)) as AnalysisQuery;
}

export function CardEditor({
  card,
  opened,
  onClose,
  onSave,
}: {
  card: DashboardCard | null;
  opened: boolean;
  onClose: () => void;
  onSave: (next: DashboardCard) => void;
}) {
  const [title, setTitle] = useState('');
  const [width, setWidth] = useState('6');
  const [query, setQuery] = useState<AnalysisQuery | null>(null);
  const [chartType, setChartType] = useState<ChartTypeId>('bar');
  const values = useDimensionValues(query?.dataset ?? 'annual');

  useEffect(() => {
    if (!card || !opened) return;
    setTitle(card.title);
    setWidth(String(card.width));
    setQuery(cloneQuery(card.query));
    setChartType(card.chartType);
  }, [card, opened]);

  const perChartQuery = useMemo<AnalysisQuery | null>(() => query ? ({
    ...query,
    distributionFor: chartType === 'boxplot' ? query.metrics[0]?.id ?? null : null,
  }) : null, [query, chartType]);

  const state = useAnalysis(opened ? perChartQuery : null);

  const changeChart = (type: ChartTypeId) => {
    if (!query) return;
    const adapted = adaptQueryForChart(query, type);
    setQuery(adapted.query);
    setChartType(type);
  };

  const save = () => {
    if (!card || !query) return;
    onSave({
      ...card,
      title: title.trim() || card.title,
      width: Number(width) as 4 | 6 | 12,
      query: { ...query, distributionFor: chartType === 'boxplot' ? query.metrics[0]?.id ?? null : null },
      chartType,
    });
  };

  return (
    <Modal opened={opened} onClose={onClose} title="编辑图表" size="xl" styles={{ body: { maxHeight: '72vh', overflowY: 'auto' } }}>
      <Stack gap="sm">
        <Group grow align="flex-end">
          <TextInput size="xs" label="标题" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
          <Select
            size="xs"
            label="卡片宽度"
            value={width}
            onChange={(v) => setWidth(v ?? '6')}
            data={[{ value: '4', label: '三分之一' }, { value: '6', label: '一半' }, { value: '12', label: '整行' }]}
            allowDeselect={false}
          />
        </Group>

        {query && (
          <ExploreControls
            query={query}
            onChange={setQuery}
            chartType={chartType}
            onChartType={changeChart}
            values={values}
          />
        )}

        <div style={{ border: '1px solid var(--c-border)', borderRadius: 8, padding: 8, background: 'var(--c-card)' }}>
          <Text size="xs" fw={500} mb={4}>预览</Text>
          {state.error ? (
            <Alert color="red" variant="light" icon={<AlertCircle size={14} />} p="xs">
              <Text size="xs">{state.error}</Text>
            </Alert>
          ) : state.loading || !state.result ? (
            <Skeleton height={240} />
          ) : (
            <ChartView result={state.result} type={chartType} height={240} />
          )}
        </div>

        <Group justify="flex-end">
          <Button size="xs" variant="default" onClick={onClose}>取消</Button>
          <Button size="xs" onClick={save}>保存图表</Button>
        </Group>
        <Text size="xs" c="dimmed">
          图表保存的是查询配置；数据或全局筛选变化后会重新计算。当前图表：{getChartRequirement(chartType).label}。
        </Text>
      </Stack>
    </Modal>
  );
}
