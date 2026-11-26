'use client';

import { useMemo, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import { Button, Group, Text, TextInput } from '@mantine/core';
import { Download, Search } from 'lucide-react';
import type { AnalysisResult } from '@/lib/bi/types';
import { downloadCsv } from '@/lib/bi/csv';
import { formatNumber } from '@/lib/charts/options';
import { biGridLocaleText, biGridTheme } from './grid';

export function ResultTable({ result, height = 430 }: { result: AnalysisResult; height?: number }) {
  const [quick, setQuick] = useState('');

  const columnDefs = useMemo<ColDef[]>(
    () => result.columns.map((c) => ({
      colId: c.id,
      headerName: c.type === 'metric' && c.unit ? `${c.label}（${c.unit}）` : c.label,
      valueGetter: (p) => p.data?.[c.id] ?? null,
      sortable: true,
      resizable: true,
      filter: false,
      minWidth: c.type === 'metric' ? 100 : 88,
      flex: c.type === 'dimension' ? 1 : 0,
      type: c.type === 'metric' ? 'numericColumn' : undefined,
      valueFormatter: (p) => {
        if (c.type === 'metric') return p.value === null || p.value === undefined ? '未公布' : formatNumber(p.value, c.precision ?? 0);
        return p.value === null || p.value === undefined || p.value === '' ? '未公布' : String(p.value);
      },
      cellStyle: c.type === 'metric'
        ? { textAlign: 'right', fontVariantNumeric: 'tabular-nums' }
        : undefined,
      headerTooltip: c.type === 'metric' ? `${c.label}${c.unit ? `，单位：${c.unit}` : ''}` : c.label,
    })),
    [result.columns],
  );

  if (!result.rows.length) {
    return (
      <Text size="sm" c="dimmed" ta="center" py="xl">
        当前条件下无明细；可减少筛选或放宽年份范围。
      </Text>
    );
  }

  return (
    <div>
      <Group gap="xs" mb="xs" wrap="wrap">
        <TextInput
          value={quick}
          onChange={(e) => setQuick(e.currentTarget.value)}
          placeholder="在当前结果中搜索…"
          leftSection={<Search size={14} />}
          size="xs"
          style={{ flex: 1, minWidth: 220 }}
        />
        <Text size="xs" c="dimmed" className="tnum">
          {result.rowCount.toLocaleString('zh-CN')} 组 / {result.sourceRows.toLocaleString('zh-CN')} 行
        </Text>
        <Button
          size="xs"
          variant="default"
          leftSection={<Download size={14} />}
          onClick={() => downloadCsv(result)}
        >
          导出 CSV
        </Button>
      </Group>
      <div style={{ height, width: '100%', overflow: 'hidden', border: '1px solid var(--c-border)', borderRadius: 8 }}>
        <AgGridReact
          localeText={biGridLocaleText}
          theme={biGridTheme}
          rowData={result.rows}
          columnDefs={columnDefs}
          defaultColDef={{ sortable: true, resizable: true, suppressHeaderMenuButton: true }}
          quickFilterText={quick}
          pagination={false}
          rowBuffer={12}
          suppressCellFocus
          animateRows={false}
          tooltipShowDelay={300}
        />
      </div>
      <Text size="xs" c="dimmed" mt={6}>
        表格与图表使用同一次查询结果；排序点击表头，缺失显示「未公布」。导出包含当前口径与覆盖率说明。
      </Text>
    </div>
  );
}
