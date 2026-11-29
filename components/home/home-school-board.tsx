'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { ActionLink } from '@/components/ui/action-link';
import { DataTable } from '@/components/ui/data-table';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';
import { SchoolTypeTag } from '@/components/zsb/plan-badges';

export type HomeSchoolItem = {
  id: string;
  name: string;
  badge: string | null;
  type: string | null;
  location: string | null;
  isActive2026: boolean;
  latestMajorCount: number;
  latestPlan: number | null;
  latestApplicants: number | null;
  latestPlanRate: number | null;
  tuitionRange: [number, number] | null;
  scoreMinRange2026?: [number, number] | null;
};

type BoardTab = 'public' | 'private' | 'competitive' | 'largest';

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

export function HomeSchoolBoard({
  schools,
  totalSchools,
}: {
  schools: HomeSchoolItem[];
  totalSchools?: number;
}) {
  const [tab, setTab] = useState<BoardTab>('public');

  const active = useMemo(() => schools.filter((s) => s.isActive2026), [schools]);
  const publicCount = useMemo(() => active.filter((s) => s.type === '公办').length, [active]);
  const privateCount = active.length - publicCount;
  const totalLabelCount = totalSchools ?? schools.length;

  const list = useMemo(() => {
    if (tab === 'public') {
      return active.filter((s) => s.type === '公办').sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0));
    }
    if (tab === 'private') {
      return active.filter((s) => s.type !== '公办').sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0)).slice(0, 12);
    }
    if (tab === 'competitive') {
      return active.filter((s) => s.latestPlanRate != null).sort((a, b) => (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999)).slice(0, 12);
    }
    return [...active].sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0)).slice(0, 12);
  }, [active, tab]);

  const columns: ColumnsType<HomeSchoolItem> = [
    {
      title: '院校',
      dataIndex: 'name',
      key: 'name',
      render: (_, s) => {
        const tuition = s.tuitionRange
          ? `${s.tuitionRange[0].toLocaleString('zh-CN')}–${s.tuitionRange[1].toLocaleString('zh-CN')} 元/年`
          : s.type === '公办' ? '约 4,000–5,850 元/年' : '约 1.5–2.8 万元/年';
        return (
          <Link href={`/schools/${s.id}`} className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" className="sm:h-9 sm:w-9" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                  {s.name}
                </span>
                <SchoolTypeTag type={s.type} />
                {s.scoreMinRange2026 && (
                  <Tag color="blue" className="m-0 hidden text-xs sm:inline-block">含分数线</Tag>
                )}
              </div>
              <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                {s.location ?? '湖北'} · {s.latestMajorCount} 专业
                <span className="hidden sm:inline"> · {tuition}</span>
              </p>
            </div>
          </Link>
        );
      },
    },
    {
      title: '2026计划',
      dataIndex: 'latestPlan',
      key: 'latestPlan',
      align: 'right',
      width: 78,
      sorter: (a, b) => (a.latestPlan ?? -1) - (b.latestPlan ?? -1),
      render: (val: number | null) => <span className="tnum font-bold text-[var(--c-fg)]">{fmt(val)}</span>,
    },
    {
      title: '2026报名',
      dataIndex: 'latestApplicants',
      key: 'latestApplicants',
      align: 'right',
      width: 96,
      responsive: ['sm'],
      sorter: (a, b) => (a.latestApplicants ?? -1) - (b.latestApplicants ?? -1),
      render: (val: number | null) => <span className="tnum text-[var(--c-fg-sub)]">{fmt(val)}</span>,
    },
    {
      title: '计划/报名',
      dataIndex: 'latestPlanRate',
      key: 'latestPlanRate',
      align: 'right',
      width: 84,
      sorter: (a, b) => (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999),
      render: (val: number | null) => (
        <span className={cn('tnum font-bold', getRateTextClass(val))}>
          {val != null ? `${val}%` : '—'}
        </span>
      ),
    },
  ];

  return (
    <Card
      styles={{ body: { padding: 0 } }}
      tabList={[
        { key: 'public', tab: `公办本科 (${publicCount})` },
        { key: 'private', tab: `热门民办 (${privateCount})` },
        { key: 'competitive', tab: '竞争最热' },
        { key: 'largest', tab: '招生规模榜' },
      ]}
      activeTabKey={tab}
      onTabChange={(k) => setTab(k as BoardTab)}
      tabProps={{ size: 'small' }}
      tabBarExtraContent={
        <ActionLink href="/schools" className="hidden sm:inline-flex">
          全部 {totalLabelCount} 所院校
        </ActionLink>
      }
    >
      <div key={tab} className="soft-fade">
        <DataTable<HomeSchoolItem>
          flush
          rowKey="id"
          columns={columns}
          dataSource={list}
        />
      </div>
      <div className="border-t border-[var(--c-border)] px-3.5 py-2.5 sm:px-4">
        <RateLegend />
      </div>
      <div className="flex border-t border-[var(--c-border)] sm:hidden">
        <ActionLink
          href="/schools"
          className="flex min-h-[44px] w-full justify-center gap-1 hover:bg-[var(--c-bg)]"
        >
          查看全部 {totalLabelCount} 所招生院校
        </ActionLink>
      </div>
    </Card>
  );
}
