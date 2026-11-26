'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ActionIcon, Badge, Button, Divider, Group, Menu, Modal, MultiSelect, Paper, RangeSlider,
  Select, SimpleGrid, Skeleton, Stack, Text, TextInput, Title, Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  Download, LayoutDashboard, Plus, Save, Trash2, Upload, X,
} from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { DashboardCardView } from '@/components/dashboard/dashboard-card';
import { CardEditor } from '@/components/dashboard/card-editor';
import { defaultChartFor, defaultExploreQuery } from '@/lib/bi/defaults';
import { DATASETS } from '@/lib/bi/registry';
import { PRESET_DASHBOARDS } from '@/lib/bi/dashboard';
import { useDimensionValues } from '@/lib/bi/client';
import { BASE_PATH } from '@/lib/bi/base-path';
import type { DatasetId, Filter } from '@/lib/bi/types';
import {
  deleteDashboard, exportDashboard, importDashboard, listDashboards,
  newCard, newDashboard, saveDashboard, type DashboardCard, type DashboardConfig,
} from '@/lib/storage/dashboards';
import { loadPreferences, savePreferences } from '@/lib/storage/preferences';
import type { DrillFilter } from '@/components/bi/ChartView';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const GLOBAL_FIELD_LABEL: Record<string, string> = {
  type: '办学性质',
  location: '所在地',
  school: '院校',
  year: '年份',
  major: '专业',
  majorCategory: '学科门类',
  planCategory: '计划类别',
  sourceType: '来源类型',
  confidence: '置信度',
  publicCourse: '已关联公共课',
};

function globalValues(filters: Filter[], field: string): string[] {
  return filters.find((f) => f.field === field)?.values.map(String) ?? [];
}

function setGlobalFilter(filters: Filter[], field: string, values: string[]): Filter[] {
  const rest = filters.filter((f) => f.field !== field);
  return values.length ? [...rest, { field, op: 'in', values }] : rest;
}

