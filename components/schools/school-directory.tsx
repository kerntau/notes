'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert, Badge, Group, Paper, SegmentedControl, Select, Stack, Table, Text, TextInput,
} from '@mantine/core';
import { AlertCircle, Search } from 'lucide-react';
import { loadSchoolEntities, type SchoolEntity } from '@/lib/bi/load';
import { formatNumber } from '@/lib/charts/options';

export function SchoolDirectory() {
  const [rows, setRows] = useState<SchoolEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [location, setLocation] = useState<string | null>(null);
  const [sort, setSort] = useState('plan');

  useEffect(() => {
    let alive = true;
    loadSchoolEntities()
      .then((data) => { if (alive) setRows(data); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const locations = useMemo(
    () => [...new Set(rows.map((r) => r.location).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'zh-CN')),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (type !== 'all' && r.type !== type) return false;
      if (location && r.location !== location) return false;
      if (needle) {
        const hay = [r.name, ...(r.aliases ?? []), r.location, r.type].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
      if (sort === 'majors') return b.majorCount - a.majorCount;
      if (sort === 'years') return b.years.length - a.years.length;
      return b.planTotal - a.planTotal;
    });
  }, [rows, q, type, location, sort]);

  return (
    <Stack gap="sm">
      {error && <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="院校数据加载失败">{error}</Alert>}
      <Group gap="xs" wrap="wrap">
        <TextInput
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          placeholder="搜索院校、旧校名、所在地…"
          leftSection={<Search size={14} />}
          size="xs"
          style={{ flex: 1, minWidth: 240 }}
        />
        <SegmentedControl
          size="xs"
          value={type}
          onChange={setType}
          data={[{ label: '全部', value: 'all' }, { label: '公办', value: '公办' }, { label: '民办', value: '民办' }]}
        />
        <Select
          size="xs"
          placeholder="所在地"
          data={locations.map((l) => ({ value: String(l), label: String(l) }))}
          value={location}
          onChange={setLocation}
          clearable
          w={120}
        />
        <Select
          size="xs"
          value={sort}
          onChange={(v) => setSort(v ?? 'plan')}
          data={[
            { value: 'plan', label: '按历年计划' },
            { value: 'majors', label: '按专业数' },
            { value: 'years', label: '按在招年数' },
            { value: 'name', label: '按名称' },
          ]}
          w={130}
          allowDeselect={false}
        />
        <Text size="xs" c="dimmed" className="tnum">
          {loading ? '载入中…' : `${filtered.length} / ${rows.length} 所`}
        </Text>
      </Group>

      <Paper withBorder radius="md" bg="var(--c-card)">
        <Table.ScrollContainer minWidth={900}>
          <Table highlightOnHover stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>院校</Table.Th>
                <Table.Th>性质</Table.Th>
                <Table.Th>所在地</Table.Th>
                <Table.Th>主管部门</Table.Th>
                <Table.Th>在招年份</Table.Th>
                <Table.Th ta="right">专业数</Table.Th>
                <Table.Th ta="right">历年计划合计</Table.Th>
                <Table.Th>2026</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtered.map((r) => (
                <Table.Tr key={r.id}>
                  <Table.Td>
                    <Link href={`/schools/${r.id}`} style={{ color: 'var(--c-accent)', fontWeight: 600 }}>
                      {r.name}
                    </Link>
                    {r.aliases.length > 0 && (
                      <Text size="xs" c="dimmed" lineClamp={1}>原：{r.aliases.join('、')}</Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Badge size="xs" variant="light" color={r.type === '公办' ? 'teal' : 'grape'}>
                      {r.type ?? '未标注'}
                    </Badge>
                  </Table.Td>
                  <Table.Td><Text size="xs">{r.location ?? '未公布'}</Text></Table.Td>
                  <Table.Td><Text size="xs" lineClamp={1}>{r.authority ?? '未公布'}</Text></Table.Td>
                  <Table.Td className="tnum"><Text size="xs">{r.years.length} 年</Text></Table.Td>
                  <Table.Td ta="right" className="tnum">{r.majorCount}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(r.planTotal)}</Table.Td>
                  <Table.Td><Text size="xs" c="dimmed">{r.status}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <Text size="xs" c="dimmed">
        院校实体按 transitions 中明确的「（原…）」归并旧校名；历年计划合计来自院校表，口径逐年不同，详情页另列年度总表对照。
      </Text>
    </Stack>
  );
}
