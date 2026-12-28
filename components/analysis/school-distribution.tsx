'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CompareButton } from '@/components/schools/compare/provider';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { Button } from '@/components/ui/button';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { FilterOptions } from '@/components/ui/filter-options';
import { ArrowUpRight, ChevronDown, ChevronRight, ChevronUp } from '@/components/ui/icons';
import { PlanTable } from '@/components/zsb/plan-table';
import { formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { usePlanContext } from '@/lib/zsb/use-candidate';
import { groupSchools } from '@/lib/zsb/plan-list';
import { calcWeightedRate, schoolCategoryOf, TRACKS, type QueryItem, type Track } from '@/lib/zsb/query';

const orders = [
  { value: 'size', label: '计划最多' },
  { value: 'low', label: '比值最低' },
  { value: 'high', label: '比值最高' },
] as const;
type Order = (typeof orders)[number]['value'];
const preview = 5;

function schoolRows(items: QueryItem[], order: Order, demand: boolean) {
  const rows = groupSchools(items, 'plan').map((group) => {
    const sample = calcWeightedRate(group.items);
    return {
      ...group, row: group.items[0].row, rate: sample.ratePct,
      partial: sample.sampleRows !== group.items.length,
      applicants: sample.sampleRows ? sample.applicantsSum : null,
      shownPlan: demand && sample.sampleRows ? sample.planSum : group.total,
      sample: sample.sampleRows,
    };
  });
  if (order === 'size') rows.sort((a, b) => b.shownPlan - a.shownPlan);
  else {
    rows.sort((a, b) => {
      if (a.rate == null) return b.rate == null ? 0 : 1;
      if (b.rate == null) return -1;
      return order === 'low' ? a.rate - b.rate : b.rate - a.rate;
    });
  }
  return rows;
}

/** 同一筛选范围、同一人数刻度，打开某一行可核对构成该合计的专业。 */
export function SchoolDistribution({ items, track, order: selectedOrder, onOrder }: {
  items: QueryItem[]; track: Track; order: string; onOrder: (order: string) => void;
}) {
  const context = usePlanContext(track);
  const order = orders.find((item) => item.value === selectedOrder)?.value ?? 'size';
  const [expanded, setExpanded] = useState(false);
  const [id, setId] = useState('');
  const demand = track === 'regular' && items.some(({ row }) => row.planRatePct != null);
  const rows = useMemo(() => schoolRows(items, demand ? order : 'size', demand), [items, order, demand]);
  if (!rows.length) return null;
  const maximum = Math.max(1, ...rows.map((item) => Math.max(item.shownPlan, demand ? item.applicants ?? 0 : 0)));
  const selected = rows.find((item) => item.key === id);
  const trackShort = TRACKS.find((choice) => choice.value === track)!.short;
  const label = track === 'all' ? '总计划' : trackShort + '计划';
  const partial = demand && rows.some((item) => item.partial);
  return (
    <section className="school-distribution tnum" aria-label="院校招生对照">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>{rows.length > 1 ? '各校招生对照' : '招生专业明细'}</h2>
        {demand && rows.length > 1 && <FilterOptions label="院校对照排序" size="sm" compactOnMobile
          options={orders} value={order} onChange={(next) => { onOrder(next === 'size' ? '' : next); setExpanded(false); }} />}
      </div>
      <div className="distribution-legend">
        <span>{label}（人）</span>
        {demand && <span>普通报名（人）</span>}
        <span>{demand ? '计划报名比' : '专业数'}</span>
      </div>
      <ol>
        {(expanded ? rows : rows.slice(0, preview)).map(({ title, key, row, items: plans, shownPlan, rate, applicants, sample, partial }) => {
          const plan = shownPlan < 0 ? null : shownPlan;
          return (
            <li key={key}>
              <button className="distribution-row" type="button" aria-haspopup="dialog" onClick={() => setId(key)}>
                <SchoolEmblem schoolId={key} badge={row.schoolBadge} name={title} size="md" />
                <span className="distribution-name">
                  <b>{title}</b>
                  <small>
                    {schoolCategoryOf(row)} · {demand ? plans.length + ' 个专业' : row.location || '湖北'}
                    {demand && partial && sample > 0 && ' · ' + sample + ' 个可比'}
                  </small>
                </span>
                <span className="distribution-values">
                  <span className="sr-only">{label}</span>
                  <i aria-hidden style={{ width: (plan ?? 0) / maximum * 100 + '%' }} /><b>{formatNumber(plan)}</b>
                  {demand && (
                    <>
                      <span className="sr-only">普通报名</span>
                      <i aria-hidden style={{ width: (applicants ?? 0) / maximum * 100 + '%' }} /><b>{formatNumber(applicants)}</b>
                    </>
                  )}
                </span>
                <strong className={demand ? getRateTextClass(rate) : ''}>
                  {demand ? formatPercent(rate) : plans.length + ' 个'}
                </strong>
                <ChevronRight size={15} aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
      {partial && <p>部分专业缺少报名人数，两条横线仅对照同一组可比专业。无可比专业时只列已公布的计划。</p>}
      {rows.length > preview && (
        <Button variant="ghost" className="mt-1 w-full text-primary" aria-expanded={expanded}
          onClick={(event) => {
            if (expanded) event.currentTarget.closest('section')?.scrollIntoView({ block: 'start' });
            setExpanded(!expanded);
          }}>
          {expanded ? <>收起院校<ChevronUp /></> : <>展开全部 {rows.length} 所院校<ChevronDown /></>}
        </Button>
      )}
      <AdaptiveDialog title={selected?.title ?? '招生专业'} open={!!selected} close={() => setId('')} width={850} fitContent
        footer={selected && (
          <div className="flex items-center justify-between gap-2">
            <CompareButton schoolId={selected.key} year={selected.row.year} candidates={rows.map((item) => item.key)} />
            <Button asChild><Link prefetch={false} href={selected.href + '&' + new URLSearchParams(context)}>查看院校<ArrowUpRight /></Link></Button>
          </div>
        )}>
        {selected && (
          <>
            <p className="mb-3 text-sm text-secondary-foreground">{selected.row.year} 年 · {selected.sub}</p>
            <PlanTable items={selected.items} mode="major" track={track} trackShort={trackShort} />
          </>
        )}
      </AdaptiveDialog>
    </section>
  );
}
