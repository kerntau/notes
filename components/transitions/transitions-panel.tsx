'use client';

import { useEffect, useMemo, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import { Alert, Group, Select, Skeleton, Text, TextInput } from '@mantine/core';
import { AlertCircle, ExternalLink, Search } from 'lucide-react';
import { loadSupport } from '@/lib/bi/load';
import { biGridLocaleText, biGridTheme } from '@/components/bi/grid';

type Transition = { school: string; year: string; event: string | null; detail: string; source: string | null };

export function TransitionsPanel() {
  const [rows, setRows] = useState<Transition[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [event, setEvent] = useState<string | null>(null);
  const [year, setYear] = useState<string | null>(null);
  const [quick, setQuick] = useState('');

  useEffect(() => {
    let alive = true;
    loadSupport<Transition[]>('transitions')
      .then((d) => { if (alive) setRows(d); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(
    () => rows.filter((r) => (!event || r.event === event) && (!year || r.year === year)),
    [rows, event, year],
  );

  const columns = useMemo<ColDef[]>(() => [
    { field: 'year', headerName: '年份', width: 70 },
    { field: 'school', headerName: '院校', width: 220 },
    { field: 'event', headerName: '事件', width: 90 },
    { field: 'detail', headerName: '说明', flex: 1, minWidth: 480 },
    {
      field: 'source', headerName: '来源', width: 180, filter: false,
      cellRenderer: (p: any) => {
        const urls = String(p.value ?? '').match(/https?:\/\/[^\s；;，,、）)]+/g) ?? [];
        const first = urls[0];
        return first
          ? <a href={first} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)' }}>原文<ExternalLink size={10} style={{ display: 'inline', marginLeft: 2 }} /></a>
          : <Text size="xs" c="dimmed" lineClamp={1}>{p.value ?? '未标注'}</Text>;
      },
    },
  ], []);

  if (error) return <Alert color="red" icon={<AlertCircle size={16} />} title="院校变迁数据加载失败">{error}</Alert>;
  if (!rows.length) return <Skeleton height={320} />;

  const events = [...new Set(rows.map((r) => r.event).filter(Boolean))].sort();
  const years = [...new Set(rows.map((r) => r.year))].sort();

  return (
    <div>
      <Group gap="xs" mb="xs" wrap="wrap">
        <TextInput
          value={quick}
          onChange={(e) => setQuick(e.currentTarget.value)}
          placeholder="搜索院校、说明…"
          leftSection={<Search size={14} />}
          size="xs"
          style={{ flex: 1, minWidth: 220 }}
        />
        <Select size="xs" placeholder="事件类型" data={events.map((e) => ({ value: String(e), label: String(e) }))} value={event} onChange={setEvent} clearable w={120} />
        <Select size="xs" placeholder="年份" data={years.map((y) => ({ value: y, label: `${y} 年` }))} value={year} onChange={setYear} clearable w={100} />
        <Text size="xs" c="dimmed" className="tnum">{filtered.length} / {rows.length} 条</Text>
      </Group>
      <div style={{ height: 560, border: '1px solid var(--c-border)', borderRadius: 8, overflow: 'hidden' }}>
        <AgGridReact
          localeText={biGridLocaleText}
          theme={biGridTheme}
          rowData={filtered}
          columnDefs={columns}
          defaultColDef={{ sortable: true, resizable: true, suppressHeaderMenuButton: true }}
          quickFilterText={quick}
          pagination={false}
          rowBuffer={10}
          animateRows={false}
          suppressCellFocus
        />
      </div>
      <Text size="xs" c="dimmed" mt={6}>
        事件类型：新增招生、停招、恢复招生、转设、更名、升格、合并；未核实条目已在说明中注明。别名归并只采用「（原…）」明确记录。
      </Text>
    </div>
  );
}
