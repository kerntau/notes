'use client';

import { useState, type ReactNode } from 'react';
import { BrowseLink } from '@/components/browse-link';
import { Checkbox } from '@/components/ui/checkbox';
import { SelectField } from '@/components/ui/select';
import { Breadcrumb } from './breadcrumb';
import { SearchField } from '@/components/ui/search-field';
import { AdaptiveDialog } from './adaptive-dialog';
import { ArrowLeft, ArrowUpDown, Info, Search } from '@/components/ui/icons';
import { formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { candidateSearch } from '@/lib/zsb/use-candidate';
import type { SchoolAdmissionYear } from '@/lib/zsb/data';
import { sumListed } from '@/lib/zsb/quotas';
import { planOf, type PlanRow, trackExamNote, TRACKS, type Track } from '@/lib/zsb/query';
import type { AdmissionOrder, AdmissionView } from '@/lib/zsb/use-admission-view';
import { sortedPlans } from '@/lib/zsb/plan-list';
import type { PlanEntry } from '@/components/zsb/plan-detail';
import { PlanTable } from '@/components/zsb/plan-table';
import { cn } from './cn';
import { FilterOptions } from './filter-options';
import { RateLegend } from './rate-legend';
import './admission.css';

/** 在详情页保留对应目录的搜索条件和浏览位置。 */
export function AdmissionNavigation({ directory, title, children }: {
  directory: 'schools' | 'majors';
  title: string;
  children?: ReactNode;
}) {
  const label = directory === 'schools' ? '院校库' : '专业库';
  const href = '/' + directory + '/';
  return (
    <div className="admission-nav">
      <div className="hidden min-w-0 sm:block">
        <Breadcrumb items={[{ href, label }, { label: title }]} />
      </div>
      <BrowseLink href={href} className="inline-flex min-h-11 shrink-0 items-center gap-1 font-medium text-[var(--c-fg-sub)] sm:hidden">
        <ArrowLeft size={17} aria-hidden />{label}
      </BrowseLink>
      {children}
    </div>
  );
}

/** 统一展示院校和专业最近招生年度的数据，比较比例仅针对普通考生。 */
export function AdmissionFigures({ year, plan, regular, applicants, rate, track, rows, school }: {
  track: Track;
  rows: PlanRow[];
  school?: SchoolAdmissionYear;
  year: number;
  plan: number | null;
  regular: number | null;
  applicants: number | null;
  rate: number | null;
}) {
  if (track !== 'regular' && track !== 'all') {
    const label = TRACKS.find((choice) => choice.value === track)!.short;
    const values = rows.map((row) => planOf(row, track));
    const missing = values.filter((value) => value === null).length;
    const known = values.length - missing;
    return (
      <dl aria-label={year + ' 年' + label + '招生数据'} className="admission-figures tnum">
        <div><dt>总计划</dt><dd>{formatNumber(plan)}</dd></div>
        {school && <div><dt>全校{label}</dt><dd className="text-primary">{formatNumber(school[track])}</dd></div>}
        <div><dt>{school ? '分专业合计' : '已列' + label}</dt>
          <dd className={school ? '' : 'text-primary'}>{formatNumber(sumListed(values))}</dd></div>
        {!school && <div><dt>已列院校</dt><dd>{formatNumber(known)}</dd></div>}
        {school && track === 'veteran' && school.veteranApplicants != null
          ? <div><dt>退役报名</dt><dd>{formatNumber(school.veteranApplicants)}</dd></div>
          : <div><dt>未列{school ? '专业' : '院校'}</dt><dd>{formatNumber(missing)}</dd></div>}
      </dl>
    );
  }
  return (
    <dl aria-label={year + ' 年招生数据'} className="admission-figures tnum">
      <div><dt>总计划</dt><dd className="text-primary">{formatNumber(plan)}</dd></div>
      <div><dt>普通计划</dt><dd>{formatNumber(regular)}</dd></div>
      <div><dt>普通报名</dt><dd>{formatNumber(applicants)}</dd></div>
      <div>
        <dt><span className="sr-only sm:not-sr-only">普通</span>计划报名比</dt>
        <dd className={getRateTextClass(rate)}>{formatPercent(rate)}</dd>
      </div>
    </dl>
  );
}

/** 同一年度贯穿概览、计划、学费与历史图表。 */
export function AdmissionYear({ years, year, onChange }: {
  years: number[]; year: number; onChange: (year: number) => void;
}) {
  if (years.length < 2) return <strong>{year} 年</strong>;
  return (
    <SelectField label="招生年份" isLabelHidden variant="ghost" value={String(year)}
      options={years.map((value) => ({ value: String(value), label: value + ' 年' }))}
      onChange={(next) => onChange(Number(next))} containerClassName="admission-year" />
  );
}

/** 来自历史链接的年份或考生条件不完整时明确展示实际范围。 */
export function AdmissionContext({ view }: { view: AdmissionView }) {
  const { missingYear, selectedYear, candidate, onlyEligible } = view;
  const noMajor = candidate.ready && onlyEligible && !candidate.juniorMajor;
  if (!missingYear && !noMajor) return null;
  return (
    <div role="status" className="my-2 flex flex-wrap items-center gap-x-2 text-sm text-secondary-foreground">
      {missingYear && <span>{missingYear} 年未收录招生计划，当前展示 {selectedYear} 年。</span>}
      {noMajor && <span>当前显示全部计划。<BrowseLink href="/eligible/#major-search" className="text-primary">选择专科专业后筛选可报范围</BrowseLink></span>}
    </div>
  );
}

type Metric = 'plan' | 'applicants' | 'rate';

/** 同一清单内切换考生类别、招生规模、竞争与收费排序。 */
export function AdmissionFilters({
  matrix, metric, setMetric, view, order, eligible, children, count, search, extra, mobileFilter,
}: {
  matrix: boolean;
  metric: Metric;
  setMetric: (value: Metric) => void;
  view: AdmissionView;
  order: AdmissionOrder;
  eligible?: { label: string; count: number; value: boolean; onChange: (value: boolean) => void };
  search: { label: string; placeholder: string; value: string; onChange: (value: string) => void };
  children?: ReactNode;
  extra?: ReactNode;
  mobileFilter?: ReactNode;
  count: string;
}) {
  const [showLegend, setShowLegend] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-1 border-b border-border sm:gap-2 sm:border-0">
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <SearchField
          {...search}
          isLabelHidden
          hasClear
          startIcon={<Search size={17} aria-hidden />}
          containerClassName="min-w-28 flex-1 sm:max-w-80"
        />
        {matrix ? (
          <div className="w-[7.75rem] sm:w-auto">
            <FilterOptions<Metric>
              label="历年对比指标"
              value={metric}
              onChange={setMetric}
              compactOnMobile
              options={[
                { value: 'plan', label: '总计划' },
                { value: 'applicants', label: '普通报名' },
                { value: 'rate', label: '计划报名比' },
              ]}
            />
          </div>
        ) : (
          <SelectField label="考生类别" isLabelHidden value={view.candidate.track}
            options={TRACKS} onChange={view.setTrack} containerClassName="w-28 sm:w-32" />
        )}
        {children}
        {!matrix && eligible && (
          <div className="hidden flex-wrap items-center gap-x-2 lg:flex">
            <Checkbox label="仅看可报" value={eligible.value} onChange={eligible.onChange} />
            <span className="tnum text-caption text-secondary-foreground">{eligible.label}</span>
          </div>
        )}
      </div>
      {!matrix && eligible && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 lg:hidden">
          <Checkbox label="仅看可报" value={eligible.value} onChange={eligible.onChange} />
          <span className="tnum text-xs text-secondary-foreground">{eligible.label}</span>
        </div>
      )}
      <div className="admission-tools">
        <span role="status" className={cn('tnum mr-auto text-caption text-secondary-foreground sm:text-sm', mobileFilter && 'sr-only sm:not-sr-only')}>{count}</span>
        {mobileFilter && <div className="mr-auto sm:hidden">{mobileFilter}</div>}
        {!matrix && order.count > 1 && (
          <SelectField label="明细排序" isLabelHidden value={(order.reverse ? '-' : '') + order.sort}
            startIcon={<ArrowUpDown size={15} aria-hidden />} variant="ghost" onChange={order.onChange}
            options={order.options} containerClassName="admission-sort" />
        )}
        {extra}
        {(!matrix || metric === 'rate') && (
          <button
            type="button"
            aria-label="招生指标说明"
            aria-haspopup="dialog"
            onClick={() => setShowLegend(true)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 text-sm text-[var(--c-fg-sub)] hover:text-primary sm:pointer-fine:min-h-8"
          >
            <Info size={16} aria-hidden /><span className="max-sm:sr-only">指标说明</span>
          </button>
        )}
      </div>
      {!matrix && order.missing + order.zero > 0 && (
        <div className="flex min-h-11 flex-wrap items-center gap-x-3 text-caption text-secondary-foreground">
          <span className="tnum">
            {[
              order.missing > 0 && order.missing + ' 条未分列名额',
              order.zero > 0 && order.zero + ' 条名额为零',
            ].filter(Boolean).join(' · ')}
          </span>
          <button type="button" className="min-h-11 text-sm font-medium text-primary" aria-pressed={view.includeEmpty}
            onClick={() => view.setIncludeEmpty(!view.includeEmpty)}>
            {view.includeEmpty ? '只看有名额的计划' : '也看这些记录'}
          </button>
        </div>
      )}
      {!matrix && !view.withCourses && (
        <p className="pb-3 text-caption leading-relaxed text-secondary-foreground">
          {trackExamNote(view.candidate.track, view.selectedYear)}
        </p>
      )}
      {matrix && (view.onlyEligible || view.candidate.track !== 'all' || view.course) && (
        <p className="pb-2 text-caption text-muted-foreground">历年总表按所选指标对照各年数据，暂不应用可报范围、考生类别和专业课条件。</p>
      )}
      <AdaptiveDialog open={showLegend} close={() => setShowLegend(false)} title="招生指标说明" fitContent>
        <div className="space-y-3 text-base leading-7 text-[var(--c-fg-sub)]">
          <p>总计划包括各类考生的招生名额。计划报名比为普通计划人数除以普通网报人数。</p>
          <p>比值越低，通常竞争越激烈。超过 100% 表示计划多于报名人数，该比值不能代表实际录取率。</p>
          <RateLegend />
          <p className="text-sm">“—”代表没有可比数据，0 代表已公布的零值。人数单位为人。</p>
        </div>
      </AdaptiveDialog>
    </div>
  );
}

/** 在院校与专业两个方向复用同一招生清单。 */
export function AdmissionList({ items, bySchool, track, trackLabel, order, context }: {
  items: PlanEntry[];
  bySchool: boolean;
  track: Track;
  trackLabel: string;
  order: AdmissionOrder;
  context: AdmissionView;
}) {
  const { juniorMajor, scope } = context.candidate;
  const filters = candidateSearch(juniorMajor, track, scope);
  if (context.onlyEligible && juniorMajor) filters.eligible = '1';
  return <PlanTable items={sortedPlans(items, order.sort, track, order.reverse)} sort={order.sort} reverse={order.reverse} onOrder={order.onOrder} context={filters} track={track} trackShort={trackLabel} mode={bySchool ? 'school' : 'major'} />;
}
