'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert, Badge, Button, Group, Paper, Select, Stack, Table, Text, TextInput,
} from '@mantine/core';
import { AlertCircle, Info, Search } from 'lucide-react';
import { loadDataset, loadMajorEntities, type MajorEntity } from '@/lib/bi/load';
import { formatNumber } from '@/lib/charts/options';

type Raw = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined || v === '' ? '未公布' : String(v));
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const OPEN = /^(不限(专业)?|不限定报考专业|不限专业（非艺术）|对专科阶段专业不作限定|报考专业可以不受专科阶段所学专业限制)/;

export function MajorDirectory() {
  const [rows, setRows] = useState<MajorEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState('plan');
  const [scopeQ, setScopeQ] = useState('');
  const [scopeYear, setScopeYear] = useState('2026');
  const [scopeRows, setScopeRows] = useState<Raw[]>([]);
  const [scopeLoading, setScopeLoading] = useState(false);
  const [scopeRan, setScopeRan] = useState(false);
  const [scopeMissing, setScopeMissing] = useState(0);
  const [scopeTotal, setScopeTotal] = useState(0);

  useEffect(() => {
    let alive = true;
    loadMajorEntities()
      .then((data) => { if (alive) setRows(data); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const categories = useMemo(
    () => [...new Set(rows.map((r) => r.majorCategory).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'zh-CN')),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (category && r.majorCategory !== category) return false;
      if (needle) {
        const hay = [r.name, r.code, r.majorCategory].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
      if (sort === 'schools') return b.schoolCount - a.schoolCount;
      return b.planTotal - a.planTotal;
    });
  }, [rows, q, category, sort]);

  const runScope = async () => {
    const needle = scopeQ.trim();
    if (!needle) return;
    setScopeLoading(true);
    setScopeRan(true);
    try {
      const all = await loadDataset('plans', [Number(scopeYear)]);
      const missing = all.filter((r) => !String(r.scope ?? '').trim()).length;
      setScopeMissing(missing);
      const matched = all.filter((r) => {
        const s = String(r.scope ?? '').trim();
        return Boolean(s) && (OPEN.test(s) || s.includes(needle));
      });
      const map = new Map<string, Raw & { planTotal: number }>();
      for (const r of matched) {
        const key = `${r.schoolId}|${r.major}`;
        const e = map.get(key);
        if (e) e.planTotal += num(r.planTotalNum) ?? 0;
        else map.set(key, { ...r, planTotal: num(r.planTotalNum) ?? 0 });
      }
      setScopeTotal(map.size);
      setScopeRows([...map.values()].sort((a, b) => b.planTotal - a.planTotal).slice(0, 50));
    } finally {
      setScopeLoading(false);
    }
  };

  return (
    <Stack gap="md">
      {error && <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="专业数据加载失败">{error}</Alert>}
      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Group gap={6}>
            <Search size={15} />
            <Text fw={600} size="sm">专科专业反查本科专业（原文匹配）</Text>
          </Group>
          <Badge size="xs" variant="light" color="gray">不构成报考资格判定</Badge>
        </Group>
        <Group gap="xs" wrap="wrap">
          <TextInput
            value={scopeQ}
            onChange={(e) => setScopeQ(e.currentTarget.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') runScope(); }}
            placeholder="输入专科专业关键词，如：护理、计算机、会计"
            size="xs"
            style={{ flex: 1, minWidth: 260 }}
          />
          <Select
            size="xs"
            data={Array.from({ length: 11 }, (_, i) => String(2026 - i))}
            value={scopeYear}
            onChange={(v) => { setScopeYear(v ?? '2026'); setScopeRan(false); setScopeRows([]); setScopeMissing(0); setScopeTotal(0); }}
            allowDeselect={false}
            w={100}
            aria-label="反查年份"
          />
          <Button size="xs" onClick={runScope} loading={scopeLoading}>按 {scopeYear} 报考范围反查</Button>
        </Group>
        <Alert color="yellow" variant="light" icon={<Info size={14} />} mt="xs" p="xs">
          <Text size="xs">
            仅按所选年份招生计划「报考范围」原文做关键词匹配；「不限」类专业默认纳入；未公布报考范围的行不参与匹配。
            能否报考以院校当年招生简章与省教育厅文件为准。
          </Text>
        </Alert>
        {scopeRan && (
          <Stack gap={6} mt="xs">
            <Text size="xs" c="dimmed">
              匹配 {scopeTotal} 个「院校 × 专业」；当前显示前 {Math.min(scopeRows.length, 50)} 个。{scopeYear} 年另有 {scopeMissing} 行未公布报考范围，未参与匹配。
            </Text>
            {scopeRows.length ? (
              <Table.ScrollContainer minWidth={900}>
                <Table highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>院校</Table.Th>
                      <Table.Th>本科专业</Table.Th>
                      <Table.Th ta="right">计划</Table.Th>
                      <Table.Th>报考范围原文</Table.Th>
                      <Table.Th>来源</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {scopeRows.map((r, i) => (
                      <Table.Tr key={`${r.schoolId}-${r.major}-${i}`}>
                        <Table.Td><Text size="xs">{str(r.school)}</Text></Table.Td>
                        <Table.Td>
                          <Link href={`/majors/${r.majorId}`} style={{ color: 'var(--c-accent)', fontSize: 12 }}>
                            {str(r.major)}
                          </Link>
                        </Table.Td>
                        <Table.Td ta="right" className="tnum">{formatNumber(r.planTotal)}</Table.Td>
                        <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={360}>{str(r.scope)}</Text></Table.Td>
                        <Table.Td>
                          {String(r.sourceUrl ?? '').match(/https?:\/\/[^\s；;，,、）)]+/g)?.slice(0, 1).map((u: string) => (
                            <a key={u} href={u} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11 }}>原文</a>
                          )) ?? <Text size="xs" c="dimmed">未标注</Text>}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            ) : (
              <Text size="xs" c="dimmed">没有匹配到专业；可换用更短的关键词。</Text>
            )}
          </Stack>
        )}
      </Paper>

      <Group gap="xs" wrap="wrap">
        <TextInput
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          placeholder="搜索专业名称、代码、学科门类…"
          leftSection={<Search size={14} />}
          size="xs"
          style={{ flex: 1, minWidth: 240 }}
        />
        <Select
          size="xs"
          placeholder="学科门类"
          data={categories.map((c) => ({ value: String(c), label: String(c) }))}
          value={category}
          onChange={setCategory}
          clearable
          w={130}
        />
        <Select
          size="xs"
          value={sort}
          onChange={(v) => setSort(v ?? 'plan')}
          data={[
            { value: 'plan', label: '按历年计划' },
            { value: 'schools', label: '按开设院校' },
            { value: 'name', label: '按名称' },
          ]}
          w={130}
          allowDeselect={false}
        />
        <Text size="xs" c="dimmed" className="tnum">{loading ? '载入中…' : `${filtered.length} / ${rows.length} 个专业`}</Text>
      </Group>

      <Paper withBorder radius="md" bg="var(--c-card)">
        <Table.ScrollContainer minWidth={860}>
          <Table highlightOnHover stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>专业</Table.Th>
                <Table.Th>代码</Table.Th>
                <Table.Th>学科门类</Table.Th>
                <Table.Th>在招年份</Table.Th>
                <Table.Th ta="right">开设院校</Table.Th>
                <Table.Th ta="right">历年计划合计</Table.Th>
                <Table.Th ta="right">记录数</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtered.map((r) => (
                <Table.Tr key={r.id}>
                  <Table.Td>
                    <Link href={`/majors/${r.id}`} style={{ color: 'var(--c-accent)', fontWeight: 600 }}>{r.name}</Link>
                  </Table.Td>
                  <Table.Td><Text size="xs" ff="monospace">{r.code ?? '—'}</Text></Table.Td>
                  <Table.Td><Badge size="xs" variant="light" color="gray">{r.majorCategory ?? '未标注'}</Badge></Table.Td>
                  <Table.Td><Text size="xs" c="dimmed">{r.firstYear ?? '—'}—{r.lastYear ?? '—'}（{r.yearCount} 年）</Text></Table.Td>
                  <Table.Td ta="right" className="tnum">{r.schoolCount}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.planTotal)}</Table.Td>
                  <Table.Td ta="right" className="tnum">{r.rows}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
      <Text size="xs" c="dimmed">
        专业按名称去重，方向班（如「市场营销（创业管理）」）分别计数；学科门类按专业代码前两位推导，仅作分组维度。
      </Text>
    </Stack>
  );
}
