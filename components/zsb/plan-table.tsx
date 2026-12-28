'use client';

import { memo, useCallback, useState } from 'react';
import Link from 'next/link';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { ArrowDown, ArrowUp, ArrowUpDown, BookOpen, ChevronRight } from '@/components/ui/icons';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/components/ui/cn';
import type { SchoolContact } from '@/lib/zsb/data';
import { formatAnnualFee, formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { comparisonMetric, type SortMode } from '@/lib/zsb/plan-list';
import { usePlanContext } from '@/lib/zsb/use-candidate';
import { isEligibleItem, schoolCategoryOf, type Track } from '@/lib/zsb/query';
import { PlanDetail, type PlanEntry } from './plan-detail';
import './plan-table.css';

type EntityMode = 'school' | 'major' | 'both';
type Column = {
  key: SortMode | 'regular' | 'previous';
  label: string;
  read: (item: PlanEntry) => number | null | undefined;
  visibility: 'primary' | 'secondary' | 'expanded' | 'wide';
};
const labels = { yes: '列名', category: '大类', unrestricted: '不限', exception: '排除项外' } as const;

function displayValue(n: number | null | undefined, key: Column['key']) {
  if (n == null) return '—';
  if (key === 'yoy' || key === 'rate') return (key === 'yoy' && n > 0 ? '+' : '') + formatPercent(n);
  return formatNumber(n);
}

/** 狭窄窗口保留计划和当前对照项，空间充足时补齐相关指标。空列和其他考生类别的分数不参与比较。 */
function comparisonColumns(items: PlanEntry[], track: Track, sort: SortMode, planLabel: string): Column[] {
  const year = items[0].row.year;
  const regular = track === 'regular' || track === 'all';
  const selected = sort !== 'plan' ? sort : track === 'all' ? 'rate' : regular ? 'applicants' : year > 2016 ? 'previous' : 'tuition';
  const score = comparisonMetric('score', track, year);
  const columns: Column[] = [
    { key: 'plan', label: planLabel, read: (item) => item.plan, visibility: 'primary' },
  ];
  if (track === 'all') columns.push({ key: 'regular', label: '普通计划', read: (item) => item.row.planRegularNum, visibility: 'secondary' });
  if (regular) {
    columns.push(
      { key: 'applicants', label: '普通报名', read: (item) => item.row.applicantsNum, visibility: 'secondary' },
      { key: 'rate', label: track === 'all' ? '普通计划报名比' : '计划报名比', read: (item) => item.row.planRatePct, visibility: 'secondary' },
    );
  } else if (year > 2016) {
    columns.push({ key: 'previous', label: '上年计划', read: (item) => item.prevPlan, visibility: 'secondary' });
  }
  if (track !== 'skill' && track !== 'veteran') columns.push({ key: 'score', label: regular ? '普通最低分' : score.column, read: score.read, visibility: 'expanded' });
  if (sort === 'yoy') columns.push({ key: 'yoy', label: '计划同比', read: (item) => item.yoyPct, visibility: 'expanded' });
  columns.push({ key: 'tuition', label: '年学费', read: (item) => item.row.tuitionNum, visibility: 'wide' });
  const visible = columns.filter(({ key, read }) => key === 'plan' || key === sort || items.some((item) => read(item) != null));
  const comparison = visible.find(({ key }) => key === selected)
    ?? (track === 'all' ? visible.find(({ key }) => key === 'regular') : null)
    ?? visible.find(({ key }) => key !== 'plan');
  if (comparison) comparison.visibility = 'primary';
  return visible;
}

function PlanIdentity({ item, mode, linked, showMatch, context }: {
  context?: Record<string, string>;
  item: PlanEntry;
  mode: EntityMode;
  linked?: boolean;
  showMatch: boolean;
}) {
  const { row } = item;
  const match = isEligibleItem(item) && (mode !== 'both' || showMatch)
    ? item.match === 'category' && /^\d{4}\s/.test(item.matchReason ?? '') ? '专业类' : labels[item.match] : null;
  const school = mode !== 'major';
  const name = school ? row.school : row.major;
  const search = new URLSearchParams({ year: String(row.year), ...context });
  const href = school ? `/schools/${row.schoolId}/?${search}` : `/majors/${row.majorId}/?${search}`;
  const identity = school ? [schoolCategoryOf(row), mode !== 'both' && row.location] : [row.code, row.majorCategory];
  return (
    <span className="plan-identity">
      {school ? <SchoolEmblem schoolId={row.schoolId} name={row.school} badge={row.schoolBadge} type={row.type} className="plan-emblem border-0 p-0" />
        : <MajorCategoryBadge majorId={row.majorId} name={row.major} category={row.majorCategory} />}
      <span className="min-w-0">
        {linked ? <Link prefetch={false} className="plan-name" href={href}>{name}</Link> : <span className="plan-name">{name}</span>}
        <span className="plan-subline" data-program={mode === 'both' || undefined}>
          {mode === 'both' && (linked
            ? <Link prefetch={false} href={`/majors/${row.majorId}/?${search}`}>{row.major}</Link>
            : <span>{row.major}</span>)}
          <span className="plan-annotations">
            {identity.filter(Boolean).map((value, i) => <span key={i}>{value}</span>)}
            {match && <span className="text-primary" title={item.matchReason ?? undefined}>{match}</span>}
          </span>
        </span>
      </span>
    </span>
  );
}

function courseSummary(item: PlanEntry) {
  const missing = item.courseCount - item.courses.length;
  const text = item.courses.join('、');
  return missing ? (text ? text + '，另 ' : '') + missing + ' 门名称未收录' : text;
}

type PlanTableProps = {
  items: PlanEntry[];
  mode: EntityMode;
  track: Track;
  trackShort: string;
  schools?: Map<string, SchoolContact>;
  sort?: SortMode;
  reverse?: boolean;
  onOrder?: (value: SortMode) => void;
  context?: Record<string, string>;
  layout?: 'table' | 'directory' | 'list';
  showMatch?: boolean;
};

/** 共享查询清单与招生档案表格，打开和关闭单条详情时不重新绘制整张清单。 */
export function PlanTable(props: PlanTableProps) {
  const { items, mode, layout = 'table', track, trackShort, schools } = props;
  const context = usePlanContext(track, props.context);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const select = useCallback((id: string) => {
    setSelectedId(id);
    setOpen(true);
  }, []);
  if (!items.length) return null;
  const current = items.find((item) => item.id === selectedId);
  return (
    <div className="plan-results">
      <PlanRows {...props} context={context} select={select} />
      {current && <PlanDetail open={open} context={context} mode={layout === 'table' ? mode : 'both'} item={current} track={track} trackShort={trackShort}
        school={schools?.get(current.row.schoolId)} close={() => setOpen(false)} />}
    </div>
  );
}

const PlanRows = memo(function PlanRows({
  items, mode, track, trackShort, sort = 'plan', reverse = false, onOrder, context, layout = 'table', showMatch = false, select,
}: PlanTableProps & { select: (id: string) => void }) {
  const planLabel = track === 'all' ? '总计划' : trackShort + '计划';
  const columns = comparisonColumns(items, track, sort, planLabel);
  const comparison = columns.find(({ key, visibility }) => key !== 'plan' && visibility === 'primary');
  const entity = mode === 'school' ? '招生院校' : mode === 'major' ? '本科专业' : '院校与本科专业';
  const hasCourses = items.some((item) => item.courseCount > 0);
  return layout === 'list' ? (
    <ul aria-label={entity + '招生明细'} className="divide-y divide-border">
      {items.map((item) => {
        const plan = formatNumber(item.plan);
        const value = comparison?.read(item);
        const ratio = item.row.planRatePct;
        const fee = sort === 'tuition' || (sort === 'plan' && comparison?.key === 'tuition') ? null : formatAnnualFee(item.row.tuitionNum);
        const showRate = sort === 'plan' && (track === 'regular' || track === 'all') && ratio != null;
        return (
          <li key={item.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => select(item.id)} className="school-line">
              <PlanIdentity item={item} mode={mode} showMatch={showMatch} />
              <span className="tnum plan-highlight">
                {sort === 'plan' || !comparison ? (
                  <>
                    <strong>{plan}<span>{planLabel}</span></strong>
                    {showRate && <span className="plan-inline-rate">{track === 'all' ? '普通计划报名比' : '计划报名比'} <b className={getRateTextClass(ratio)}>{formatPercent(ratio)}</b></span>}
                    {!showRate && comparison && value != null && <span>{comparison.label} {displayValue(value, comparison.key)}</span>}
                  </>
                ) : (
                  <>
                    <strong data-kind={comparison.key}>{displayValue(value, comparison.key)}<span>{comparison.key === 'tuition' ? '元/年' : comparison.label}</span></strong>
                    <span>{planLabel} {plan}</span>
                  </>
                )}
              </span>
              <ChevronRight size={15} aria-hidden className="shrink-0 text-muted-foreground" />
              {(item.courseCount > 0 || fee) && (
                <span className="line-supplement">
                  {item.courseCount > 0 && (
                    <span><BookOpen size={15} aria-hidden /><span className="sr-only">专业课</span>{courseSummary(item)}</span>
                  )}
                  {fee && <span className="tnum"><span className="sr-only">学费</span>{fee}</span>}
                </span>
              )}
              <span className="sr-only">查看报考要求与历年数据</span>
            </button>
          </li>
        );
      })}
    </ul>
  ) : (
    <Table aria-label={entity + '招生明细'} className={cn('plan-table tnum table-fixed', !comparison && 'plan-only')}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{entity}</TableHead>
          {hasCourses && <TableHead scope="col" className="plan-courses">{track === 'all' ? '普通及专项专业课' : '专业课'}</TableHead>}
          {columns.map(({ key, label, visibility }) => {
            const ascending = (key === 'tuition' || key === 'score') !== reverse;
            const active = key === sort;
            const Icon = active ? ascending ? ArrowUp : ArrowDown : ArrowUpDown;
            const content = key === 'rate' && track === 'all'
              ? <span>普通计划<wbr />报名比</span>
              : key === 'tuition' ? <span>年学费/元</span> : label;
            return (
              <TableHead key={key} scope="col" className={cn('plan-value', visibility, 'value-' + key)}
                aria-sort={active && onOrder ? ascending ? 'ascending' : 'descending' : undefined}>
                {onOrder && items.length > 1 && key !== 'regular' && key !== 'previous' ? (
                  <button type="button" aria-label={'按' + label + (key === 'tuition' ? '/元' : '') + '排序'} onClick={() => onOrder(key)}>
                    <Icon size={13} aria-hidden />{content}
                  </button>
                ) : content}
              </TableHead>
            );
          })}
          <TableHead scope="col" className="plan-action"><span className="sr-only">招生详情</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id} className="cursor-pointer" onClick={(event) => {
            if (!(event.target as Element).closest('a,button') && !window.getSelection()?.toString()) select(item.id);
          }}>
            <TableCell className="whitespace-normal">
              <PlanIdentity item={item} mode={mode} showMatch={showMatch} context={context} linked />
            </TableCell>
            {hasCourses && <TableCell className="plan-courses">
              {item.courseCount > 0 && <BookOpen size={14} aria-hidden />}
              {courseSummary(item) || '—'}
            </TableCell>}
            {columns.map(({ key, read, visibility }) => {
              const value = read(item);
              return (
                <TableCell key={key} className={cn('plan-value', visibility, 'value-' + key, key === 'rate' && getRateTextClass(value))}>
                  {displayValue(value, key)}
                </TableCell>
              );
            })}
            <TableCell className="plan-action">
              <button type="button" aria-haspopup="dialog" aria-label={`查看${item.row.school}${item.row.major}报考要求与历年数据`}
                onClick={() => select(item.id)}><ChevronRight size={16} aria-hidden /></button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
});
