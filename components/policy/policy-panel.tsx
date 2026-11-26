'use client';

import { useMemo, useState } from 'react';
import {
  Badge, Group, Paper, Select, Stack, Table, Text, Timeline, Title,
} from '@mantine/core';
import { ExternalLink } from 'lucide-react';

export type PolicyRow = {
  year: number;
  docTitle: string;
  docNumber: string;
  docDate: string;
  docUrl: string;
  regTime: string;
  examTime: string;
  examSubjects: string;
  volunteerRule: string;
  note: string;
};

const str = (v: unknown) => (v === null || v === undefined || v === '' ? '未公布' : String(v));

export function PolicyPanel({ rows }: { rows: PolicyRow[] }) {
  const [year, setYear] = useState<string | null>(null);
  const list = useMemo(
    () => (year ? rows.filter((r) => String(r.year) === year) : rows),
    [rows, year],
  );

  return (
    <Stack gap="sm">
      <Group justify="space-between" wrap="wrap">
        <Group gap={6}>
          <Badge size="sm" variant="light" color="ocean">{rows.length} 份年度通知</Badge>
          <Text size="xs" c="dimmed">2016—2026；政策原文链接可点击</Text>
        </Group>
        <Select
          size="xs"
          placeholder="筛选年份"
          data={rows.map((r) => ({ value: String(r.year), label: `${r.year} 年` }))}
          value={year}
          onChange={setYear}
          clearable
          w={120}
        />
      </Group>

      <div className="grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Paper withBorder radius="md" p="sm" bg="var(--c-card)" style={{ alignSelf: 'start' }}>
          <Title order={2} size="h4" mb="sm">政策时间轴</Title>
          <Timeline active={list.length} bulletSize={16} lineWidth={1}>
            {list.slice().reverse().map((r) => (
              <Timeline.Item key={r.year} title={`${r.year} 年`}>
                <Text size="xs" fw={500}>{str(r.docTitle)}</Text>
                <Text size="xs" c="dimmed">{str(r.docNumber)} · {str(r.docDate)}</Text>
                <Text size="xs" c="dimmed" mt={2} lineClamp={2}>
                  报名：{str(r.regTime)}
                </Text>
                <Text size="xs" c="dimmed" lineClamp={2}>
                  考试：{str(r.examTime)}
                </Text>
                {r.docUrl && r.docUrl !== '未公布' && (
                  <a href={r.docUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--c-accent)', fontSize: 11 }}>
                    原文 <ExternalLink size={10} style={{ display: 'inline' }} />
                  </a>
                )}
              </Timeline.Item>
            ))}
          </Timeline>
        </Paper>

        <Paper withBorder radius="md" p="sm" bg="var(--c-card)">
          <Title order={2} size="h4" mb="sm">年度要点对照</Title>
          <Table.ScrollContainer minWidth={1100}>
            <Table highlightOnHover stickyHeader>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th w={70}>年份</Table.Th>
                  <Table.Th w={200}>文件</Table.Th>
                  <Table.Th>报名时间</Table.Th>
                  <Table.Th>考试时间</Table.Th>
                  <Table.Th>考试科目</Table.Th>
                  <Table.Th>志愿规则</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {list.map((r) => (
                  <Table.Tr key={r.year}>
                    <Table.Td><Text size="xs" fw={600}>{r.year}</Text></Table.Td>
                    <Table.Td>
                      <Text size="xs" lineClamp={2}>{str(r.docTitle)}</Text>
                      <Text size="xs" c="dimmed">{str(r.docNumber)}</Text>
                    </Table.Td>
                    <Table.Td><Text size="xs" lineClamp={3}>{str(r.regTime)}</Text></Table.Td>
                    <Table.Td><Text size="xs" lineClamp={2}>{str(r.examTime)}</Text></Table.Td>
                    <Table.Td><Text size="xs" lineClamp={4}>{str(r.examSubjects)}</Text></Table.Td>
                    <Table.Td><Text size="xs" lineClamp={3}>{str(r.volunteerRule)}</Text></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Text size="xs" c="dimmed" mt={6}>
            要点为年度通知原文摘录；2022—2026 年计划与报名总数多为第三方统计。完整分主题表见下方。
          </Text>
        </Paper>
      </div>
    </Stack>
  );
}
