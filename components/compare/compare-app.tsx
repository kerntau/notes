'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Badge, Grid, Group, MultiSelect, Paper, SegmentedControl, Select, Skeleton, Stack, Tabs, Text, Title,
} from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import { useAnalysis } from '@/lib/bi/client';
import { loadMajorEntities, loadSchoolEntities, type MajorEntity, type SchoolEntity } from '@/lib/bi/load';
import type { AnalysisQuery } from '@/lib/bi/types';
import { formatNumber } from '@/lib/charts/options';
import type { ChartTypeId } from '@/lib/charts/options';
import { ChartView } from '@/components/bi/ChartView';
import { BASE_PATH } from '@/lib/bi/base-path';
import { ResultTable } from '@/components/bi/ResultTable';

const SCHOOL_METRICS = [
  { value: 'schools.plan', label: '院校表计划数' },
  { value: 'schools.applicants', label: '报名人数' },
  { value: 'schools.admitted', label: '录取人数' },
  { value: 'schools.majorPoints', label: '专业点数' },
  { value: 'schools.avgPlan', label: '校均计划' },
  { value: 'schools.tuitionAvg', label: '平均学费' },
];

const MAJOR_METRICS = [
  { value: 'plans.planTotal', label: '招生计划数' },
  { value: 'plans.applicants', label: '报名人数' },
  { value: 'plans.admitted', label: '录取人数' },
  { value: 'plans.tuitionAvg', label: '平均学费' },
  { value: 'plans.schoolCount', label: '开设院校数' },
];

function useUrlSelection(key: 'schools' | 'majors'): string[] | null {
  const [initial, setInitial] = useState<string[] | null>(null);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get(key);
    setInitial(raw ? raw.split(',').filter(Boolean) : []);
  }, [key]);
  return initial;
}

function ComparePanel({
  kind,
  entities,
  selected,
  setSelected,
}: {
  kind: 'schools' | 'majors';
  entities: { id: string; name: string }[];
  selected: string[];
  setSelected: (ids: string[]) => void;
}) {
  const metrics = kind === 'schools' ? SCHOOL_METRICS : MAJOR_METRICS;
  const [metric, setMetric] = useState(metrics[0].value);
  const [chartType, setChartType] = useState<ChartTypeId>('line');

  const query = useMemo<AnalysisQuery | null>(() => {
    if (selected.length < 2) return null;
    return {
      dataset: kind === 'schools' ? 'schools' : 'plans',
      metrics: [{ id: metric }],
      dimensions: ['year', kind === 'schools' ? 'school' : 'major'],
      filters: [{ field: kind === 'schools' ? 'schoolId' : 'majorId', op: 'in', values: selected }],
      yearRange: [2016, 2026],
      sort: [{ by: 'year', dir: 'asc' }],
      limit: null,
      distributionFor: null,
    };
  }, [kind, metric, selected]);

  const state = useAnalysis(query);

  const latest = useMemo(() => {
    if (!state.result) return [];
    const years = state.result.rows.map((r) => Number(r.year)).filter(Number.isFinite);
    const last = years.length ? Math.max(...years) : null;
    return last === null ? [] : state.result.rows.filter((r) => Number(r.year) === last);
  }, [state.result]);

  const labelField = kind === 'schools' ? 'school' : 'major';

  return (
    <Stack gap="sm">
      <Group gap="xs" wrap="wrap" align="flex-end">
        <MultiSelect
          size="xs"
          label={kind === 'schools' ? '院校（2—5 所）' : '专业（2—5 个）'}
          data={entities.map((e) => ({ value: e.id, label: e.name }))}
          value={selected}
          onChange={(ids) => setSelected(ids.slice(0, 5))}
          maxValues={5}
          searchable
          clearable
          style={{ flex: 1, minWidth: 320 }}
          placeholder="选择要对比的对象"
        />
        <Select
          size="xs"
          label="指标"
          data={metrics}
          value={metric}
          onChange={(v) => setMetric(v ?? metrics[0].value)}
          allowDeselect={false}
          w={170}
        />
        <div>
          <Text size="xs" fw={500} mb={4}>图表</Text>
          <SegmentedControl
            size="xs"
            value={chartType}
            onChange={(v) => setChartType(v as ChartTypeId)}
            data={[{ label: '折线', value: 'line' }, { label: '柱状', value: 'bar' }]}
          />
        </div>
      </Group>

      {selected.length < 2 ? (
        <Alert color="gray" variant="light" icon={<AlertCircle size={15} />}>
          至少选择 2 个对象开始对比；最多 5 个。
        </Alert>
      ) : state.error ? (
        <Alert color="red" variant="light" icon={<AlertCircle size={15} />}>{state.error}</Alert>
      ) : state.loading || !state.result ? (
        <Skeleton height={340} />
      ) : (
        <>
          <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
            <Group justify="space-between" mb={4}>
              <Title order={3} size="h4">{metrics.find((m) => m.value === metric)?.label} · 按年份</Title>
              <Text size="xs" c="dimmed">{state.result.groupCount} 组 · {state.result.sourceRows} 行</Text>
            </Group>
            <ChartView result={state.result} type={chartType} height={340} />
          </Paper>

          {latest.length > 0 && (
            <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
              <Title order={3} size="h4" mb={6}>最新年份对照</Title>
              <Grid gutter="xs">
                {latest.map((r, i) => (
                  <Grid.Col key={i} span={{ base: 6, sm: 4, md: 2 }}>
                    <Paper withBorder radius="sm" p="xs">
                      <Text size="xs" c="dimmed" truncate>{String(r[labelField] ?? '—')}</Text>
                      <Text size="md" fw={700} className="tnum">{formatNumber(r[metric] as number)}</Text>
                    </Paper>
                  </Grid.Col>
                ))}
              </Grid>
            </Paper>
          )}

          <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
            <Title order={3} size="h4" mb={6}>明细</Title>
            <ResultTable result={state.result} height={380} />
          </Paper>
        </>
      )}
    </Stack>
  );
}