export function DashboardApp() {
  const [saved, setSaved] = useState<DashboardConfig[]>([]);
  const [active, setActive] = useState<DashboardConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [editorCard, setEditorCard] = useState<DashboardCard | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [yearLocal, setYearLocal] = useState<[number, number]>([2016, 2026]);
  const dragIndex = useRef<number | null>(null);
  const skipSaveRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const values = useDimensionValues('schools');

  const isPreset = Boolean(active?.id.startsWith('preset-'));
  const yearRange = active?.globalYearRange ?? null;

  useEffect(() => {
    setYearLocal(yearRange ?? [2016, 2026]);
  }, [yearRange]);

  const openDashboard = (d: DashboardConfig) => {
    const copy = clone(d);
    skipSaveRef.current = true;
    setActive(copy);
    savePreferences({ lastDashboardId: copy.id });
    window.history.replaceState(null, '', `${BASE_PATH}/dashboard/?id=${encodeURIComponent(copy.id)}`);
  };

  useEffect(() => {
    let alive = true;
    listDashboards().then((items) => {
      if (!alive) return;
      setSaved(items);
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id') ?? loadPreferences().lastDashboardId;
      const found = id ? items.find((d) => d.id === id) ?? PRESET_DASHBOARDS.find((d) => d.id === id) : null;
      if (found) openDashboard(found);
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { alive = false; };
  }, []);

  // 已保存看板自动落盘（预设不自动保存）
  useEffect(() => {
    if (!active || active.id.startsWith('preset-')) return;
    if (skipSaveRef.current) { skipSaveRef.current = false; return; }
    const timer = window.setTimeout(() => {
      saveDashboard(active).then((next) => {
        setSaved((prev) => {
          const i = prev.findIndex((d) => d.id === next.id);
          if (i < 0) return [...prev, next].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          const copy = [...prev];
          copy[i] = next;
          return copy;
        });
      }).catch(() => { /* 存储失败不阻塞编辑 */ });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [active]);

  const update = (updater: (d: DashboardConfig) => DashboardConfig) => {
    setActive((prev) => (prev ? updater(prev) : prev));
  };

  const createBlank = async () => {
    const d = newDashboard('我的看板');
    const next = await saveDashboard(d);
    setSaved((prev) => [next, ...prev]);
    openDashboard(next);
  };

  const saveAsCopy = async () => {
    if (!active) return;
    const base = newDashboard(`${active.name}（副本）`);
    const copy: DashboardConfig = {
      ...clone(active),
      id: base.id,
      name: base.name,
      createdAt: base.createdAt,
      updatedAt: base.updatedAt,
    };
    const next = await saveDashboard(copy);
    setSaved((prev) => [next, ...prev]);
    openDashboard(next);
    notifications.show({ message: '已保存为我的看板副本', color: 'teal' });
  };

  const removeActive = async () => {
    if (!active || isPreset) return;
    if (!window.confirm(`删除看板「${active.name}」？此操作只影响本机浏览器。`)) return;
    await deleteDashboard(active.id);
    setSaved((prev) => prev.filter((d) => d.id !== active.id));
    setActive(null);
    window.history.replaceState(null, '', `${BASE_PATH}/dashboard/`);
  };

  const rename = async () => {
    if (!active) return;
    const name = renameValue.trim();
    if (!name) return;
    if (isPreset) {
      const base = newDashboard(name);
      const copy: DashboardConfig = { ...clone(active), id: base.id, name, createdAt: base.createdAt, updatedAt: base.updatedAt };
      const next = await saveDashboard(copy);
      setSaved((prev) => [next, ...prev]);
      openDashboard(next);
    } else {
      update((d) => ({ ...d, name }));
    }
    setRenameOpen(false);
  };

  const addCard = (dataset: DatasetId) => {
    const query = defaultExploreQuery(dataset);
    const c = newCard(`${DATASETS[dataset].label}图表`, query, defaultChartFor(dataset), 6);
    setEditorCard(c);
    setEditorOpen(true);
  };

  const saveCard = (next: DashboardCard) => {
    update((d) => ({
      ...d,
      cards: d.cards.some((c) => c.id === next.id)
        ? d.cards.map((c) => (c.id === next.id ? next : c))
        : [...d.cards, next],
    }));
    setEditorOpen(false);
    if (isPreset) notifications.show({ message: '预设看板已修改；点击「另存为」可保留。', color: 'yellow' });
  };

  const duplicateCard = (card: DashboardCard) => {
    const c = newCard(`${card.title}（副本）`, clone(card.query), card.chartType, card.width);
    update((d) => ({ ...d, cards: [...d.cards, c] }));
  };

  const deleteCard = (id: string) => {
    if (!window.confirm('删除这张图表？')) return;
    update((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== id) }));
  };

  const resizeCard = (id: string, width: 4 | 6 | 12) => {
    update((d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? { ...c, width } : c)) }));
  };

  const resizeHeight = (id: string, height: number) => {
    update((d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? { ...c, height } : c)) }));
  };

  const moveCard = (id: string, dir: -1 | 1) => {
    update((d) => {
      const i = d.cards.findIndex((c) => c.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.cards.length) return d;
      const cards = [...d.cards];
      [cards[i], cards[j]] = [cards[j], cards[i]];
      return { ...d, cards };
    });
  };

  const drill = (filters: DrillFilter[]) => {
    update((d) => {
      let gf = [...d.globalFilters];
      let yr = d.globalYearRange;
      for (const f of filters) {
        const n = Number(f.value);
        if (f.dimension === 'year' && Number.isFinite(n)) {
          yr = [n, n];
        } else {
          gf = setGlobalFilter(gf, f.dimension, [String(f.value)]);
        }
      }
      return { ...d, globalFilters: gf, globalYearRange: yr };
    });
  };

  const updateGlobal = (field: string, vals: string[]) => {
    update((d) => ({ ...d, globalFilters: setGlobalFilter(d.globalFilters, field, vals) }));
  };

  const exportActive = () => {
    if (!active) return;
    const blob = new Blob([exportDashboard(active)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.name}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File) => {
    try {
      const d = importDashboard(await file.text());
      const next = await saveDashboard(d);
      setSaved((prev) => [next, ...prev]);
      openDashboard(next);
      notifications.show({ message: '看板已导入', color: 'teal' });
    } catch (error) {
      notifications.show({ title: '导入失败', message: error instanceof Error ? error.message : String(error), color: 'red' });
    }
  };

  const dropdown = useMemo(
    () => [...saved, ...PRESET_DASHBOARDS].map((d) => ({ value: d.id, label: `${d.name}${d.id.startsWith('preset-') ? '（预设）' : ''}` })),
    [saved],
  );

  const schoolOptions = (values.school ?? []).map((v) => ({ value: String(v.value), label: String(v.value) }));
  const locationOptions = (values.location ?? []).map((v) => ({ value: String(v.value), label: String(v.value) }));
  const typeVal = globalValues(active?.globalFilters ?? [], 'type');
  const locationVal = globalValues(active?.globalFilters ?? [], 'location');
  const schoolVal = globalValues(active?.globalFilters ?? [], 'school');
  const globalCount = (active?.globalFilters.length ?? 0) + (yearRange ? 1 : 0);

  return (
    <PageShell
      fluid
      eyebrow="DASHBOARD"
      title="自定义看板"
      description="把不同数据集与指标组合到同一页；全局筛选、图表交叉筛选、拖动排序、调整宽度，配置保存在本机浏览器。"
      actions={(
        <Group gap={6}>
          <Button size="xs" variant="default" leftSection={<Plus size={14} />} onClick={createBlank}>新建看板</Button>
          <Button size="xs" variant="default" leftSection={<Upload size={14} />} onClick={() => fileRef.current?.click()}>导入</Button>
          <Button size="xs" variant="default" leftSection={<Download size={14} />} onClick={exportActive} disabled={!active}>导出</Button>
          <Button size="xs" variant="default" leftSection={<Save size={14} />} onClick={saveAsCopy} disabled={!active}>另存为</Button>
        </Group>
      )}
    >
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) void importFile(f);
          e.currentTarget.value = '';
        }}
      />

      {loading ? (
        <Skeleton height={240} />
      ) : !active ? (
        <Stack gap="md">
          <div>
            <Title order={2} size="h3" mb={4}>预设分析模板</Title>
            <Text size="xs" c="dimmed" mb="xs">模板是查询配置，不是静态图表；打开后可另存为我的看板。</Text>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {PRESET_DASHBOARDS.map((p) => (
                <Paper key={p.id} withBorder radius="md" p="sm" bg="var(--c-card)">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Text fw={600} size="sm">{p.name}</Text>
                      <Text size="xs" c="dimmed" mt={2}>{p.description}</Text>
                    </div>
                    <Badge size="xs" variant="light" color="ocean">{p.cards.length} 图</Badge>
                  </Group>
                  <Button size="xs" variant="light" mt="sm" onClick={() => openDashboard(p)}>打开模板</Button>
                </Paper>
              ))}
            </SimpleGrid>
          </div>

          <Divider />

          <div>
            <Group justify="space-between">
              <Title order={2} size="h3">我的看板</Title>
              <Text size="xs" c="dimmed">{saved.length} 个</Text>
            </Group>
            {saved.length ? (
              <Stack gap={6} mt="xs">
                {saved.map((d) => (
                  <Paper key={d.id} withBorder radius="md" p="xs" bg="var(--c-card)">
                    <Group justify="space-between" wrap="nowrap">
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" fw={600} truncate>{d.name}</Text>
                        <Text size="xs" c="dimmed">{d.cards.length} 个图表 · 更新于 {new Date(d.updatedAt).toLocaleString('zh-CN', { hour12: false })}</Text>
                      </div>
                      <Group gap={4}>
                        <Button size="xs" variant="light" onClick={() => openDashboard(d)}>打开</Button>
                        <ActionIcon size="sm" variant="subtle" color="gray" onClick={() => { if (!window.confirm(`删除看板「${d.name}」？`)) return; void deleteDashboard(d.id).then(() => setSaved((prev) => prev.filter((x) => x.id !== d.id))); }} aria-label="删除">
                          <Trash2 size={14} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  </Paper>
                ))}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed" mt="xs">还没有保存的看板。新建一个，或在数据探索页把图表保存到看板。</Text>
            )}
          </div>
        </Stack>
      ) : (
        <Stack gap="sm">
          <Paper withBorder radius="md" p="xs" bg="var(--c-card)">
            <Group justify="space-between" gap="xs" wrap="wrap">
              <Group gap={6}>
                <LayoutDashboard size={16} />
                <Text fw={600} size="sm">{active.name}</Text>
                <Badge size="xs" variant="light" color={isPreset ? 'yellow' : 'ocean'}>
                  {isPreset ? '预设' : '已保存'}
                </Badge>
                <Text size="xs" c="dimmed">{active.cards.length} 个图表</Text>
              </Group>
              <Group gap={6}>
                <Select
                  size="xs"
                  value={active.id}
                  data={dropdown}
                  onChange={(id) => {
                    const d = saved.find((x) => x.id === id) ?? PRESET_DASHBOARDS.find((x) => x.id === id);
                    if (d) openDashboard(d);
                  }}
                  allowDeselect={false}
                  w={220}
                />
                <Button size="xs" variant="default" onClick={() => { setRenameValue(active.name); setRenameOpen(true); }}>重命名</Button>
                {!isPreset && (
                  <Button size="xs" variant="default" color="red" leftSection={<Trash2 size={13} />} onClick={removeActive}>删除</Button>
                )}
                <Menu position="bottom-end" shadow="md">
                  <Menu.Target>
                    <Button size="xs" leftSection={<Plus size={14} />}>添加图表</Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {(Object.keys(DATASETS) as DatasetId[]).map((ds) => (
                      <Menu.Item key={ds} onClick={() => addCard(ds)}>{DATASETS[ds].label}</Menu.Item>
                    ))}
                  </Menu.Dropdown>
                </Menu>
                <Tooltip label="回到看板列表">
                  <Button size="xs" variant="subtle" onClick={() => { setActive(null); window.history.replaceState(null, '', `${BASE_PATH}/dashboard/`); }}>列表</Button>
                </Tooltip>
              </Group>
            </Group>
          </Paper>

          <Paper withBorder radius="md" p="xs" bg="var(--c-card)">
            <Group justify="space-between" mb={4}>
              <Group gap={6}>
                <Text size="xs" fw={600}>全局筛选</Text>
                <Badge size="xs" variant="light" color="gray">{globalCount}</Badge>
                <Text size="xs" c="dimmed">应用到所有支持该维度的图表</Text>
              </Group>
              <Button size="compact-xs" variant="subtle" color="gray" onClick={() => update((d) => ({ ...d, globalFilters: [], globalYearRange: null }))}>清除全部</Button>
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="xs">
              <div>
                <Text size="xs" c="dimmed" mb={4}>年份 {yearLocal[0]}—{yearLocal[1]}</Text>
                <RangeSlider
                  min={2016}
                  max={2026}
                  step={1}
                  size="xs"
                  value={yearLocal}
                  onChange={setYearLocal}
                  onChangeEnd={(v) => update((d) => ({ ...d, globalYearRange: [v[0], v[1]] }))}
                  marks={[{ value: 2016, label: '2016' }, { value: 2026, label: '2026' }]}
                  mb="sm"
                />
              </div>
              <MultiSelect
                size="xs"
                label="办学性质"
                data={[{ value: '公办', label: '公办' }, { value: '民办', label: '民办' }]}
                value={typeVal}
                onChange={(v) => updateGlobal('type', v)}
                clearable
              />
              <MultiSelect
                size="xs"
                label="所在地"
                data={locationOptions}
                value={locationVal}
                onChange={(v) => updateGlobal('location', v)}
                searchable
                clearable
              />
              <MultiSelect
                size="xs"
                label="院校"
                data={schoolOptions}
                value={schoolVal}
                onChange={(v) => updateGlobal('school', v)}
                searchable
                clearable
              />
            </SimpleGrid>
            {(active.globalFilters.length > 0 || active.globalYearRange) && (
              <Group gap={6} mt="xs" wrap="wrap">
                {active.globalYearRange && (
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="ocean"
                    rightSection={<X size={11} />}
                    onClick={() => update((d) => ({ ...d, globalYearRange: null }))}
                  >
                    年份 {active.globalYearRange[0]}—{active.globalYearRange[1]}
                  </Button>
                )}
                {active.globalFilters.map((f, i) => (
                  <Button
                    key={`${f.field}-${i}`}
                    size="compact-xs"
                    variant="default"
                    rightSection={<X size={11} />}
                    onClick={() => updateGlobal(f.field, [])}
                    maw={320}
                  >
                    <Text size="xs" truncate>
                      {GLOBAL_FIELD_LABEL[f.field] ?? f.field}：{f.values.map(String).join('、')}
                    </Text>
                  </Button>
                ))}
              </Group>
            )}
          </Paper>

          {active.cards.length ? (
            <div className="grid grid-cols-12 gap-3">
              {active.cards.map((card, index) => (
                <DashboardCardView
                  key={card.id}
                  card={card}
                  globalFilters={active.globalFilters}
                  globalYearRange={active.globalYearRange}
                  onEdit={() => { setEditorCard(card); setEditorOpen(true); }}
                  onDelete={() => deleteCard(card.id)}
                  onDuplicate={() => duplicateCard(card)}
                  onResize={(w) => resizeCard(card.id, w)}
                  onHeight={(h) => resizeHeight(card.id, h)}
                  onMoveUp={() => moveCard(card.id, -1)}
                  onMoveDown={() => moveCard(card.id, 1)}
                  canMoveUp={index > 0}
                  canMoveDown={index < active.cards.length - 1}
                  onDrill={drill}
                  onDragStart={() => { dragIndex.current = index; }}
                  onDragEnd={() => { dragIndex.current = null; }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    const from = dragIndex.current;
                    dragIndex.current = null;
                    if (from === null || from === index) return;
                    update((d) => {
                      const cards = [...d.cards];
                      const [moved] = cards.splice(from, 1);
                      cards.splice(index, 0, moved);
                      return { ...d, cards };
                    });
                  }}
                />
              ))}
            </div>
          ) : (
            <Paper withBorder radius="md" p="xl" bg="var(--c-card)">
              <Stack align="center" gap="xs">
                <LayoutDashboard size={26} color="var(--c-muted-fg)" />
                <Text fw={600}>看板还是空的</Text>
                <Text size="xs" c="dimmed">添加一个图表，或从数据探索页保存当前查询。</Text>
                <Group>
                  <Menu position="bottom">
                    <Menu.Target><Button size="xs" leftSection={<Plus size={14} />}>添加图表</Button></Menu.Target>
                    <Menu.Dropdown>
                      {(Object.keys(DATASETS) as DatasetId[]).map((ds) => (
                        <Menu.Item key={ds} onClick={() => addCard(ds)}>{DATASETS[ds].label}</Menu.Item>
                      ))}
                    </Menu.Dropdown>
                  </Menu>
                  <Button size="xs" variant="default" component={Link} href="/explore">去数据探索</Button>
                </Group>
              </Stack>
            </Paper>
          )}
        </Stack>
      )}

      <CardEditor
        card={editorCard}
        opened={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSave={saveCard}
      />

      <Modal opened={renameOpen} onClose={() => setRenameOpen(false)} title="重命名看板" size="sm">
        <Stack gap="sm">
          <TextInput
            size="xs"
            label="名称"
            value={renameValue}
            onChange={(e) => setRenameValue(e.currentTarget.value)}
            data-autofocus
          />
          <Group justify="flex-end">
            <Button size="xs" variant="default" onClick={() => setRenameOpen(false)}>取消</Button>
            <Button size="xs" onClick={rename}>保存</Button>
          </Group>
        </Stack>
      </Modal>
    </PageShell>
  );
}
