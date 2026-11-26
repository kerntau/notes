'use client';

import { useEffect, useMemo, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import {
  Alert, Badge, Group, Paper, Progress, Select, SimpleGrid, Skeleton, Stack, Table, Tabs, Text, TextInput, Title,
} from '@mantine/core';
import { AlertCircle, Search } from 'lucide-react';
import {
  loadDictionary, loadQuality, loadSupport, type DictionaryEntry,
} from '@/lib/bi/load';
import { formatNumber } from '@/lib/charts/options';
import { biGridLocaleText, biGridTheme } from '@/components/bi/grid';

type Quality = {
  datasets: Record<string, {
    rows: number;
    fields: Record<string, { have: number; total: number; ratio: number }>;
    uniqueKeys?: { duplicateBusinessKeys?: number; rows?: number };
  }>;
  reconciliation: {
    year: number; annualPlan: number | null; schoolsPlan: number | null; plansPlan: number | null;
    annualApplicants: number | null; schoolsApplicants: number | null; plansApplicants: number | null;
    annualAdmitted: number | null; schoolsAdmitted: number | null; plansAdmitted: number | null;
    diffAnnualSchoolsPlan: number | null; diffAnnualPlansPlan: number | null;
  }[];
  sourceTypes: { plans: Record<string, number>; sources: Record<string, number> };
  confidence: Record<string, any>;
  checks: { rows: number; status: Record<string, number>; caliber: Record<string, number>; typeMissing: number };
  aliases: { count: number; pairs: { alias: string; canonical: string }[] };
  limitations: string[];
};

type CheckRow = Record<string, any>;

const DATASET_LABEL: Record<string, string> = {
  annual: '年度总表', schools: '院校年度', plans: '招生计划', exams: '考试科目', majors: '专业目录', policy: '年度政策',
};

export function QualityPanel() {
  const [quality, setQuality] = useState<Quality | null>(null);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState('plans');
  const [status, setStatus] = useState<string | null>(null);
  const [quick, setQuick] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([loadQuality<Quality>(), loadSupport<CheckRow[]>('checks'), loadDictionary()])
      .then(([q, c, d]) => {
        if (!alive) return;
        setQuality(q);
        setChecks(c);
        setDictionary(d);
      })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, []);

  const labels = useMemo(() => new Map(dictionary.map((d) => [`${d.dataset}:${d.field}`, d])), [dictionary]);

  const checksView = useMemo(
    () => (status ? checks.filter((r) => r.status === status) : checks),
    [checks, status],
  );

  const checkCols = useMemo<ColDef[]>(() => [
    { field: 'year', headerName: '年份', width: 70 },
    { field: 'school', headerName: '院校', flex: 1, minWidth: 160 },
    { field: 'type', headerName: '性质', width: 70, valueFormatter: (p) => p.value ?? '未公布' },
    { field: 'rows', headerName: '专业行', width: 75 },
    { field: 'sumAll', headerName: '全口径合计', width: 100 },
    { field: 'cPlan', headerName: 'C 表计划', width: 95 },
    { field: 'diff', headerName: '差额', width: 70 },
    { field: 'caliber', headerName: '最接近口径', width: 110 },
    { field: 'status', headerName: '判定', width: 85 },
    { field: 'confidence', headerName: '置信度', width: 80 },
  ], []);

  if (error) {
    return <Alert color="red" icon={<AlertCircle size={16} />} title="质量数据加载失败">{error}</Alert>;
  }
  if (!quality) return <Skeleton height={360} />;

  const duplicateKeys = quality.datasets.plans?.uniqueKeys?.duplicateBusinessKeys ?? 0;
  const maxDiffRow = quality.reconciliation.reduce((a, b) => (Math.abs(b.diffAnnualPlansPlan ?? 0) > Math.abs(a.diffAnnualPlansPlan ?? 0) ? b : a), quality.reconciliation[0]);
  const maxDiff = Math.abs(maxDiffRow?.diffAnnualPlansPlan ?? 0);
  const thirdParty = quality.sourceTypes.plans['第三方统计'] ?? 0;
  const totalPlans = quality.datasets.plans?.rows ?? 1;
  const inconsistent = quality.checks.status['不一致'] ?? 0;

  return (
    <Stack gap="sm">
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
        {[
          { value: String(duplicateKeys), label: '分专业重复业务键', note: '2021 拆分后为 0' },
          { value: formatNumber(maxDiff), label: '年度/分专业计划最大差额', note: `人；${maxDiffRow?.year ?? '—'} 年` },
          { value: `${((thirdParty / totalPlans) * 100).toFixed(1)}%`, label: '分专业记录第三方占比', note: `${formatNumber(thirdParty)} / ${formatNumber(totalPlans)}` },
          { value: String(inconsistent), label: '校年校验「不一致」', note: `共 ${quality.checks.rows} 个校年` },
        ].map((k) => (
          <Paper key={k.label} withBorder radius="md" p="xs" bg="var(--c-card)">
            <Text size="lg" fw={700} className="tnum">{k.value}</Text>
            <Text size="xs" c="dimmed">{k.label}</Text>
            <Text size="xs" c="dimmed">{k.note}</Text>
          </Paper>
        ))}
      </SimpleGrid>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={2} size="h4">字段覆盖率</Title>
          <Text size="xs" c="dimmed">有值行 / 总行；「未公布」与 null 均视为缺失</Text>
        </Group>
        <Tabs value={tab} onChange={(v) => setTab(v ?? 'plans')}>
          <Tabs.List style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
            {Object.keys(quality.datasets).map((ds) => (
              <Tabs.Tab key={ds} value={ds}>{DATASET_LABEL[ds] ?? ds}</Tabs.Tab>
            ))}
          </Tabs.List>
          {Object.entries(quality.datasets).map(([ds, info]) => (
            <Tabs.Panel key={ds} value={ds} pt="xs">
              <Table.ScrollContainer minWidth={700}>
                <Table highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>字段</Table.Th>
                      <Table.Th>含义</Table.Th>
                      <Table.Th>类型 / 单位</Table.Th>
                      <Table.Th ta="right">有值</Table.Th>
                      <Table.Th ta="right">总数</Table.Th>
                      <Table.Th w={180}>覆盖率</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {Object.entries(info.fields).map(([field, cov]) => {
                      const meta = labels.get(`${ds}:${field}`);
                      return (
                        <Table.Tr key={field}>
                          <Table.Td><Text size="xs" ff="monospace">{field}</Text></Table.Td>
                          <Table.Td><Text size="xs">{meta?.label ?? field}</Text></Table.Td>
                          <Table.Td><Text size="xs" c="dimmed">{meta ? `${meta.type}${meta.unit ? ` · ${meta.unit}` : ''}` : '—'}</Text></Table.Td>
                          <Table.Td ta="right" className="tnum">{cov.have.toLocaleString('zh-CN')}</Table.Td>
                          <Table.Td ta="right" className="tnum">{cov.total.toLocaleString('zh-CN')}</Table.Td>
                          <Table.Td>
                            <Group gap={6} wrap="nowrap">
                              <Progress value={cov.ratio * 100} size="xs" style={{ flex: 1 }} color={cov.ratio >= 0.99 ? 'teal' : cov.ratio >= 0.5 ? 'yellow' : 'orange'} />
                              <Text size="xs" c="dimmed" className="tnum">{(cov.ratio * 100).toFixed(1)}%</Text>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Tabs.Panel>
          ))}
        </Tabs>
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Title order={2} size="h4" mb={6}>计划口径对照</Title>
        <Table.ScrollContainer minWidth={900}>
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>年份</Table.Th>
                <Table.Th ta="right">年度总表</Table.Th>
                <Table.Th ta="right">院校表合计</Table.Th>
                <Table.Th ta="right">分专业合计</Table.Th>
                <Table.Th ta="right">年度−院校</Table.Th>
                <Table.Th ta="right">年度−分专业</Table.Th>
                <Table.Th>说明</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {quality.reconciliation.map((r) => (
                <Table.Tr key={r.year}>
                  <Table.Td><Text size="xs" fw={600}>{r.year}</Text></Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.annualPlan)}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.schoolsPlan)}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.plansPlan)}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.diffAnnualSchoolsPlan)}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.diffAnnualPlansPlan)}</Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed" lineClamp={2}>
                      {r.diffAnnualPlansPlan === 0 ? '一致' : '口径不同：院校表/分专业表可能未含全部计划类别'}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <div className="grid gap-3 lg:grid-cols-2">
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={2} size="h4" mb={6}>来源类型</Title>
          <Group gap={6} wrap="wrap">
            {Object.entries(quality.sourceTypes.sources).map(([k, v]) => (
              <Badge key={k} size="sm" variant="light" color="gray">{k} {formatNumber(v)}</Badge>
            ))}
          </Group>
          <Title order={3} size="h5" mt="sm" mb={6}>分专业记录来源</Title>
          <Group gap={6} wrap="wrap">
            {Object.entries(quality.sourceTypes.plans).map(([k, v]) => (
              <Badge key={k} size="sm" variant="light" color={k === '第三方统计' ? 'orange' : 'teal'}>{k} {formatNumber(v)}</Badge>
            ))}
          </Group>
          <Title order={3} size="h5" mt="sm" mb={6}>校年校验</Title>
          <Group gap={6} wrap="wrap">
            {Object.entries(quality.checks.status).map(([k, v]) => (
              <Badge key={k} size="sm" variant="light" color={k === '一致' ? 'teal' : k === '不一致' ? 'red' : 'yellow'}>{k} {v}</Badge>
            ))}
          </Group>
          {quality.checks.typeMissing > 0 && (
            <Text size="xs" c="dimmed" mt={6}>校验表办学性质缺失 {quality.checks.typeMissing} 行；已按院校表回填，仍缺者保留未公布。</Text>
          )}
          {Array.isArray(quality.confidence?.checksAnomalies) && quality.confidence.checksAnomalies.length > 0 && (
            <Text size="xs" c="dimmed" mt={4}>
              置信度异常：{quality.confidence.checksAnomalies.map((a: any) => `${a.year} ${a.school}「${a.confidence}」`).join('；')}
            </Text>
          )}
        </Paper>

        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={2} size="h4" mb={6}>院校别名归并</Title>
          <Text size="xs" c="dimmed" mb={6}>{quality.aliases.count} 组明确别名；只采用 transitions 中「（原…）」记录。</Text>
          <Stack gap={3}>
            {quality.aliases.pairs.slice(0, 13).map((p) => (
              <Text key={p.alias} size="xs">{p.alias} → <Text span fw={600}>{p.canonical}</Text></Text>
            ))}
          </Stack>
        </Paper>
      </div>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={2} size="h4">逐校计划校验</Title>
          <Group gap={6}>
            <TextInput
              size="xs"
              placeholder="搜索院校…"
              leftSection={<Search size={13} />}
              value={quick}
              onChange={(e) => setQuick(e.currentTarget.value)}
            />
            <Select
              size="xs"
              placeholder="判定"
              data={Object.keys(quality.checks.status).map((s) => ({ value: s, label: s }))}
              value={status}
              onChange={setStatus}
              clearable
              w={110}
            />
          </Group>
        </Group>
        <div style={{ height: 380, border: '1px solid var(--c-border)', borderRadius: 8, overflow: 'hidden' }}>
          <AgGridReact
          localeText={biGridLocaleText}
            theme={biGridTheme}
            rowData={checksView}
            columnDefs={checkCols}
            defaultColDef={{ sortable: true, resizable: true, suppressHeaderMenuButton: true }}
            quickFilterText={quick}
            pagination={false}
            rowBuffer={10}
            animateRows={false}
            suppressCellFocus
          />
        </div>
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Title order={2} size="h4" mb={6}>已知限制</Title>
        <Stack gap={3}>
          {quality.limitations.map((l) => <Text key={l} size="xs" c="dimmed">· {l}</Text>)}
        </Stack>
      </Paper>
    </Stack>
  );
}
