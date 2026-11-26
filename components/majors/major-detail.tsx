'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Alert, Badge, Button, Group, Paper, SimpleGrid, Skeleton, Stack, Table, Text, Title,
} from '@mantine/core';
import { AlertCircle, GitCompareArrows, Search } from 'lucide-react';
import { useAnalysis } from '@/lib/bi/client';
import type { MajorEntity } from '@/lib/bi/load';
import type { AnalysisQuery } from '@/lib/bi/types';
import { encodeSearch } from '@/lib/bi/url-state';
import { formatNumber } from '@/lib/charts/options';
import { ChartView } from '@/components/bi/ChartView';

type Raw = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined || v === '' ? '未公布' : String(v));
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const urlsOf = (v: unknown) => String(v ?? '').match(/https?:\/\/[^\s；;，,、）)]+/g) ?? [];

export function MajorDetail({ entity }: { entity: MajorEntity }) {
  const latestYear = entity.lastYear ?? 2026;
  const trendQuery = useMemo<AnalysisQuery>(() => ({
    dataset: 'plans',
    metrics: [{ id: 'plans.planTotal' }],
    dimensions: ['year'],
    filters: [{ field: 'majorId', op: 'in', values: [entity.id] }],
    yearRange: [entity.firstYear ?? 2016, latestYear],
    sort: [{ by: 'year', dir: 'asc' }],
    limit: null,
    distributionFor: null,
    includeRaw: true,
  }), [entity, latestYear]);

  const schoolQuery = useMemo<AnalysisQuery>(() => ({
    dataset: 'plans',
    metrics: [{ id: 'plans.planTotal' }],
    dimensions: ['school'],
    filters: [
      { field: 'majorId', op: 'in', values: [entity.id] },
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
    filters: [{ field: 'majorId', op: 'in', values: [entity.id] }],
    yearRange: [2022, 2026],
    sort: [{ by: 'year', dir: 'asc' }],
    limit: null,
    distributionFor: null,
    includeRaw: true,
  }), [entity.id]);

  const trend = useAnalysis(trendQuery);
  const schools = useAnalysis(schoolQuery);
  const examsState = useAnalysis(examQuery);
  const planRows = (trend.result?.rawRows ?? []) as Raw[];
  const examRows = (examsState.result?.rawRows ?? []) as Raw[];
  const rawLoading = trend.loading || examsState.loading;
  const rawError = trend.error ?? examsState.error ?? null;

  const latestPlans = useMemo(
    () => planRows.filter((r) => r.year === latestYear).sort((a, b) => (num(b.planTotalNum) ?? 0) - (num(a.planTotalNum) ?? 0)),
    [planRows, latestYear],
  );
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
    () => examRows.filter((r) => r.year === examLatest).sort((a, b) => String(a.school).localeCompare(String(b.school), 'zh-CN')),
    [examRows, examLatest],
  );

  const sources = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of [...planRows, ...examRows]) {
      for (const u of urlsOf(r.sourceUrl)) map.set(u, (map.get(u) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [planRows, examRows]);

  return (
    <Stack gap="md">
      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" align="flex-start" gap="sm" wrap="wrap">
          <div>
            <Group gap={8} wrap="wrap">
              <Badge color="gray" variant="light" ff="monospace">{entity.code ?? '代码未公布'}</Badge>
              <Badge color="ocean" variant="light">{entity.majorCategory ?? '门类未标注'}</Badge>
              <Badge color="gray" variant="light">在招 {entity.yearCount} 年</Badge>
            </Group>
            <Text size="xs" c="dimmed" mt={6}>
              在招年份：{entity.years.join('、')} · 开设院校 {entity.schoolCount} 所
            </Text>
            {entity.codes.length > 1 && (
              <Text size="xs" c="dimmed">关联代码：{entity.codes.join('、')}</Text>
            )}
          </div>
          <Group gap={6}>
            <Button size="xs" variant="default" component={Link} href={`/explore${encodeSearch(trendQuery, 'line')}`} leftSection={<Search size={14} />}>
              在探索中打开
            </Button>
            <Button size="xs" variant="default" component={Link} href={`/compare?majors=${entity.id}&tab=majors`} leftSection={<GitCompareArrows size={14} />}>
              加入对比
            </Button>
          </Group>
        </Group>
      </Paper>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
        {[
          { value: formatNumber(latestPlanSum), label: `${latestYear} 年计划合计` },
          { value: formatNumber(entity.planTotal), label: '历年计划合计' },
          { value: String(entity.schoolCount), label: '开设院校数' },
          { value: String(entity.yearCount), label: '在招年数' },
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
          <Text size="xs" c="dimmed" mb={6}>分专业计划合计；缺失年份断线。</Text>
          {trend.error ? <Alert color="red" icon={<AlertCircle size={15} />}>{trend.error}</Alert>
            : trend.loading || !trend.result ? <Skeleton height={300} /> : <ChartView result={trend.result} type="line" height={300} />}
        </Paper>
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={3} size="h4" mb={4}>{latestYear} 年开设院校</Title>
          <Text size="xs" c="dimmed" mb={6}>按院校计划合计排序。</Text>
          {schools.error ? <Alert color="red" icon={<AlertCircle size={15} />}>{schools.error}</Alert>
            : schools.loading || !schools.result ? <Skeleton height={300} /> : <ChartView result={schools.result} type="hbar" height={300} />}
        </Paper>
      </div>

      {rawError && (
        <Alert color="red" variant="light" icon={<AlertCircle size={15} />} title="明细数据加载失败">
          <Text size="xs">{rawError}</Text>
        </Alert>
      )}

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={3} size="h4">{latestYear} 年院校与计划</Title>
          <Text size="xs" c="dimmed">{rawLoading ? '载入中…' : `${latestPlans.length} 条记录`}</Text>
        </Group>
        <Table.ScrollContainer minWidth={1050}>
          <Table highlightOnHover stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>院校</Table.Th>
                <Table.Th>性质</Table.Th>
                <Table.Th>所在地</Table.Th>
                <Table.Th>计划类别</Table.Th>
                <Table.Th ta="right">计划合计</Table.Th>
                <Table.Th ta="right">普通</Table.Th>
                <Table.Th ta="right">专项</Table.Th>
                <Table.Th ta="right">退役</Table.Th>
                <Table.Th ta="right">学费</Table.Th>
                <Table.Th>报考范围</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {latestPlans.map((r, i) => (
                <Table.Tr key={String(r.planRowId ?? i)}>
                  <Table.Td>
                    <Link href={`/schools/${r.schoolId}`} style={{ color: 'var(--c-accent)', fontSize: 12 }}>
                      {str(r.school)}
                    </Link>
                  </Table.Td>
                  <Table.Td><Badge size="xs" variant="light" color={r.type === '公办' ? 'teal' : 'grape'}>{str(r.type)}</Badge></Table.Td>
                  <Table.Td><Text size="xs">{str(r.location)}</Text></Table.Td>
                  <Table.Td><Badge size="xs" variant="light" color="gray">{str(r.planCategory)}</Badge></Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planTotalNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planRegularNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planSpecialNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.planVeteranNum))}</Table.Td>
                  <Table.Td ta="right" className="tnum">{formatNumber(num(r.tuitionNum))}</Table.Td>
                  <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={280}>{str(r.scope)}</Text></Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Group justify="space-between" mb={6}>
          <Title order={3} size="h4">考试科目{examLatest ? `（${examLatest}）` : ''}</Title>
          <Text size="xs" c="dimmed">{latestExams.length ? `${latestExams.length} 所院校` : '未采集到公开科目'}</Text>
        </Group>
        {latestExams.length ? (
          <Table.ScrollContainer minWidth={1000}>
            <Table highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>院校</Table.Th>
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
                    <Table.Td>
                      <Link href={`/schools/${r.schoolId}`} style={{ color: 'var(--c-accent)', fontSize: 12 }}>{str(r.school)}</Link>
                    </Table.Td>
                    <Table.Td><Text size="xs">{str(r.publicCourse)}</Text></Table.Td>
                    <Table.Td><Text size="xs">{str(r.course1)}</Text></Table.Td>
                    <Table.Td><Text size="xs">{str(r.course2)}</Text></Table.Td>
                    <Table.Td ta="right" className="tnum">{formatNumber(num(r.totalScoreNum))}</Table.Td>
                    <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={260}>{str(r.books)}</Text></Table.Td>
                    <Table.Td><Text size="xs" c="dimmed" lineClamp={2} maw={180}>{str(r.line)}</Text></Table.Td>
                    <Table.Td>
                      {urlsOf(r.sourceUrl).slice(0, 1).map((u) => (
                        <a key={u} href={u} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11 }}>原文</a>
                      ))}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        ) : (
          <Text size="sm" c="dimmed" py="md">该专业暂无考试科目记录；不代表未招生，可能未采集到公开科目。</Text>
        )}
      </Paper>

      <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
        <Title order={3} size="h4" mb={4}>来源</Title>
        {sources.length ? (
          <Stack gap={4}>
            {sources.map(([url, count]) => (
              <Group key={url} gap={6} wrap="nowrap">
                <a href={url} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                  {url}
                </a>
                <Badge size="xs" variant="light" color="gray">{count} 条</Badge>
              </Group>
            ))}
          </Stack>
        ) : (
          <Text size="xs" c="dimmed">暂无有效来源链接；请到 <Link href="/sources" style={{ color: 'var(--c-accent)' }}>来源清单</Link> 查看年份级来源。</Text>
        )}
      </Paper>
    </Stack>
  );
}