export function CompareApp() {
  const [schools, setSchools] = useState<SchoolEntity[]>([]);
  const [majors, setMajors] = useState<MajorEntity[]>([]);
  const [schoolSel, setSchoolSel] = useState<string[]>([]);
  const [majorSel, setMajorSel] = useState<string[]>([]);
  const [tab, setTab] = useState('schools');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const initialSchool = useUrlSelection('schools');
  const initialMajor = useUrlSelection('majors');
  const initSchool = useRef(false);
  const initMajor = useRef(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t === 'majors') setTab('majors');
    Promise.all([loadSchoolEntities(), loadMajorEntities()])
      .then(([s, m]) => { setSchools(s); setMajors(m); })
      .catch((e) => setErrMsg(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    if (!schools.length || initialSchool === null || initSchool.current) return;
    initSchool.current = true;
    setSchoolSel(initialSchool.length ? initialSchool.slice(0, 5) : [...schools].sort((a, b) => b.planTotal - a.planTotal).slice(0, 3).map((s) => s.id));
  }, [schools, initialSchool]);

  useEffect(() => {
    if (!majors.length || initialMajor === null || initMajor.current) return;
    initMajor.current = true;
    setMajorSel(initialMajor.length ? initialMajor.slice(0, 5) : [...majors].sort((a, b) => b.planTotal - a.planTotal).slice(0, 3).map((m) => m.id));
  }, [majors, initialMajor]);

  const updateUrl = (nextTab: string, nextSchools: string[], nextMajors: string[]) => {
    const p = new URLSearchParams();
    p.set('tab', nextTab);
    if (nextSchools.length) p.set('schools', nextSchools.join(','));
    if (nextMajors.length) p.set('majors', nextMajors.join(','));
    window.history.replaceState(null, '', `${BASE_PATH}/compare/?${p.toString()}`);
  };

  return (
    <Stack gap="sm">
      {errMsg && <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="对比数据加载失败">{errMsg}</Alert>}
      <Tabs value={tab} onChange={(v) => { const t = v ?? 'schools'; setTab(t); updateUrl(t, schoolSel, majorSel); }}>
        <Tabs.List>
          <Tabs.Tab value="schools">院校对比</Tabs.Tab>
          <Tabs.Tab value="majors">专业对比</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="schools" pt="sm">
          <ComparePanel
            kind="schools"
            entities={schools}
            selected={schoolSel}
            setSelected={(ids) => { setSchoolSel(ids); updateUrl('schools', ids, majorSel); }}
          />
        </Tabs.Panel>
        <Tabs.Panel value="majors" pt="sm">
          <ComparePanel
            kind="majors"
            entities={majors}
            selected={majorSel}
            setSelected={(ids) => { setMajorSel(ids); updateUrl('majors', schoolSel, ids); }}
          />
        </Tabs.Panel>
      </Tabs>
      <Text size="xs" c="dimmed">
        对比使用统一查询引擎；院校表计划口径逐年不同，跨年比较请结合质量页说明。缺失值显示「未公布」。
      </Text>
    </Stack>
  );
}
