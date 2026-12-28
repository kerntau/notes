'use client';

import { useMemo, useRef } from 'react';
import Link from 'next/link';
import { SectionTabs } from '@/components/ui/section-tabs';
import { Button } from '@/components/ui/button';
import { DataTable, pixel, proportional, type DataColumn } from '@/components/ui/data-table';
import { ChevronRight, ChevronDown, ChevronUp } from '@/components/ui/icons';
import { formatAnnualFee, formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';
import type { SchoolEntity } from '@/lib/zsb/data';

export type HomeSchoolItem = Pick<SchoolEntity,
  'id' | 'name' | 'badge' | 'type' | 'location' | 'isActive2026' | 'latestMajorCount' | 'latestPlan' |
  'latestPlanRegular' | 'latestApplicantsRegular' | 'latestPlanRate' | 'tuitionRange'
>;

const PREVIEW_SIZE = 6;
type BoardTab = 'public' | 'private' | 'competitive' | 'largest' | 'applicants';

function SchoolName({ school }: { school: HomeSchoolItem }) {
  const fees = formatAnnualFee(school.tuitionRange);
  return (
    <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
      <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} size="md" className="sm:size-10" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground group-hover:text-primary sm:text-base">{school.name}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground sm:text-caption">
          {school.location ?? '湖北'} · {school.latestMajorCount} 个专业
          {fees && <span className="hidden min-[1200px]:inline"> · {fees}</span>}
        </span>
      </span>
    </span>
  );
}

function PlanRatio({ school }: { school: HomeSchoolItem }) {
  return <strong className={cn('text-right font-semibold', getRateTextClass(school.latestPlanRate))}>{formatPercent(school.latestPlanRate)}</strong>;
}

const columns: DataColumn<HomeSchoolItem>[] = [
  {
    header: '招生院校', key: 'name', width: proportional(1, { minWidth: 194 }),
    renderCell: (school) => (
      <Link prefetch={false} href={'/schools/' + school.id + '/'} className="group block">
        <SchoolName school={school} />
      </Link>
    ),
  },
  {
    header: '总计划', key: 'latestPlan', align: 'end', width: pixel(76),
    sortValue: (school) => school.latestPlan,
    renderCell: (school) => <strong className="text-base font-semibold">{formatNumber(school.latestPlan)}</strong>,
  },
  {
    header: '普通计划', key: 'latestPlanRegular', align: 'end', width: pixel(88),
    sortValue: (school) => school.latestPlanRegular,
    renderCell: (school) => formatNumber(school.latestPlanRegular),
  },
  {
    header: '普通报名', key: 'latestApplicantsRegular', align: 'end', width: pixel(88),
    sortValue: (school) => school.latestApplicantsRegular,
    renderCell: (school) => formatNumber(school.latestApplicantsRegular),
  },
  {
    header: '计划报名比', key: 'latestPlanRate', align: 'end', width: pixel(108),
    sortValue: (school) => school.latestPlanRate,
    renderCell: (school) => <PlanRatio school={school} />,
  },
];

/** 按院校性质、竞争程度和规模预览在招院校。 */
export function HomeSchoolBoard({ schools, board, expanded, onChange }: {
  schools: HomeSchoolItem[];
  board: string;
  expanded: boolean;
  onChange: (tab: BoardTab, expanded: boolean) => void;
}) {
  const section = useRef<HTMLElement>(null);
  const tab = board === 'private' || board === 'competitive' || board === 'largest' || board === 'applicants' ? board : 'public';
  const active = useMemo(() => schools.filter((school) => school.isActive2026), [schools]);
  const publicCount = active.filter((school) => school.type === '公办').length;
  const list = useMemo(() => {
    if (tab === 'applicants') {
      return active.filter((s) => s.latestApplicantsRegular != null)
        .sort((a, b) => (b.latestApplicantsRegular ?? 0) - (a.latestApplicantsRegular ?? 0));
    }
    if (tab === 'competitive') {
      return active.filter((s) => s.latestPlanRate != null).sort((a, b) => (a.latestPlanRate ?? 0) - (b.latestPlanRate ?? 0));
    }
    return active.filter((s) => tab === 'largest' || (s.type === '公办') === (tab === 'public'))
      .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0));
  }, [active, tab]);

  const tabs = [
    { key: 'public', label: '公办', count: publicCount },
    { key: 'private', label: '民办', count: active.length - publicCount },
    { key: 'applicants', label: '报名最多', mobileLabel: '报名多' },
    { key: 'largest', label: '计划最多' },
    { key: 'competitive', label: '竞争较高', mobileLabel: '竞争高' },
  ] as const;

  return (
    <section className="home-school-board" ref={section}>
      <div className="home-heading">
        <h2>在招院校<span>2026 年</span></h2>
        <Link prefetch={false} href="/schools/" className="home-more">全部 {active.length} 所<ChevronRight /></Link>
      </div>
      <SectionTabs ariaLabel="在招高校分类" className="home-board-tabs"
        items={tabs} activeKey={tab} onChange={(next) => onChange(next, false)}>
        <div className="hidden sm:block" key={tab}>
          <DataTable label="在招院校计划与普通报名人数" idKey="id" columns={columns} data={list}
            limit={expanded ? undefined : PREVIEW_SIZE} />
        </div>
        <div className="sm:hidden">
          <div className="home-school-line text-xs font-medium text-muted-foreground">
            <span>招生院校</span><span>{tab === 'applicants' ? '普通报名' : '总计划'}</span><span>计划报名比</span>
          </div>
          <ul className="divide-y divide-border">
            {(expanded ? list : list.slice(0, PREVIEW_SIZE)).map((school) => (
              <li key={school.id}>
                <Link prefetch={false} href={'/schools/' + school.id + '/'} className="home-school-line tnum active:bg-accent">
                  <SchoolName school={school} />
                  <strong className="font-semibold">{formatNumber(tab === 'applicants' ? school.latestApplicantsRegular : school.latestPlan)}</strong>
                  <PlanRatio school={school} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </SectionTabs>
      {list.length > PREVIEW_SIZE && (
        <Button aria-expanded={expanded} className="mt-2 w-full text-primary" variant="ghost"
          onClick={() => {
            if (expanded) section.current?.scrollIntoView({ block: 'start' });
            onChange(tab, !expanded);
          }}>
          {expanded ? '收起院校' : '展开全部 ' + list.length + ' 所'}{expanded ? <ChevronUp /> : <ChevronDown />}
        </Button>
      )}
      <RateLegend className="mt-2" />
    </section>
  );
}
