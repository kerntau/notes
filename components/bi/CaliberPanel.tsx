'use client';

import Link from 'next/link';
import { Badge, Divider, Group, Paper, Stack, Text } from '@mantine/core';
import { Info } from 'lucide-react';
import type { AnalysisResult } from '@/lib/bi/types';

const friendlySource = (s: string) => s.replace('content/data/', '').replace('public/data/v1/', '').replace(/（.*?）/g, '').replace(/<year>/g, '逐年');

export function CaliberPanel({ result }: { result: AnalysisResult }) {
  const metrics = result.columns.filter((c) => c.type === 'metric');
  return (
    <Paper withBorder p="sm" radius="md" bg="var(--c-card)">
      <Stack gap={8}>
        <Group gap={8} wrap="wrap">
          <Badge size="sm" variant="light" color="ocean" leftSection={<Info size={11} />}>
            {result.meta.datasetLabel}
          </Badge>
          <Text size="xs" c="dimmed">粒度：{result.meta.grain}</Text>
          <Text size="xs" c="dimmed" className="tnum">
            命中 {result.sourceRows.toLocaleString('zh-CN')} 行 · {result.groupCount.toLocaleString('zh-CN')} 组
          </Text>
          {result.meta.missingRows > 0 && (
            <Text size="xs" c="dimmed" className="tnum">
              全部指标均缺失 {result.meta.missingRows.toLocaleString('zh-CN')} 行
            </Text>
          )}
        </Group>

        <Group gap={6} wrap="wrap">
          {metrics.map((m) => {
            const cov = result.meta.metricCoverage[m.id];
            if (!cov) return null;
            const color = cov.ratio >= 0.99 ? 'teal' : cov.ratio >= 0.5 ? 'yellow' : 'orange';
            return (
              <Badge key={m.id} size="xs" variant="light" color={color} className="tnum">
                {m.label} {cov.have.toLocaleString('zh-CN')}/{cov.total.toLocaleString('zh-CN')}
                （{(cov.ratio * 100).toFixed(1)}%）
              </Badge>
            );
          })}
        </Group>

        {result.meta.caliber.length > 0 && (
          <Stack gap={2}>
            {result.meta.caliber.map((c) => (
              <Text key={c.metricId} size="xs" c="dimmed">
                <Text span fw={600} c="var(--c-fg)">{c.label}：</Text>
                {c.value}
              </Text>
            ))}
          </Stack>
        )}

        {result.meta.notes.length > 0 && (
          <Stack gap={2}>
            {result.meta.notes.map((n, i) => (
              <Text key={i} size="xs" c="dimmed">· {n}</Text>
            ))}
          </Stack>
        )}

        <Divider />
        <Group justify="space-between" gap="sm" wrap="wrap">
          <Group gap={6} wrap="wrap">
            <Text size="xs" c="dimmed">来源：</Text>
            {result.meta.sources.map((s) => (
              <Text key={s} size="xs" c="dimmed" ff="monospace" title={s}>{friendlySource(s)}</Text>
            ))}
          </Group>
          <Group gap={8}>
            <Text size="xs" c="dimmed" className="tnum">计算 {result.meta.elapsedMs} ms</Text>
            <Text size="xs">
              <Link href="/quality" style={{ color: 'var(--c-accent)' }}>数据说明 →</Link>
              <span style={{ margin: '0 6px', color: 'var(--c-border)' }}>|</span>
              <Link href="/sources" style={{ color: 'var(--c-accent)' }}>来源清单 →</Link>
            </Text>
          </Group>
        </Group>
      </Stack>
    </Paper>
  );
}
