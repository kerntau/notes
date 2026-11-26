'use client';

// 数据探索工作台：数据集 → 指标/维度 → 筛选 → 图表/明细，全部走统一 AnalysisQuery。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon, Alert, Badge, Button, Divider, Group, Modal, Paper, ScrollArea,
  Select, Skeleton, Stack, Text, TextInput, Title, Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  AlertCircle, Copy, Download, RefreshCw, RotateCcw, Save, Sparkles,
} from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { useAnalysis, useDimensionValues } from '@/lib/bi/client';
import { DATASETS, getDataset, getDimension, getMetric } from '@/lib/bi/registry';
import type { AnalysisQuery, DatasetId, Filter } from '@/lib/bi/types';
import { decodeSearch, encodeSearch, updateUrl } from '@/lib/bi/url-state';
import { CHART_TYPES, getChartRequirement, type ChartTypeId } from '@/lib/charts/options';
import { adaptQueryForChart } from '@/lib/bi/query-adapt';
import { downloadCsv } from '@/lib/bi/csv';
import {
  getDashboard, listDashboards, newCard, newDashboard, saveDashboard,
  type DashboardConfig,
} from '@/lib/storage/dashboards';
import { loadPreferences, savePreferences } from '@/lib/storage/preferences';
import { ChartView, type DrillFilter } from './ChartView';
import { ResultTable } from './ResultTable';
import { CaliberPanel } from './CaliberPanel';
import { FilterChips } from './FilterChips';
import { ExploreControls } from './ExploreControls';
import { defaultChartFor, defaultExploreQuery } from '@/lib/bi/defaults';

function chartTitle(query: AnalysisQuery): string {
  const metric = query.metrics.map((m) => getMetric(m.id)?.label ?? m.id).join(' / ');
  const dims = query.dimensions.map((d) => getDimension(query.dataset, d)?.label ?? d).join(' × ');
  return dims ? `${metric} · 按${dims}` : metric;
}

