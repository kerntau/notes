'use client';

// 首页在招高校速览板：
// 标题外置至画布节头，卡内只留一层轻量页签 + 表格，色阶说明收进表头 Tooltip，消除五层横条切碎感。

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { ActionLink } from '@/components/ui/action-link';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { EditorialTabs } from '@/components/ui/editorial-tabs';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegendTip } from '@/components/ui/rate-legend';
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

export function HomeSchoolBoard({
  schools,
  totalSchools,
}: {
  schools: HomeSchoolItem[];
  totalSchools?: number;
}) {
  const { t, fmt, isEn, trCity, trSchool } = useI18n();
  const [tab, setTab] = useState<BoardTab>('public');

  const active = useMemo(() => schools.filter((s) => s.isActive2026), [schools]);
  const publicCount = useMemo(() => active.filter((s) => s.type === '公办').length, [active]);
  const privateCount = active.length - publicCount;
  const totalLabelCount = totalSchools ?? schools.length;

  const list = useMemo(() => {
    if (tab === 'public') {
      return active.filter((s) => s.type === '公办').sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0)).slice(0, 10);
    }
    if (tab === 'private') {
      return active.filter((s) => s.type !== '公办').sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0)).slice(0, 10);
    }
    if (tab === 'competitive') {
      return active.filter((s) => s.latestPlanRate != null).sort((a, b) => (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999)).slice(0, 10);
    }
    return [...active].sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0)).slice(0, 10);
  }, [active, tab]);

  const columns: DataTableColumn<HomeSchoolItem>[] = [
    {
      title: t('院校', 'University'),
      dataIndex: 'name',
      key: 'name',
      render: (_: unknown, s: HomeSchoolItem) => {
        const tuition = s.tuitionRange
          ? isEn
            ? `¥${fmt(s.tuitionRange[0])}–${fmt(s.tuitionRange[1])}`
            : `${fmt(s.tuitionRange[0])}–${fmt(s.tuitionRange[1])} 元`
          : s.type === '公办'
            ? t('约 4,000–5,850 元', '~¥4k–5.8k')
            : t('约 1.5–2.8 万元', '~¥15k–28k');
        return (
          <Link href={`/schools/${s.id}`} className="group flex min-w-0 items-center gap-2.5">
            <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                  {trSchool(s.name)}
                </span>
                <SchoolTypeTag type={s.type} />
              </div>
              <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                {trCity(s.location)} · {t(`${s.latestMajorCount} 专业`, `${s.latestMajorCount} majors`)}
                <span className="hidden xl:inline"> · {tuition}</span>
              </p>
            </div>
          </Link>
        );
      },
    },
    {
      title: t('计划', 'Quota'),
      dataIndex: 'latestPlan',
      key: 'latestPlan',
      align: 'right',
      width: 80,
      sorter: (a, b) => ((a?.latestPlan ?? -1) - (b?.latestPlan ?? -1)),
      render: (val: number | null) => <span className="tnum font-semibold text-[var(--c-fg)]">{fmt(val)}</span>,
    },
    {
      title: t('报名', 'Apps'),
      dataIndex: 'latestApplicants',
      key: 'latestApplicants',
      align: 'right',
      width: 84,
      sorter: (a, b) => ((a?.latestApplicants ?? -1) - (b?.latestApplicants ?? -1)),
      render: (val: number | null) => <span className="tnum text-[var(--c-fg-sub)]">{fmt(val)}</span>,
    },
    {
      title: t('计划/报名', 'Ratio'),
      dataIndex: 'latestPlanRate',
      key: 'latestPlanRate',
      align: 'right',
      width: 88,
      sorter: (a, b) => ((a?.latestPlanRate ?? 999) - (b?.latestPlanRate ?? 999)),
      render: (val: number | null) => (
        <span className={cn('tnum font-semibold', getRateTextClass(val))}>
          {val != null ? `${val}%` : '—'}
        </span>
      ),
    },
  ];

  return (
    <div aria-labelledby="home-school-board-title" className="space-y-3">
      <div className="section-head">
        <h2 id="home-school-board-title" className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
          {t('在招高校速览', 'Active Universities')}
        </h2>
        <ActionLink href="/schools" className="text-xs sm:text-sm">
          {t(`全部 ${totalLabelCount} 所院校`, `All ${totalLabelCount} Schools`)}
        </ActionLink>
      </div>

      <div className="civic-card overflow-hidden">
        <EditorialTabs
          size="small"
          activeKey={tab}
          onChange={(k) => setTab(k as BoardTab)}
          ariaLabel={t('院校榜单切换', 'University Board Tabs')}
          className="px-4 sm:px-5"
          extra={<RateLegendTip label={t('色阶', 'Legend')} className="hidden sm:inline-flex" />}
          items={[
            { key: 'public', label: t(`公办 (${publicCount})`, `Public (${publicCount})`) },
            { key: 'private', label: t(`民办 (${privateCount})`, `Private (${privateCount})`) },
            { key: 'competitive', label: t('竞争最热', 'Tightest') },
            { key: 'largest', label: t('规模最大', 'Largest') },
          ]}
        />

        <div key={tab} className="soft-fade">
          {/* 移动端紧凑堆叠列表 */}
          <ul className="divide-y divide-[var(--c-border)] sm:hidden">
            {list.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/schools/${s.id}`}
                  className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2.5 transition-colors active:bg-[var(--c-surface)]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-[var(--c-fg)]">
                          {trSchool(s.name)}
                        </span>
                        <SchoolTypeTag type={s.type} className="shrink-0" />
                      </div>
                      <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                        {trCity(s.location)} · {t(`${s.latestMajorCount} 专业`, `${s.latestMajorCount} majors`)}
                      </p>
                    </div>
                  </div>
                  <div className="tnum shrink-0 text-right">
                    <p className="text-sm font-semibold text-[var(--c-fg)]">
                      {fmt(s.latestPlan)}
                      {!isEn && <span className="ml-0.5 text-xs font-normal text-[var(--c-muted-fg)]">人</span>}
                    </p>
                    <p className={cn('mt-0.5 text-xs font-semibold', getRateTextClass(s.latestPlanRate))}>
                      {s.latestPlanRate != null ? `${s.latestPlanRate}%` : '—'}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block">
            <DataTable<HomeSchoolItem>
              flush
              rowKey="id"
              columns={columns}
              dataSource={list}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
