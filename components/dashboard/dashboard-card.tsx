'use client';

import { useMemo } from 'react';
import {
  ActionIcon, Alert, Badge, Box, Button, Group, Menu, Paper, Skeleton, Text, Tooltip,
} from '@mantine/core';
import {
  AlertCircle, ArrowDown, ArrowUp, Copy, GripVertical, Maximize2, MoreHorizontal, Pencil, Trash2,
} from 'lucide-react';
import { useAnalysis } from '@/lib/bi/client';
import { mergeDashboardQuery } from '@/lib/bi/dashboard';
import type { AnalysisResult, Filter } from '@/lib/bi/types';
import type { DashboardCard } from '@/lib/storage/dashboards';
import type { DrillFilter } from '@/components/bi/ChartView';
import { ChartView } from '@/components/bi/ChartView';

const WIDTH_CLASS: Record<4 | 6 | 12, string> = {
  4: 'col-span-12 md:col-span-6 lg:col-span-4',
  6: 'col-span-12 lg:col-span-6',
  12: 'col-span-12',
};

function coverageText(result: AnalysisResult): string {
  const first = result.columns.find((c) => c.type === 'metric');
  if (!first) return '';
  const cov = result.meta.metricCoverage[first.id];
  if (!cov) return '';
  return `${first.label}覆盖 ${cov.have}/${cov.total}`;
}

export function DashboardCardView({
  card,
  globalFilters,
  globalYearRange,
  onEdit,
  onDelete,
  onDuplicate,
  onResize,
  onHeight,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  onDrill,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: {
  card: DashboardCard;
  globalFilters: Filter[];
  globalYearRange: [number, number] | null;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onResize: (w: 4 | 6 | 12) => void;
  onHeight: (h: number) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onDrill: (filters: DrillFilter[]) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
}) {
  const query = useMemo(() => {
    const merged = mergeDashboardQuery(card.query, globalFilters, globalYearRange);
    return {
      ...merged,
      distributionFor: card.chartType === 'boxplot' ? merged.metrics[0]?.id ?? null : null,
    };
  }, [card.query, card.chartType, globalFilters, globalYearRange]);
  const conflict = query.filters.some((f) => f.values.includes('__无匹配__'))
    || Boolean(query.yearRange && query.yearRange[0] > query.yearRange[1]);
  const state = useAnalysis(conflict ? null : query);
  const result = state.result;

  return (
    <div
      className={WIDTH_CLASS[card.width]}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <Paper withBorder radius="md" p="xs" bg="var(--c-card)" style={{ height: card.height }}>
        <Group justify="space-between" gap={6} wrap="nowrap" mb={4}>
          <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }}>
            <Tooltip label="拖动排序">
              <Box
                draggable
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                role="button"
                tabIndex={0}
                aria-label="拖动图表"
                style={{ cursor: 'grab', display: 'flex', alignItems: 'center', color: 'var(--c-muted-fg)' }}
              >
                <GripVertical size={14} />
              </Box>
            </Tooltip>
            <Text size="sm" fw={600} truncate>{card.title}</Text>
          </Group>
          <Group gap={2} wrap="nowrap">
            <Badge size="xs" variant="light" color="gray">{result?.meta.datasetLabel ?? card.query.dataset}</Badge>
            {card.query.filters.length > 0 && (
              <Badge size="xs" variant="light" color="yellow">筛 {card.query.filters.length}</Badge>
            )}
            <Menu position="bottom-end" shadow="md" width={160}>
              <Menu.Target>
                <ActionIcon size="sm" variant="subtle" color="gray" aria-label="图表菜单">
                  <MoreHorizontal size={15} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<Pencil size={13} />} onClick={onEdit}>编辑查询</Menu.Item>
                <Menu.Item leftSection={<Copy size={13} />} onClick={onDuplicate}>复制图表</Menu.Item>
                <Menu.Item leftSection={<ArrowUp size={13} />} onClick={onMoveUp} disabled={!canMoveUp}>上移一位</Menu.Item>
                <Menu.Item leftSection={<ArrowDown size={13} />} onClick={onMoveDown} disabled={!canMoveDown}>下移一位</Menu.Item>
                <Menu.Label>卡片宽度</Menu.Label>
                <Menu.Item leftSection={<Maximize2 size={13} />} onClick={() => onResize(4)}>三分之一</Menu.Item>
                <Menu.Item leftSection={<Maximize2 size={13} />} onClick={() => onResize(6)}>一半</Menu.Item>
                <Menu.Item leftSection={<Maximize2 size={13} />} onClick={() => onResize(12)}>整行</Menu.Item>
                <Menu.Label>卡片高度</Menu.Label>
                <Menu.Item onClick={() => onHeight(320)}>紧凑</Menu.Item>
                <Menu.Item onClick={() => onHeight(380)}>标准</Menu.Item>
                <Menu.Item onClick={() => onHeight(480)}>加高</Menu.Item>
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<Trash2 size={13} />} onClick={onDelete}>删除图表</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>

        {conflict ? (
          <Alert color="yellow" variant="light" icon={<AlertCircle size={14} />} p="xs">
            <Text size="xs">全局筛选与本卡筛选冲突，当前没有可显示的数据。</Text>
            <Button size="compact-xs" variant="subtle" mt={4} onClick={onEdit}>编辑本卡筛选</Button>
          </Alert>
        ) : state.error ? (
          <Alert color="red" variant="light" icon={<AlertCircle size={14} />} p="xs">
            <Text size="xs">{state.error}</Text>
          </Alert>
        ) : state.loading || !result ? (
          <Skeleton height={card.height - 78} radius="sm" />
        ) : (
          <>
            <ChartView result={result} type={card.chartType} height={card.height - 86} onDrill={onDrill} />
            <Group justify="space-between" gap={4} mt={2} wrap="nowrap">
              <Text size="xs" c="dimmed" truncate>{coverageText(result)}</Text>
              <Text size="xs" c="dimmed" className="tnum">{result.groupCount} 组</Text>
            </Group>
          </>
        )}
      </Paper>
    </div>
  );
}
