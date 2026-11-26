'use client';

import { useEffect, useMemo, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import {
  Alert, Badge, Group, Paper, Select, Skeleton, Stack, Table, Tabs, Text, TextInput, Title,
} from '@mantine/core';
import { AlertCircle, ExternalLink, Search } from 'lucide-react';
import { loadDictionary, loadSupport, type DictionaryEntry } from '@/lib/bi/load';
import { formatNumber } from '@/lib/charts/options';
import { biGridLocaleText, biGridTheme } from '@/components/bi/grid';

type Source = { id: string; title: string; url: string | null; date: string | null; type: string | null; scope: string | null };

const DATASET_LABEL: Record<string, string> = {
  annual: '年度总表', schools: '院校年度', plans: '招生计划', exams: '考试科目', majors: '专业目录', policy: '年度政策',
};

export function SourcesPanel() {
  const [sources, setSources] = useState<Source[]>([]);
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [scope, setScope] = useState<string | null>(null);
  const [quick, setQuick] = useState('');
  const [tab, setTab] = useState('sources');

  useEffect(() => {
    let alive = true;
    Promise.all([loadSupport<Source[]>('sources'), loadDictionary()])
      .then(([s, d]) => { if (alive) { setSources(s); setDictionary(d); } })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    return sources.filter((s) => {
      if (type && s.type !== type) return false;
      if (scope && s.scope !== scope) return false;
      return true;
    });
  }, [sources, type, scope]);

  const columns = useMemo<ColDef[]>(() => [
    { field: 'id', headerName: '编号', width: 80 },
    { field: 'title', headerName: '标题', flex: 1, minWidth: 360 },
    {
      field: 'url', headerName: '链接', width: 260, filter: false,
      cellRenderer: (p: any) => p.value
        ? <a href={p.value} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)' }}>{String(p.value).replace(/^https?:\/\//, '').slice(0, 42)}<ExternalLink size={10} style={{ display: 'inline', marginLeft: 2 }} /></a>
        : <Text size="xs" c="dimmed">未标注</Text>,
    },
    { field: 'date', headerName: '发布日期', width: 110 },
    { field: 'type', headerName: '来源类型', width: 100 },
    { field: 'scope', headerName: '涉及年份/对象', width: 150 },
  ], []);

  if (error) return <Alert color="red" icon={<AlertCircle size={16} />} title="来源数据加载失败">{error}</Alert>;
  if (!sources.length) return <Skeleton height={360} />;

  const typeCount = sources.reduce((o, s) => { const k = s.type ?? '未标注'; o[k] = (o[k] ?? 0) + 1; return o; }, {} as Record<string, number>);
  const scopes = [...new Set(sources.map((s) => s.scope).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'zh-CN', { numeric: true }));

  return (
    <Stack gap="sm">
      <Group gap={6} wrap="wrap">
        <Badge size="sm" variant="light" color="ocean">{formatNumber(sources.length)} 条来源</Badge>
        {Object.entries(typeCount).map(([k, v]) => (
          <Badge key={k} size="sm" variant="light" color={k === '第三方统计' ? 'orange' : k === '官方' ? 'teal' : 'gray'}>{k} {v}</Badge>
        ))}
        <Text size="xs" c="dimmed">院校表无逐校 sourceUrl；分专业/考试表有逐行链接。</Text>
      </Group>

      <Tabs value={tab} onChange={(v) => setTab(v ?? 'sources')}>
        <Tabs.List>
          <Tabs.Tab value="sources">来源清单</Tabs.Tab>
          <Tabs.Tab value="fields">字段追溯</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="sources" pt="sm">
          <Group gap="xs" mb="xs" wrap="wrap">
            <TextInput
              value={quick}
              onChange={(e) => setQuick(e.currentTarget.value)}
              placeholder="搜索标题、编号、链接…"
              leftSection={<Search size={14} />}
              size="xs"
              style={{ flex: 1, minWidth: 240 }}
            />
            <Select
              size="xs"
              placeholder="来源类型"
              data={Object.keys(typeCount).map((t) => ({ value: t, label: t }))}
              value={type}
              onChange={setType}
              clearable
              w={130}
            />
            <Select
              size="xs"
              placeholder="年份/对象"
              data={scopes.map((s) => ({ value: String(s), label: String(s) }))}
              value={scope}
              onChange={setScope}
              clearable
              searchable
              w={150}
            />
            <Text size="xs" c="dimmed" className="tnum">{filtered.length} 条</Text>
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
        </Tabs.Panel>

        <Tabs.Panel value="fields" pt="sm">
          <Stack gap="sm">
            {Object.entries(
              dictionary.reduce((o, d) => { (o[d.dataset] ??= []).push(d); return o; }, {} as Record<string, DictionaryEntry[]>),
            ).map(([ds, fields]) => (
              <Paper key={ds} withBorder radius="md" p="sm" bg="var(--c-card)">
                <Title order={3} size="h4" mb={4}>{DATASET_LABEL[ds] ?? ds}</Title>
                <Table.ScrollContainer minWidth={800}>
                  <Table highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>字段</Table.Th>
                        <Table.Th>含义</Table.Th>
                        <Table.Th>类型</Table.Th>
                        <Table.Th>单位</Table.Th>
                        <Table.Th>缺失语义</Table.Th>
                        <Table.Th>来源</Table.Th>
                        <Table.Th>说明</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {fields.map((f) => (
                        <Table.Tr key={f.field}>
                          <Table.Td><Text size="xs" ff="monospace">{f.field}</Text></Table.Td>
                          <Table.Td><Text size="xs">{f.label}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{f.type}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{f.unit || '—'}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{f.missing}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{f.source}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{f.note || '—'}</Text></Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Paper>
            ))}
            <Alert color="yellow" variant="light" icon={<AlertCircle size={15} />}>
              <Text size="xs">
                院校表仅提供年份级引用编号，无法逐校回链；分专业与考试表提供逐行原文链接，可点击查看。
              </Text>
            </Alert>
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
