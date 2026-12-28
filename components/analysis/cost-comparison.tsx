'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState } from '@/components/ui/feedback';
import { FilterOptions } from '@/components/ui/filter-options';
import { SelectField } from '@/components/ui/select';
import { ChevronRight } from '@/components/ui/icons';
import { PlanDetail } from '@/components/zsb/plan-detail';
import { compareAnnualCosts, type TuitionTierSummary } from '@/lib/zsb/analysis';
import { calcWeightedRate, schoolCategoryOf, type QueryItem, type Track } from '@/lib/zsb/query';
import { formatNumber as fmt, formatPercent, formatRange } from '@/lib/zsb/metrics';

const budgets = [5000, 6000, 8000, 10000, 15000, 18000, 20000, 22000, 25000, 30000];
const step = 12;
type Settings = { expense: string; budget: string; costGroup: string };

/** 按一学年实际列出的金额比较，学宿合计保留住宿标准区间。 */
export function CostComparison({ items, tiers, settings, update, track, trackShort }: {
  items: QueryItem[];
  tiers: TuitionTierSummary[];
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  track: Track;
  trackShort: string;
}) {
  const [show, setShow] = useState(step);
  const [selected, setSelected] = useState<QueryItem>();
  const [open, setOpen] = useState(false);
  const ordinary = track === 'regular' || track === 'all';
  const combined = settings.expense === 'combined';
  const options = [
    { value: '', label: '全部计划' }, { value: 'public', label: '公办院校' },
    { value: 'valuePrivate', label: '民办 ≤ 2 万元' },
    ...(ordinary ? [{ value: 'relaxed', label: '普通计划报名比 ≥ 65%' }] : []),
  ];
  const group = options.find(({ value }) => value === settings.costGroup)?.value ?? '';
  const pool = tiers.find((tier) => tier.key === group)?.items ?? items;
  const budget = budgets.includes(Number(settings.budget)) ? Number(settings.budget) : null;
  const { list, known, missing, complete } = useMemo(() => compareAnnualCosts(pool, combined, budget), [pool, combined, budget]);
  const considered = list.flatMap(({ item, amount }) => amount == null ? [] : [item]);
  const sample = ordinary ? calcWeightedRate(considered) : null;
  const maximum = Math.max(1, ...list.map(({ amount }) => amount ?? 0));
  const label = combined ? '学宿合计' : '学费';
  const change = (patch: Partial<Settings>) => { setShow(step); update(patch); };
  return (
    <section className="cost-comparison tnum" aria-label="费用比较">
      <div className="cost-controls">
        <FilterOptions label="费用口径" value={combined ? 'combined' : 'tuition'}
          options={[{ value: 'tuition', label: '仅学费' }, { value: 'combined', label: '学费与住宿' }]}
          onChange={(value) => change({ expense: value === 'combined' ? value : '' })} />
        <SelectField label="费用比较范围" isLabelHidden value={group} options={options} onChange={(costGroup) => change({ costGroup })} />
        <SelectField label="每年预算上限" isLabelHidden value={budget ? String(budget) : ''}
          options={[{ value: '', label: '不限预算' }, ...budgets.map((price) => ({ value: String(price), label: '≤ ' + fmt(price) + ' 元/年' }))]}
          onChange={(budget) => change({ budget })} />
      </div>
      <div className="cost-summary">
        <h2 role="status">
          {budget ? '预算内' : '有' + label + '记录'} {new Set(considered.map(({ row }) => row.schoolId)).size} 校 · {fmt(considered.length)} 条计划
        </h2>
        <p>
          {combined ? '学宿合计按住宿费上限排序和筛选，不含生活费及一次性收费。' : '按年学费从低到高排列，未计住宿费。'}
          {missing > 0 && <>{fmt(missing)} 条缺少{label}金额{budget ? '，未计入预算结果。' : '，列在最后。'}</>}
          {group === 'valuePrivate' && '民办组仅含年学费不超过 2 万元的专业。'}
        </p>
      </div>
      {budget && !list.length ? (
        <EmptyState title={known ? '当前预算内没有已列明的计划' : '当前范围未列明费用'}
          description="可以放宽预算或查看单项学费。"
          action={<Button variant="outline" onClick={() => change({ budget: '', expense: '', costGroup: '' })}>查看全部费用</Button>} />
      ) : !pool.length ? (
        <EmptyState title="当前组别没有匹配计划" action={<Button variant="outline" onClick={() => change({ costGroup: '' })}>查看所有组别</Button>} />
      ) : (
        <>
          <div className="cost-columns" aria-hidden>
            <span>院校与本科专业</span><span>{track === 'all' ? '总' : trackShort}计划</span>
            <span>{combined ? '年学费' : '年学宿合计'}</span><span>年住宿费</span><span>{label}（元/年）</span><span />
          </div>
          {combined && !complete && <p className="mb-2 text-caption text-muted-foreground">该范围没有同时列明学费和住宿费的记录，可切换至“仅学费”逐项核对。</p>}
          <ul className="divide-y divide-border">
            {list.slice(0, show).map(({ item, tuition, dorm, total, amount }) => {
              const { row } = item;
              const cost = combined ? total : tuition;
              return (
                <li key={item.id}>
                  <button type="button" className="cost-line" aria-haspopup="dialog"
                    onClick={() => { setSelected(item); setOpen(true); }}>
                    <span className="cost-identity">
                      <SchoolEmblem schoolId={row.schoolId} name={row.school} badge={row.schoolBadge} size="md" />
                      <span><b>{row.school}</b><small>{row.major} · {schoolCategoryOf(row)}</small></span>
                    </span>
                    <span className="cost-count">{fmt(item.plan)} 人</span>
                    <span className="cost-item"><span className="sr-only">{combined ? '学费' : '学宿合计'}</span>{combined ? fmt(tuition) : formatRange(total) ?? '—'}</span>
                    <span className="cost-item"><span className="sr-only">住宿</span>{formatRange(dorm) ?? '—'}</span>
                    <span className="cost-amount">
                      <b>{formatRange(cost) ?? '—'}</b>
                      {amount != null && <span className="cost-meter" aria-hidden>
                        <i style={{ width: (tuition ?? 0) / maximum * 100 + '%' }} />
                        {combined && dorm && <i style={{ width: dorm[1] / maximum * 100 + '%' }} />}
                      </span>}
                      <small>{label} · 元/年</small>
                    </span>
                    <ChevronRight size={15} aria-hidden />
                    <span className="cost-detail">
                      {track === 'all' ? '总' : trackShort}计划 {fmt(item.plan)} 人
                      {combined && tuition != null && ' · 学费 ' + fmt(tuition)}
                      {dorm && ' · 住宿 ' + formatRange(dorm)}
                      {!dorm && ' · 住宿费未列明'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {show < list.length && <Button variant="ghost" className="w-full text-primary"
            onClick={() => setShow((n) => n + step)}>再看 {Math.min(step, list.length - show)} 条 · 共 {fmt(list.length)} 条</Button>}
          {!!sample?.sampleRows && <p className="mt-3 text-caption text-muted-foreground">
            已列明{label}的结果中，{fmt(sample.sampleRows)} 条有可比数据，普通计划报名比为 {formatPercent(sample.ratePct)}。
          </p>}
        </>
      )}
      {selected && <PlanDetail item={selected} open={open} mode="both" track={track} trackShort={trackShort} close={() => setOpen(false)} />}
    </section>
  );
}
