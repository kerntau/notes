'use client';

import { Button, Group, Text } from '@mantine/core';
import { RotateCcw, Undo2, X } from 'lucide-react';
import type { Filter, DatasetId } from '@/lib/bi/types';
import { getDimension } from '@/lib/bi/registry';

function filterLabel(dataset: DatasetId, f: Filter): string {
  const dim = getDimension(dataset, f.field);
  const label = dim?.label ?? f.field;
  const values = f.values.map((v) => String(v));
  const shown = values.length <= 2 ? values.join('、') : `${values.slice(0, 2).join('、')} 等 ${values.length} 项`;
  if (f.field === 'searchText') return `关键词：${shown}`;
  if (f.op === 'contains') return `${label}含「${shown}」`;
  if (f.op === 'range') return `${label} ${values[0]}—${values[1]}`;
  return `${label}：${shown}`;
}

export function FilterChips({
  dataset,
  filters,
  yearRange,
  onRemove,
  onClear,
  onClearYear,
  onUndo,
  canUndo,
}: {
  dataset: DatasetId;
  filters: Filter[];
  yearRange: [number, number] | null;
  onRemove: (index: number) => void;
  onClear: () => void;
  onClearYear: () => void;
  onUndo: () => void;
  canUndo: boolean;
}) {
  if (!filters.length && !yearRange) {
    return (
      <Group gap={6} wrap="wrap">
        <Text size="xs" c="dimmed">当前没有筛选条件；点击图表元素可自动下钻。</Text>
        {canUndo && (
          <Button size="compact-xs" variant="subtle" color="gray" leftSection={<Undo2 size={12} />} onClick={onUndo}>
            撤销
          </Button>
        )}
      </Group>
    );
  }
  return (
    <Group gap={6} wrap="wrap">
      {yearRange && (
        <Button
          size="compact-xs"
          variant="light"
          color="ocean"
          rightSection={<X size={11} />}
          onClick={onClearYear}
          className="tnum"
        >
          年份 {yearRange[0]}—{yearRange[1]}
        </Button>
      )}
      {filters.map((f, i) => (
        <Button
          key={`${f.field}-${i}`}
          size="compact-xs"
          variant="default"
          rightSection={<X size={11} />}
          onClick={() => onRemove(i)}
          maw={320}
        >
          <Text size="xs" truncate>{filterLabel(dataset, f)}</Text>
        </Button>
      ))}
      <Button
        size="compact-xs"
        variant="subtle"
        color="gray"
        leftSection={<Undo2 size={12} />}
        onClick={onUndo}
        disabled={!canUndo}
      >
        撤销
      </Button>
      <Button
        size="compact-xs"
        variant="subtle"
        color="gray"
        leftSection={<RotateCcw size={12} />}
        onClick={onClear}
      >
        全部清除
      </Button>
    </Group>
  );
}
