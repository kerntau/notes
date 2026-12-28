'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterOptions } from '@/components/ui/filter-options';
import { EmptyState } from '@/components/ui/feedback';
import { ChevronRight } from '@/components/ui/icons';
import { PlanDetail } from '@/components/zsb/plan-detail';
import { PlanTable } from '@/components/zsb/plan-table';
import { buildPlanDeltaLists, type PlanDeltaItem, type buildScopeVerificationList } from '@/lib/zsb/analysis';
import { formatNumber as fmt, formatPercent, getStabilityMeta } from '@/lib/zsb/metrics';
import { schoolCategoryOf, supportsCourses, type QueryItem, type Track } from '@/lib/zsb/query';

type Change = 'delta' | 'stability' | 'surplus' | 'verify';

function DeltaList({ changes, label, maximum, show, inspect }: {
  changes: PlanDeltaItem[];
  label: string;
  maximum: number;
  show: number;
  inspect: (item: QueryItem) => void;
}) {
  const positive = changes[0]?.delta > 0;
  return (
    <div className="min-w-0">
      <h3 className="mb-1 flex items-center justify-between text-base font-semibold">
        {label}<span className="text-caption font-normal text-muted-foreground">{fmt(changes.length)} 条</span>
      </h3>
      {changes.length ? (
        <ul className="change-list divide-y divide-border">
          {changes.slice(0, show).map(({ item, prevPlan, curPlan, delta, yoyPct }) => (
            <li key={item.id}>
              <button type="button" aria-haspopup="dialog" className="change-row" onClick={() => inspect(item)}>
                <span className="change-name">
                  <strong>{item.row.school}</strong>
                  <span>{item.row.major} · {schoolCategoryOf(item.row)}</span>
                </span>
                <span className="change-values">
                  <strong className={positive ? 'text-[var(--c-emerald)]' : 'text-[var(--c-warn-fg)]'}>
                    {delta > 0 ? '+' : ''}{fmt(delta)} 人
                  </strong>
                  <span>{fmt(prevPlan)} → {fmt(curPlan)}
                    {yoyPct != null && ' · ' + (yoyPct > 0 ? '+' : '') + formatPercent(yoyPct)}
                  </span>
                </span>
                <ChevronRight size={15} aria-hidden />
                <span className="change-meter" aria-hidden>
                  <i style={{ width: Math.abs(delta) / maximum * 100 + '%', background: positive ? 'var(--c-emerald)' : 'var(--c-amber)' }} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="py-3 text-sm text-muted-foreground">没有对应的名额变化。</p>}
    </div>
  );
}

/** 按同校、同专业和同类别对照相邻两年，缺少上年记录的专业不计为扩招。 */
export function PlanChanges({ year, items, track, trackShort, value, onChange, verification, hasMajor }: {
  year: number;
  items: QueryItem[];
  track: Track;
  trackShort: string;
  value: string;
  onChange: (value: string) => void;
  verification: ReturnType<typeof buildScopeVerificationList>;
  hasMajor: boolean;
}) {
  const [current, setCurrent] = useState<QueryItem>();
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(12);
  const inspect = (item: QueryItem) => { setCurrent(item); setOpen(true); };
  const { expanded, shrunk } = buildPlanDeltaLists(items, items.length);
  const maximum = Math.max(1, expanded[0]?.delta ?? 0, -(shrunk[0]?.delta ?? 0));
  const comparable = items.filter((item) => item.prevPlan != null && item.plan != null).length;
  const changed = items.filter(({ row }) => row.examStability && row.examStability !== 'stable')
    .sort((a, b) => (b.plan ?? 0) - (a.plan ?? 0));
  const ordinary = track === 'regular' || track === 'all';
  const surplus = ordinary ? items.filter(({ row }) => (row.planRatePct ?? 0) >= 65)
    .sort((a, b) => b.row.planRatePct! - a.row.planRatePct!) : [];
  const pending = [...verification.vague, ...verification.unavailable];
  const options: { value: Change; label: string }[] = [
    { value: 'delta', label: '名额变化' },
    ...(supportsCourses(track, year) && year > 2022 ? [{ value: 'stability' as const, label: '科目与教材 ' + changed.length }] : []),
    ...(ordinary && year >= 2021 ? [{ value: 'surplus' as const, label: '普通计划报名比 ≥ 65%（' + surplus.length + '）' }] : []),
    { value: 'verify', label: '报考范围待核实 ' + pending.length },
  ];
  const tab = options.find((option) => option.value === value)?.value ?? 'delta';
  const list = tab === 'verify' ? pending : tab === 'stability' ? changed : surplus;
  const count = tab === 'delta' ? Math.max(expanded.length, shrunk.length) : list.length;
  const label = track === 'all' ? '总计划' : trackShort + '计划';
  return (
    <section className="tnum space-y-4" aria-label="招生与考试变化">
      <FilterOptions label="招生与考试变化分类" compactOnMobile value={tab}
        onChange={(key) => { setLimit(12); onChange(key === 'delta' ? '' : key); }} options={options} />
      {tab === 'delta' ? (
        <>
          {comparable ? (
            <>
              <p className="text-sm text-secondary-foreground">
                {year - 1} 至 {year} 年，{fmt(comparable)} 条{label}可比，{fmt(comparable - expanded.length - shrunk.length)} 条持平。横线长度表示增减人数。
              </p>
              <div className="grid items-start gap-7 lg:grid-cols-2 lg:gap-12">
                <DeltaList changes={expanded} show={limit} maximum={maximum} inspect={inspect} label="扩招" />
                <DeltaList changes={shrunk} show={limit} maximum={maximum} inspect={inspect} label="缩招" />
              </div>
            </>
          ) : <EmptyState title="暂无上年可比计划" description="仅比较连续两年均有同一类别名额的院校和专业。" />}
        </>
      ) : tab === 'surplus' ? (
        <>
          <p className="text-sm text-secondary-foreground">按普通计划与普通网报人数之比降序排列。100% 表示两者持平，不能据此推断录取概率。</p>
          {list.length ? <PlanTable items={list.slice(0, limit)} mode="both" track={track} trackShort={trackShort} sort="rate" />
            : <EmptyState title="暂无普通计划报名比达到 65% 的专业" />}
        </>
      ) : (
        <>
          <p className="text-sm text-secondary-foreground">
            {tab === 'verify'
              ? (hasMajor ? '这些计划未计入可报数量，请对照招生简章向学校核实。' : '尚未指定专科专业，以下条目含附加条件、范围不明确或未列明。')
              : '按最近一次可查到的专业课或教材记录比较。首次收录不等于学校首次开设。'}
          </p>
          {list.length ? (
            <ul className="change-list divide-y divide-border">
              {list.slice(0, limit).map((item) => (
                <li key={item.id}>
                  <button className="change-row" type="button" aria-haspopup="dialog" onClick={() => inspect(item)}>
                    <span className="change-name">
                      <strong>{item.row.school}</strong><span>{item.row.major} · {label} {fmt(item.plan)} 人</span>
                    </span>
                    <span className="text-caption font-medium text-[var(--c-warn-fg)]">
                      {tab === 'verify' ? item.row.scope ? '条件待核实' : '未列范围' : getStabilityMeta(item.row.examStability, item.row.examStabilityNote)?.label}
                    </span>
                    <ChevronRight size={16} aria-hidden />
                    <span className="change-note">{tab === 'verify' ? item.row.scope : item.row.examStabilityNote || item.courses.join('、')}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-muted-foreground">当前范围内没有对应记录。</p>}
        </>
      )}
      {count > limit && <Button variant="ghost" className="w-full text-primary" onClick={() => setLimit((n) => n + 12)}>查看更多</Button>}
      {current && <PlanDetail item={current} track={track} trackShort={trackShort} mode="both" open={open} close={() => setOpen(false)} />}
    </section>
  );
}