export function ExploreWorkbench() {
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState<AnalysisQuery>(() => defaultExploreQuery('annual'));
  const [chartType, setChartType] = useState<ChartTypeId>('line');
  const [historyCount, setHistoryCount] = useState(0);
  const historyRef = useRef<{ query: AnalysisQuery; chartType: ChartTypeId }[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [dashboards, setDashboards] = useState<DashboardConfig[]>([]);
  const [saveTarget, setSaveTarget] = useState<string>('new');
  const [saveName, setSaveName] = useState('我的看板');
  const [cardTitle, setCardTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const values = useDimensionValues(query.dataset);

  // 首次加载：URL 优先，否则默认年度总览
  useEffect(() => {
    const search = window.location.search;
    const parsed = decodeSearch(search);
    if (parsed) {
      const adapted = adaptQueryForChart(parsed.query, parsed.chartType);
      setQuery(adapted.query);
      setChartType(parsed.chartType);
    } else {
      const ds = new URLSearchParams(search).get('ds') as DatasetId | null;
      if (ds && DATASETS[ds]) {
        setQuery(defaultExploreQuery(ds));
        setChartType(defaultChartFor(ds));
      } else {
        const prefs = loadPreferences();
        const last = prefs.lastDataset as DatasetId | undefined;
        if (last && DATASETS[last]) {
          const preferred = prefs.lastChartType as ChartTypeId | undefined;
          const type = preferred && CHART_TYPES.some((c) => c.id === preferred) ? preferred : defaultChartFor(last);
          const adapted = adaptQueryForChart(defaultExploreQuery(last), type);
          setQuery(adapted.query);
          setChartType(type);
        }
      }
    }
    setReady(true);
  }, []);

  // 浏览器前进/后退
  useEffect(() => {
    const onPop = () => {
      const parsed = decodeSearch(window.location.search);
      if (!parsed) return;
      const adapted = adaptQueryForChart(parsed.query, parsed.chartType);
      setQuery(adapted.query);
      setChartType(parsed.chartType);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // 状态写入 URL + 偏好
  useEffect(() => {
    if (!ready) return;
    updateUrl(query, chartType);
    savePreferences({ lastDataset: query.dataset, lastChartType: chartType });
  }, [query, chartType, ready]);

  const effectiveQuery = useMemo<AnalysisQuery>(() => ({
    ...query,
    distributionFor: chartType === 'boxplot' ? query.metrics[0]?.id ?? null : null,
  }), [query, chartType]);

  const state = useAnalysis(ready ? effectiveQuery : null);
  const result = state.result;

  const pushHistory = useCallback((snapshot: AnalysisQuery, type: ChartTypeId) => {
    historyRef.current = [...historyRef.current.slice(-29), { query: snapshot, chartType: type }];
    setHistoryCount(historyRef.current.length);
  }, []);

  const applyQuery = useCallback((next: AnalysisQuery) => {
    const adapted = adaptQueryForChart(next, chartType);
    if (adapted.changed) {
      notifications.show({
        title: `已适配${getChartRequirement(chartType).label}`,
        message: '为保证图表可渲染，已自动补足必要的指标或分组维度。',
        color: 'ocean',
      });
    }
    pushHistory(query, chartType);
    setQuery(adapted.query);
  }, [pushHistory, query, chartType]);

  const changeDataset = useCallback((dataset: DatasetId) => {
    historyRef.current = [];
    setHistoryCount(0);
    setQuery(defaultExploreQuery(dataset));
    setChartType(defaultChartFor(dataset));
  }, []);

  const changeChartType = useCallback((type: ChartTypeId) => {
    if (type === 'boxplot') {
      const def = getMetric(query.metrics[0]?.id ?? '');
      if (!def || !['sum', 'mean', 'median', 'min', 'max'].includes(def.kind)) {
        notifications.show({ title: '无法使用箱线图', message: '当前指标没有原始数值分布，请改用求和/平均类指标。', color: 'yellow' });
        return;
      }
    }
    const adapted = adaptQueryForChart(query, type);
    if (adapted.changed) {
      notifications.show({
        title: `已适配${getChartRequirement(type).label}`,
        message: '为满足图表要求，已自动调整指标或分组维度。',
        color: 'ocean',
      });
    }
    pushHistory(query, chartType);
    setQuery(adapted.query);
    setChartType(type);
  }, [pushHistory, query, chartType]);

  const onDrill = useCallback((filters: DrillFilter[]) => {
    let next = [...query.filters];
    for (const f of filters) {
      next = next.filter((x) => !(x.field === f.dimension && x.op === 'in'));
      next.push({ field: f.dimension, op: 'in', values: [f.value] });
    }
    applyQuery({ ...query, filters: next });
  }, [applyQuery, query]);

  const removeFilter = (index: number) => {
    const filters = query.filters.filter((_, i) => i !== index);
    applyQuery({ ...query, filters });
  };

  const clearFilters = () => {
    applyQuery({ ...query, filters: [], yearRange: getDataset(query.dataset).defaultYearRange ?? null });
  };

  const clearYear = () => {
    applyQuery({ ...query, yearRange: getDataset(query.dataset).defaultYearRange ?? null });
  };

  const undo = () => {
    const prev = historyRef.current.pop();
    setHistoryCount(historyRef.current.length);
    if (prev) {
      setQuery(prev.query);
      setChartType(prev.chartType);
    }
  };

  const reset = () => {
    historyRef.current = [];
    setHistoryCount(0);
    setQuery(defaultExploreQuery(query.dataset));
    setChartType(defaultChartFor(query.dataset));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}${encodeSearch(query, chartType)}`);
      notifications.show({ message: '分享链接已复制到剪贴板', color: 'teal' });
    } catch {
      notifications.show({ message: '复制失败，请从地址栏手动复制', color: 'red' });
    }
  };

  const openSave = async () => {
    setCardTitle(chartTitle(query));
    setSaveTarget('new');
    setSaveName('我的看板');
    setDashboards(await listDashboards());
    setSaveOpen(true);
  };

  const doSave = async () => {
    setSaving(true);
    try {
      if (saveTarget === 'new') {
        const dash = newDashboard(saveName.trim() || '我的看板');
        dash.cards = [newCard(cardTitle.trim() || chartTitle(query), effectiveQuery, chartType, 12)];
        const saved = await saveDashboard(dash);
        savePreferences({ lastDashboardId: saved.id });
        notifications.show({ title: '已保存', message: `图表已加入「${saved.name}」`, color: 'teal' });
      } else {
        const dash = await getDashboard(saveTarget);
        if (!dash) throw new Error('看板不存在');
        dash.cards = [...dash.cards, newCard(cardTitle.trim() || chartTitle(query), effectiveQuery, chartType, 12)];
        await saveDashboard(dash);
        notifications.show({ title: '已保存', message: `图表已加入「${dash.name}」`, color: 'teal' });
      }
      setSaveOpen(false);
    } catch (error) {
      notifications.show({ title: '保存失败', message: error instanceof Error ? error.message : String(error), color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const dataset = getDataset(query.dataset);
  const filterYearRange = query.yearRange;
  const defaultRange = dataset.defaultYearRange;
  const showYearChip = Boolean(filterYearRange && (!defaultRange || filterYearRange[0] !== defaultRange[0] || filterYearRange[1] !== defaultRange[1]));

  return (
    <PageShell
      fluid
      eyebrow="DATA EXPLORER"
      title="数据探索"
      description="选择数据集、指标与分组，叠加筛选后生成图表与明细。图表点击即下钻；计划数不等于录取人数，缺失值不按 0 计。"
      actions={(
        <Group gap={6}>
          <Button size="xs" variant="default" leftSection={<Copy size={14} />} onClick={copyLink}>分享链接</Button>
          <Button size="xs" variant="default" leftSection={<Save size={14} />} onClick={openSave}>保存到看板</Button>
          <Button size="xs" variant="default" leftSection={<RotateCcw size={14} />} onClick={reset}>重置</Button>
        </Group>
      )}
    >
      <Group gap={4} wrap="wrap">
        {(Object.keys(DATASETS) as DatasetId[]).map((id) => (
          <Button
            key={id}
            size="compact-sm"
            variant={query.dataset === id ? 'light' : 'subtle'}
            color={query.dataset === id ? 'ocean' : 'gray'}
            onClick={() => changeDataset(id)}
          >
            {DATASETS[id].label}
          </Button>
        ))}
        <Text size="xs" c="dimmed" ml="xs">{dataset.note}</Text>
      </Group>

      <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Paper id="explore-controls" withBorder p="xs" radius="md" bg="var(--c-card)" className="order-2 lg:order-1" style={{ alignSelf: 'start' }}>
          <ScrollArea h={{ base: 'auto', lg: 720 }} type="auto" offsetScrollbars>
            <ExploreControls
              query={query}
              onChange={applyQuery}
              chartType={chartType}
              onChartType={changeChartType}
              values={values}
            />
          </ScrollArea>
        </Paper>

        <Stack gap={12} className="order-1 lg:order-2" style={{ minWidth: 0 }}>
          <Paper withBorder radius="md" bg="var(--c-card)" p="sm">
            <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap" mb={6}>
              <div style={{ minWidth: 0 }}>
                <Group gap={8}>
                  <Title order={2} size="h3" lineClamp={1}>{chartTitle(query)}</Title>
                  <Badge size="sm" variant="light" color="ocean">{CHART_TYPES.find((c) => c.id === chartType)?.label}</Badge>
                </Group>
                <Text size="xs" c="dimmed" mt={2}>
                  {result ? `${result.groupCount.toLocaleString('zh-CN')} 组 · ${result.sourceRows.toLocaleString('zh-CN')} 行` : '计算中…'}
                  {result ? ` · ${result.meta.elapsedMs} ms` : ''}
                </Text>
              </div>
              <Group gap={6}>
                <Button component="a" href="#explore-controls" size="compact-xs" variant="default" className="lg:hidden">调整查询</Button>
                <Tooltip label="按当前结果导出 CSV">
                  <ActionIcon variant="default" size="md" disabled={!result} onClick={() => result && downloadCsv(result)} aria-label="导出 CSV">
                    <Download size={15} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="重新计算">
                  <ActionIcon variant="default" size="md" onClick={state.reload} aria-label="重新计算">
                    <RefreshCw size={15} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>

            <FilterChips
              dataset={query.dataset}
              filters={query.filters}
              yearRange={showYearChip && filterYearRange ? filterYearRange : null}
              onRemove={removeFilter}
              onClear={clearFilters}
              onClearYear={clearYear}
              onUndo={undo}
              canUndo={historyCount > 0}
            />

            <Divider my="sm" />

            {state.error ? (
              <Alert color="red" icon={<AlertCircle size={16} />} title="查询失败">
                <Stack gap="xs">
                  <Text size="sm">{state.error}</Text>
                  <Group>
                    <Button size="xs" variant="light" onClick={state.reload}>重试</Button>
                    <Button size="xs" variant="subtle" onClick={reset}>恢复默认</Button>
                  </Group>
                </Stack>
              </Alert>
            ) : state.loading || !result ? (
              <Skeleton height={360} radius="md" />
            ) : (
              <ChartView result={result} type={chartType} height={380} onDrill={onDrill} />
            )}
          </Paper>

          {result && <CaliberPanel result={result} />}

          <Paper withBorder radius="md" bg="var(--c-card)" p="sm">
            <Group justify="space-between" mb="xs">
              <Title order={3} size="h4">数据明细</Title>
              <Text size="xs" c="dimmed">与图表同源；可搜索、排序、导出</Text>
            </Group>
            {result ? <ResultTable result={result} /> : <Skeleton height={200} />}
          </Paper>
        </Stack>
      </div>

      <Modal opened={saveOpen} onClose={() => setSaveOpen(false)} title="保存到看板" size="md">
        <Stack gap="sm">
          <TextInput
            size="xs"
            label="图表标题"
            value={cardTitle}
            onChange={(e) => setCardTitle(e.currentTarget.value)}
            leftSection={<Sparkles size={14} />}
          />
          <Select
            size="xs"
            label="目标看板"
            data={[
              { value: 'new', label: '新建看板' },
              ...dashboards.map((d) => ({ value: d.id, label: `${d.name}（${d.cards.length} 图）` })),
            ]}
            value={saveTarget}
            onChange={(v) => setSaveTarget(v ?? 'new')}
            allowDeselect={false}
          />
          {saveTarget === 'new' && (
            <TextInput
              size="xs"
              label="新看板名称"
              value={saveName}
              onChange={(e) => setSaveName(e.currentTarget.value)}
            />
          )}
          <Text size="xs" c="dimmed">
            保存的是当前查询配置与图表类型，不是静态图片；数据更新后图表会随之更新。看板存储在本机浏览器。
          </Text>
          <Group justify="flex-end">
            <Button size="xs" variant="default" onClick={() => setSaveOpen(false)}>取消</Button>
            <Button size="xs" loading={saving} onClick={doSave}>保存</Button>
          </Group>
        </Stack>
      </Modal>
    </PageShell>
  );
}
