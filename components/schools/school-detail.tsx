'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Alert, Badge, Button, Group, Paper, SimpleGrid, Skeleton, Stack, Table, Text, Title,
} from '@mantine/core';
import { AlertCircle, ExternalLink, GitCompareArrows, Search } from 'lucide-react';
import { useAnalysis } from '@/lib/bi/client';
import type { SchoolEntity } from '@/lib/bi/load';
import type { AnalysisQuery } from '@/lib/bi/types';
import { encodeSearch } from '@/lib/bi/url-state';
import { formatNumber } from '@/lib/charts/options';
import { ChartView } from '@/components/bi/ChartView';

type Raw = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined || v === '' ? '未公布' : String(v));
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const urlsOf = (v: unknown) => String(v ?? '').match(/https?:\/\/[^\s；;，,、）)]+/g) ?? [];

export function SchoolDetail({ entity }: { entity: SchoolEntity }) {
  const latestYear = entity.lastYear ?? 2026;

  const trendQuery = useMemo<AnalysisQuery>(() => ({
    dataset: 'plans',
    metrics: [{ id: 'plans.planTotal' }],
    dimensions: ['year'],
    filters: [{ field: 'schoolId', op: 'in', values: [entity.id] }],
    yearRange: [entity.firstYear ?? 2016, latestYear],
    sort: [{ by: 'year', dir: 'asc' }],
    limit: null,
    distributionFor: null,
    includeRaw: true,
  }), [entity, latestYear]);

  const majorQuery = useMemo<AnalysisQuery>(() => ({
    dataset: 'plans',
    metrics: [{ id: 'plans.planTotal' }],
    dimensions: ['major'],
    filters: [
      { field: 'schoolId', op: 'in', values: [entity.id] },
      { field: 'year', op: 'in', values: [latestYear] },
    ],
    yearRange: [latestYear, latestYear],
    sort: [{ by: 'plans.planTotal', dir: 'desc' }],
    limit: 20,
    distributionFor: null,
  }), [entity, latestYear]);

  const examQuery = useMemo<AnalysisQuery>(() => ({
    dataset: 'exams',
    metrics: [{ id: 'exams.examCount' }],
    dimensions: ['year'],
    filters: [{ field: 'schoolId', op: 'in', values: [entity.id] }],
    yearRange: [2022, 2026],
    sort: [{ by: 'year', dir: 'asc' }],
    limit: null,
    distributionFor: null,
    includeRaw: true,
  }), [entity.id]);

  const trend = useAnalysis(trendQuery);
  const majors = useAnalysis(majorQuery);
  const examsState = useAnalysis(examQuery);
  const planRows = (trend.result?.rawRows ?? []) as Raw[];
  const examRows = (examsState.result?.rawRows ?? []) as Raw[];
  const rawLoading = trend.loading || examsState.loading;
  const rawError = trend.error ?? examsState.error ?? null;

  const latestPlans = useMemo(() => planRows.filter((r) => r.year === latestYear), [planRows, latestYear]);
  const latestPlanValues = latestPlans.map((r) => num(r.planTotalNum)).filter((v): v is number => v !== null);
  const latestPlanSum = latestPlanValues.length ? latestPlanValues.reduce((s, v) => s + v, 0) : null;
  const prevValues = planRows.filter((r) => r.year === latestYear - 1).map((r) => num(r.planTotalNum)).filter((v): v is number => v !== null);
  const prevPlanSum = prevValues.length ? prevValues.reduce((s, v) => s + v, 0) : null;
  const yoyDelta = latestPlanSum !== null && prevPlanSum !== null ? latestPlanSum - prevPlanSum : null;
  const yoyGrowth = yoyDelta !== null && prevPlanSum ? (yoyDelta / prevPlanSum) * 100 : null;
  const examLatest = useMemo(() => {
    if (!examRows.length) return null;
    return Math.max(...examRows.map((r) => Number(r.year)));
  }, [examRows]);
  const latestExams = useMemo(
    () => examRows.filter((r) => r.year === examLatest).sort((a, b) => String(a.major).localeCompare(String(b.major), 'zh-CN')),
    [examRows, examLatest],
  );

  const sources = useMemo(() => {
    const map = new Map<string, { count: number; types: Set<string> }>();
    for (const r of [...planRows, ...examRows]) {
      for (const u of urlsOf(r.sourceUrl)) {
        const e = map.get(u) ?? { count: 0, types: new Set<string>() };
        e.count++;
        if (r.sourceType) e.types.add(String(r.sourceType));
        map.set(u, e);
      }
    }
    return [...map.entries()].map(([url, v]) => ({ url, ...v })).sort((a, b) => b.count - a.count).slice(0, 12);
  }, [planRows, examRows]);

  const exploreHref = `/explore${encodeSearch(trendQuery, 'line')}`;

  return (
    <Stack gap="md">
      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
          <div>
            <Group gap={8} wrap="wrap">
              <Badge color={entity.type === '公办' ? 'teal' : 'grape'} variant="light">{entity.type ?? '性质未标注'}</Badge>
              <Badge color="gray" variant="light">{entity.location ?? '所在地未公布'}</Badge>
              <Badge color="gray" variant="light">{entity.status}</Badge>
            </Group>
            <Text size="xs" c="dimmed" mt={6}>
              主管部门：{entity.authority ?? '未公布'} · 在招 {entity.years.length} 年（{entity.firstYear ?? '—'}—{entity.lastYear ?? '—'}）
            </Text>
            {entity.aliases.length > 0 && (
              <Text size="xs" c="dimmed">历史校名：{entity.aliases.join('、')}</Text>
            )}
          </div>
          <Group gap={6}>
            <Button size="xs" variant="default" component={Link} href={exploreHref} leftSection={<Search size={14} />}>
              在探索中打开
            </Button>
            <Button size="xs" variant="default" component={Link} href={`/compare?schools=${entity.id}&tab=schools`} leftSection={<GitCompareArrows size={14} />}>
              加入对比
            </Button>
          </Group>
        </Group>
      </Paper>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
        {[
          { value: formatNumber(latestPlanSum), label: `${latestYear} 分专业计划合计` },
          { value: formatNumber(entity.planTotal), label: '历年院校表计划合计' },
          { value: String(entity.majorCount), label: '历年开设专业数' },
          { value: String(entity.years.length), label: '在招年数' },
        ].map((k) => (
          <Paper key={k.label} withBorder radius="md" p="xs" bg="var(--c-card)">
            <Text size="lg" fw={700} className="tnum">{k.value}</Text>
            <Text size="xs" c="dimmed">{k.label}</Text>
          </Paper>
        ))}
      </SimpleGrid>

      <Text size="xs" c="dimmed">
        最新年度计划较上年：
        {yoyDelta === null
          ? '未公布或缺少上年数据，不计算变化'
          : `${yoyDelta >= 0 ? '+' : ''}${formatNumber(yoyDelta)} 人（${yoyGrowth === null ? '上年为 0' : `${yoyGrowth >= 0 ? '+' : ''}${yoyGrowth.toFixed(1)}%`}）`}
      </Text>

      <div className="grid gap-3 lg:grid-cols-2">
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={3} size="h4" mb={4}>历年计划趋势</Title>
          <Text size="xs" c="dimmed" mb={6}>分专业计划合计；2021 年按计划类别拆行，求和不受影响。</Text>
          {trend.error ? <Alert color="red" icon={<AlertCircle size={15} />}>{trend.error}</Alert>
            : trend.loading || !trend.result ? <Skeleton height={300} /> : <ChartView result={trend.result} type="line" height={300} />}
        </Paper>
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={3} size="h4" mb={4}>{latestYear} 年专业计划</Title>
          <Text size="xs" c="dimmed" mb={6}>按专业汇总计划；缺失值不参与合计。</Text>
          {majors.error ? <Alert color="red" icon={<AlertCircle size={15} />}>{majors.error}</Alert>
            : majors.loading || !majors.result ? <Skeleton height={300} /> : <ChartView result={majors.result} type="bar" height={300} />}
        </Paper>
      </div>

      {rawError && (
        <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="明细数据加载失败">
          <Text size="xs">{rawError}</Text>
        </Alert>
      )}

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={3} size="h4">{latestYear} 年招生专业明细</Title>
          <Text size="xs" c="dimmed">{rawLoading ? '载入中…' : `${latestPlans.length} 条记录`}</Text>
        </Group>
        <Table.ScrollContainer minWidth={1100}>
          <Table highlightOnHover stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>专业</Table.Th>
                <Table.Th>代码</Table.Th>
                <Table.Th>计划类别</Table.Th>
                <Table.Th ta="right">计划合计</Table.Th>
                <Table.Th ta="right">普通</Table.Th>
                <Table.Th ta="right">专项</Table.Th>
                <Table.Th ta="right">退役</Table.Th>
                <Table.Th ta="right">学费</Table.Th>
                <Table.Th>报考范围</Table.Th>
                <Table.Th>来源</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {latestPlans.map((r, i) => (
                <Table.Tr key={String(r.planRowId ?? i)}>
                  <Table.Td><Text size="xs" fw={500}>{str(r.major)}</Text></Table.Td>
                  <Table.Td><Text size="xs" ff="monospace">{str(r.code)}</Text></Table.Td>
                  <Table.Td><Badge size="xs" variant="light" color="gray">{str(r.planCategory)}</Badge></Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planTotalNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planRegularNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planSpecialNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planVeteranNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.tuitionNum))}</Table.Td>
                  <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={260}>{str(r.scope)}</Text></Table.Td>
                  <Table.Td>
                    <Text size="xs">{str(r.sourceType)}</Text>
                    {urlsOf(r.sourceUrl).slice(0, 1).map((u) => (
                      <Text key={u} size="xs"><a href={u} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)' }}>原文</a></Text>
                    ))}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="xs" c="dimmed" mt={6}>计划数不等于录取人数；2021 年同一专业可能按普通/专项/退役拆成多行。</Text>
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={3} size="h4">考试科目{examLatest ? `（${examLatest}）` : ''}</Title>
          <Text size="xs" c="dimmed">{latestExams.length ? `${latestExams.length} 条` : '未采集到公开科目'}</Text>
        </Group>
        {latestExams.length ? (
          <Table.ScrollContainer minWidth={1000}>
            <Table highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>专业</Table.Th>
                  <Table.Th>公共课</Table.Th>
                  <Table.Th>专业课 1</Table.Th>
                  <Table.Th>专业课 2</Table.Th>
                  <Table.Th ta="right">总分</Table.Th>
                  <Table.Th>参考教材</Table.Th>
                  <Table.Th>单科线</Table.Th>
                  <Table.Th>来源</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {latestExams.map((r, i) => (
                  <Table.Tr key={String(r.examRowId ?? i)}>
                    <Table.Td><Text size="xs">{str(r.major)}</Text></Table.Td>
                    <Table.Td><Text size="xs">{str(r.publicCourse)}</Text></Table.Td>
                    <Table.Td><Text size="xs">{str(r.course1)}</Text></Table.Td>
                    <Table.Td><Text size="xs">{str(r.course2)}</Text></Table.Td>
                    <Table.Td ta="right" className="tnum">{formatNumber(num(r.totalScoreNum))}</Table.Td>
                    <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={260}>{str(r.books)}</Text></Table.Td>
                    <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={200}>{str(r.line)}</Text></Table.Td>
                    <Table.Td>
                      {urlsOf(r.sourceUrl).slice(0, 1).map((u) => (
                        <a key={u} href={u} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11 }}>原文</a>
                      ))}
                      {!urlsOf(r.sourceUrl).length && <Text size="xs" c="dimmed">未标注</Text>}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        ) : (
          <Text size="sm" c="dimmed" py="md">该院校暂无考试科目记录；不代表未招生，可能未采集到公开科目。</Text>
        )}
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Title order={3} size="h4" mb={4}>来源</Title>
        {sources.length ? (
          <Stack gap={4}>
            {sources.map((s) => (
              <Group key={s.url} gap={6} wrap="nowrap">
                <a href={s.url} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                  {s.url}
                </a>
                <Badge size="xs" variant="light" color="gray">{s.count} 条</Badge>
              </Group>
            ))}
          </Stack>
        ) : (
          <Text size="xs" c="dimmed">院校表来源仅有年份级引用编号，无法逐校回链；分专业/考试记录暂无有效链接。</Text>
        )}
      </Paper>
    </Stack>
  );
}
