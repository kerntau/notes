'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ColumnsType } from 'antd/es/table';
import { useI18n } from '@/lib/i18n';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { ActionLink } from '@/components/ui/action-link';
import { DataTable } from '@/components/ui/data-table';
import { EditorialTabs } from '@/components/ui/editorial-tabs';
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
      title: t('院校', 'University'),
      dataIndex: 'name',
      key: 'name',
      render: (_, s) => {
        const tuition = s.tuitionRange
          ? isEn
            ? `¥${fmt(s.tuitionRange[0])}–${fmt(s.tuitionRange[1])}/yr`
            : `${fmt(s.tuitionRange[0])}–${fmt(s.tuitionRange[1])} 元/年`
          : s.type === '公办'
            ? t('约 4,000–5,850 元/年', '~¥4,000–5,850/yr')
            : t('约 1.5–2.8 万元/年', '~¥15k–28k/yr');
        return (
          <Link href={`/schools/${s.id}`} className="group flex min-w-0 items-center gap-3">
            <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" className="sm:h-9 sm:w-9" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                  {trSchool(s.name)}
                </span>
                <SchoolTypeTag type={s.type} />
                {s.scoreMinRange2026 && (
                  <span className="hidden text-xs font-medium text-[var(--c-accent)] sm:inline">
                    {t('含总分录取线', 'Cutoffs available')}
                  </span>
                )}
              </div>
              <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                <span>{trCity(s.location)}</span>
                <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>/</span>
                <span>{t(`${s.latestMajorCount} 个招生专业`, `${s.latestMajorCount} majors`)}</span>
                <span className="hidden sm:inline">
                  <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>/</span>
                  {tuition}
                </span>
              </p>
            </div>
          </Link>
        );
      },
    },
    {
      title: t('2026 计划', '2026 Quota'),
      dataIndex: 'latestPlan',
      key: 'latestPlan',
      align: 'right',
      width: 100,
      sorter: (a, b) => (a.latestPlan ?? -1) - (b.latestPlan ?? -1),
      render: (val: number | null) => <span className="tnum font-semibold text-[var(--c-fg)]">{fmt(val)}</span>,
    },
    {
      title: t('2026 报名', '2026 Apps'),
      dataIndex: 'latestApplicants',
      key: 'latestApplicants',
      align: 'right',
      width: 104,
      responsive: ['sm'],
      sorter: (a, b) => (a.latestApplicants ?? -1) - (b.latestApplicants ?? -1),
      render: (val: number | null) => <span className="tnum text-[var(--c-fg-sub)]">{fmt(val)}</span>,
    },
    {
      title: t('计划/报名', 'Quota/App'),
      dataIndex: 'latestPlanRate',
      key: 'latestPlanRate',
      align: 'right',
      width: 104,
      sorter: (a, b) => (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999),
      render: (val: number | null) => (
        <span className={cn('tnum font-semibold', getRateTextClass(val))}>
          {val != null ? `${val}%` : '—'}
        </span>
      ),
    },
  ];

  return (
    <section aria-labelledby="home-school-board-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
        <h2 id="home-school-board-title" className="text-lg font-semibold text-[var(--c-fg)]">
          {t('在招高校速览', 'Active Universities Overview')}
        </h2>
        <ActionLink href="/schools" className="hidden sm:inline-flex">
          {t(`全部 ${totalLabelCount} 所院校`, `All ${totalLabelCount} Schools`)}
        </ActionLink>
      </div>

      {/* 去卡化：整表不再套圆角白卡，用顶部细线与通栏底面呈现 */}
      <div className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
        <EditorialTabs
          size="small"
          activeKey={tab}
          onChange={(k) => setTab(k as BoardTab)}
          ariaLabel={t('院校榜单切换', 'University Board Tabs')}
          className="px-3 sm:px-4"
          items={[
            { key: 'public', label: t(`公办本科 (${publicCount})`, `Public (${publicCount})`) },
            { key: 'private', label: t(`热门民办 (${privateCount})`, `Private (${privateCount})`) },
            { key: 'competitive', label: t('竞争最热', 'Most Competitive') },
            { key: 'largest', label: t('招生规模榜', 'Largest Quota') },
          ]}
        />

        <div key={tab} className="soft-fade">
          {/* 移动端紧凑堆叠列表：完整呈现计划数与计划/报名比，零横向溢出 */}
          <ul className="divide-y divide-[var(--c-border)] sm:hidden">
            {list.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/schools/${s.id}`}
                  className="flex min-h-[60px] items-center justify-between gap-3 px-3.5 py-3 transition-colors active:bg-[var(--c-surface)]"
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
                        {trCity(s.location)} / {t(`${s.latestMajorCount} 个专业`, `${s.latestMajorCount} majors`)}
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

        <div className="border-t border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2.5">
          <RateLegend />
        </div>

        <div className="flex border-t border-[var(--c-border)] sm:hidden">
          <ActionLink
            href="/schools"
            className="flex min-h-[44px] w-full justify-center gap-1 bg-[var(--c-card)] hover:bg-[var(--c-surface)]"
          >
            {t(`查看全部 ${totalLabelCount} 所招生院校`, `View All ${totalLabelCount} Universities`)}
          </ActionLink>
        </div>
      </div>
    </section>
  );
}
