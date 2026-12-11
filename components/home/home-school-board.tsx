'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ChevronRight } from 'lucide-react';
import type { SchoolCategory } from '@/lib/zsb/data';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';

export type HomeSchoolItem = {
  id: string;
  name: string;
  badge: string | null;
  type: string | null;
  schoolCategory?: SchoolCategory;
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
      title: '院校名称 · 城市与学费',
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
                {(() => {
                  const cat = s.schoolCategory ?? (s.type === '公办' ? '公办' : '民办');
                  return (
                    <Tag color={cat === '公办' ? 'green' : cat === '独立学院' ? 'purple' : 'default'} className="m-0 text-xs">
                      {cat}
                    </Tag>
                  );
                })()}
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
      title: <span className="whitespace-nowrap">2026计划</span>,
      dataIndex: 'latestPlan',
      key: 'latestPlan',
      align: 'right',
      width: 88,
      sorter: (a, b) => (a.latestPlan ?? -1) - (b.latestPlan ?? -1),
      render: (val: number | null) => <span className="tnum font-bold text-[var(--c-fg)]">{fmt(val)}</span>,
    },
    {
      title: <span className="whitespace-nowrap">2026报名</span>,
      dataIndex: 'latestApplicants',
      key: 'latestApplicants',
      align: 'right',
      width: 104,
      responsive: ['sm'],
      sorter: (a, b) => (a.latestApplicants ?? -1) - (b.latestApplicants ?? -1),
      render: (val: number | null) => <span className="tnum text-[var(--c-fg-sub)]">{fmt(val)}</span>,
    },
    {
      title: <span className="whitespace-nowrap">计划/报名</span>,
      dataIndex: 'latestPlanRate',
      key: 'latestPlanRate',
      align: 'right',
      width: 96,
      sorter: (a, b) => (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999),
      render: (val: number | null) => (
        <span className={cn('tnum font-bold', getRateTextClass(val))}>
          {val != null ? `${val}%` : '—'}
        </span>
      ),
    },
  ];

  const tabs: { key: BoardTab; label: string; mobileLabel: string }[] = [
    { key: 'public', label: `公办本科 (${publicCount})`, mobileLabel: `公办 ${publicCount}` },
    { key: 'private', label: `热门民办 (${privateCount})`, mobileLabel: `民办 ${privateCount}` },
    { key: 'competitive', label: '竞争最热', mobileLabel: '竞争热' },
    { key: 'largest', label: '招生规模榜', mobileLabel: '规模榜' },
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      {/* 自定义响应式 Tab 栏：移动端 4 等分完整可见无省略号，桌面端经典线性 Tab */}
      <div className="flex items-center justify-between border-b border-[var(--c-border)] sm:px-5">
        <div
          role="tablist"
          aria-label="在招高校分类"
          className="grid w-full grid-cols-4 sm:flex sm:w-auto sm:items-center sm:gap-6"
        >
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={cn(
                  'tnum relative flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap px-1.5 text-xs transition-colors sm:min-h-[46px] sm:px-0 sm:text-sm',
                  active
                    ? 'font-semibold text-[var(--c-accent)] after:absolute after:right-2 after:bottom-0 after:left-2 after:h-[2px] after:rounded-full after:bg-[var(--c-accent)] sm:after:right-0 sm:after:left-0'
                    : 'text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]',
                )}
              >
                <span className="sm:hidden">{item.mobileLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/schools"
          className="group hidden shrink-0 items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)] sm:inline-flex"
        >
          全部 {totalLabelCount} 所院校 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>

      {/* 桌面端完整 4 列可排序表格 */}
      <div key={`desktop-${tab}`} className="soft-reveal hidden sm:block">
        <Table<HomeSchoolItem>
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={list}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </div>

      {/* 移动端紧凑 3 列列表：零横向溢出、右侧百分比完整可读 */}
      <div key={`mobile-${tab}`} className="soft-reveal sm:hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_60px_60px] items-center gap-2 border-b border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2 text-xs font-medium text-[var(--c-muted-fg)]">
          <span>院校</span>
          <span className="text-right">2026计划</span>
          <span className="text-right">计划/报</span>
        </div>
        <ul className="divide-y divide-[var(--c-border)]">
          {list.map((s) => (
            <li key={s.id}>
              <Link
                href={`/schools/${s.id}`}
                className="grid grid-cols-[minmax(0,1fr)_60px_60px] items-center gap-2 px-3 py-2.5 transition-colors active:bg-[var(--c-accent-soft)]/40"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-bold text-[var(--c-fg)]">{s.name}</span>
                      {s.type && (
                        <Tag color={s.type === '公办' ? 'green' : 'default'} className="m-0 shrink-0 px-1.5 text-xs leading-5">
                          {s.type}
                        </Tag>
                      )}
                    </div>
                    <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                      {s.location ?? '湖北'} · {s.latestMajorCount} 专业
                    </p>
                  </div>
                </div>
                <span className="tnum whitespace-nowrap text-right text-sm font-bold text-[var(--c-fg)]">
                  {fmt(s.latestPlan)}
                </span>
                <span className={cn('tnum whitespace-nowrap text-right text-sm font-bold', getRateTextClass(s.latestPlanRate))}>
                  {s.latestPlanRate != null ? `${s.latestPlanRate}%` : '—'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-[var(--c-border)] px-3 py-2.5 sm:px-4">
        <RateLegend />
      </div>
      <div className="flex border-t border-[var(--c-border)] sm:hidden">
        <Link
          href="/schools"
          className="group flex min-h-[42px] w-full items-center justify-center gap-1 text-xs font-medium text-[var(--c-accent)] transition-colors hover:bg-[var(--c-bg)]"
        >
          查看全部 {totalLabelCount} 所招生院校 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}
