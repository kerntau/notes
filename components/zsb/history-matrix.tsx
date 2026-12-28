'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { DataTable, pixel, proportional, type DataColumn } from '@/components/ui/data-table';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from '@/components/ui/icons';
import { cn } from '@/components/ui/cn';
import { formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { PlanDetail, type PlanEntry } from './plan-detail';
import { historyPoint } from '@/lib/zsb/use-plan-matches';
import { buildItems, schoolCategoryOf, type PlanRow } from '@/lib/zsb/query';
import type { AdmissionView } from '@/lib/zsb/use-admission-view';

type Entry = {
  id: string;
  name: string;
  latest: PlanRow;
  byYear: Record<number, PlanRow>;
};

function metricOf(row: PlanRow | undefined, metric: AdmissionView['matrixMetric']) {
  if (metric === 'plan') return row?.planTotalNum;
  if (metric === 'rate') return row?.planRatePct;
  return row?.applicantsNum;
}

/** 以最近一次招生的记录作为行标题，未公布的年份不补零。 */
export function useHistoryMatrix(plans: Record<number, PlanRow[]>, view: AdmissionView, bySchool: boolean) {
  const { availableYears, matrixMetric, typeFilter } = view;
  const keyword = view.viewMode === 'matrix' ? view.matrixKeyword : view.keyword;
  const groups = useMemo(() => {
    const collected = new Map<string, Entry>();
    for (const year of availableYears) {
      for (const row of plans[year] ?? []) {
        const id = bySchool ? row.schoolId : row.majorId;
        const name = bySchool ? row.school : row.major;
        const group = collected.get(id) ?? { id, name, latest: row, byYear: {} };
        group.byYear[year] = row;
        collected.set(id, group);
      }
    }
    return [...collected.values()].sort((a, b) =>
      b.latest.year - a.latest.year ||
      (metricOf(b.latest, 'plan') ?? -1) - (metricOf(a.latest, 'plan') ?? -1) ||
      a.name.localeCompare(b.name, 'zh-CN'),
    );
  }, [availableYears, bySchool, plans]);
  const rows = useMemo(() => groups.filter(({ latest, name }) => {
    if (bySchool && typeFilter !== 'all' && schoolCategoryOf(latest) !== typeFilter) return false;
    if (!keyword.trim()) return true;
    return fuzzyMatchFields(bySchool ? [name, latest.location] : [name, latest.code, latest.majorCategory], keyword);
  }), [groups, keyword, bySchool, typeFilter]);
  const years = useMemo(() => availableYears.filter((year) =>
    matrixMetric === 'plan' || groups.some((entry) => metricOf(entry.byYear[year], matrixMetric) != null),
  ), [availableYears, groups, matrixMetric]);

  return { rows, years, bySchool, metric: matrixMetric, latestYear: availableYears[0], fromYear: view.fromYear, setFromYear: view.setFromYear };
}

/** 根据表格宽度展示完整年份列。相邻范围保留一个共同年份，便于对照变化。 */
export function HistoryMatrix({ rows, years, bySchool, metric, latestYear, fromYear, setFromYear }: ReturnType<typeof useHistoryMatrix>) {
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [inspection, setInspection] = useState<{ item: PlanEntry; open: boolean } | null>(null);
  const track = metric === 'plan' ? 'all' : 'regular';
  useLayoutEffect(() => {
    const container = root.current;
    if (!container) return;
    const measure = () => setWidth(container.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const nameWidth = width < 345 ? 140 : width < 570 ? 146 : width < 880 ? 188 : 210;
  const valueWidth = metric === 'rate' ? (width < 570 ? 76 : 84) : (width < 570 ? 68 : 76);
  const count = Math.max(1, Math.floor((width - nameWidth) / valueWidth));
  const last = Math.max(0, years.length - count);
  const index = years.findIndex((year) => year <= fromYear);
  const start = Math.min(last, index < 0 ? last : index);
  const step = Math.max(1, count - 1);
  const newer = Math.max(0, Math.floor((start - 1) / step) * step);
  const older = Math.min(last, (Math.floor(start / step) + 1) * step);
  const visible = useMemo(() => years.slice(start, start + count), [years, start, count]);
  const columns = useMemo<DataColumn<Entry>[]>(() => [
    {
      key: 'name', header: bySchool ? '招生院校' : '本科专业', width: pixel(nameWidth),
      renderCell: ({ id, latest, name, byYear }) => {
        const year = visible.find((value) => byYear[value]) ?? latest.year;
        const caption = [bySchool && schoolCategoryOf(latest), latest.year < latestYear && `最近 ${latest.year} 年`].filter(Boolean).join(' · ');
        return (
          <Link prefetch={false} href={`/${bySchool ? 'schools' : 'majors'}/${id}/?year=${year}`}
            className="flex min-h-11 items-center gap-1 font-semibold hover:text-primary sm:gap-2">
            {bySchool ? <SchoolEmblem schoolId={id} badge={latest.schoolBadge} name={name} type={latest.type} size="xs" />
              : <MajorCategoryBadge majorId={id} name={name} category={latest.majorCategory} size="xs" />}
            <span className="min-w-0 text-sm text-balance whitespace-normal">
              {name}
              {caption && <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{caption}</span>}
            </span>
          </Link>
        );
      },
    },
    ...visible.map((year): DataColumn<Entry> => ({
      key: 'y_' + year, header: String(year), align: 'end', width: proportional(1, { minWidth: valueWidth }),
      sortValue: (entry) => metricOf(entry.byYear[year], metric),
      renderCell: (entry) => {
        const value = metricOf(entry.byYear[year], metric);
        if (value == null) return <span className="text-muted-foreground">—</span>;
        return (
          <button type="button" aria-haspopup="dialog"
            className={cn('min-h-11 min-w-11 text-right hover:text-primary hover:underline', year === latestYear && 'font-bold',
              metric === 'rate' && getRateTextClass(value))}
            onClick={() => {
              const records = Object.values(entry.byYear);
              const [item] = buildItems(records, year, track, '');
              if (item) setInspection({ item: { ...item, history: records.map(historyPoint) }, open: true });
            }}>
            {metric === 'rate' ? formatPercent(value) : formatNumber(value)}
            <span className="sr-only">，{entry.name} {year} 年招生详情</span>
          </button>
        );
      },
    })),
  ], [visible, metric, latestYear, bySchool, nameWidth, valueWidth, track]);
  // 首次测宽前不创建临时单列，避免随即重建整张表和所有单元格。
  if (!width) return <div ref={root} className="min-w-0" />;
  return (
    <div ref={root} className="min-w-0 max-sm:[&_td]:px-2">
      {last > 0 && (
        <nav aria-label="对比年份范围" className="flex items-center justify-between gap-2 py-1">
          <Button size="sm" variant="ghost" className="max-sm:px-1" disabled={!start} onClick={() => setFromYear(years[newer])}>
            <ChevronLeft aria-hidden />较新年份
          </Button>
          <span role="status" className="tnum text-sm font-medium whitespace-nowrap max-[360px]:text-xs">
            {visible.length > 1 && visible.at(-1) + '–'}{visible[0]} 年
          </span>
          <Button size="sm" variant="ghost" className="max-sm:px-1" disabled={start === last} onClick={() => setFromYear(years[older])}>
            较早年份<ChevronRight aria-hidden />
          </Button>
        </nav>
      )}
      {inspection && (
        <PlanDetail open={inspection.open} item={inspection.item} mode={bySchool ? 'school' : 'major'} track={track}
          trackShort={track === 'all' ? '全部' : '普通'} close={() => setInspection({ ...inspection, open: false })} />
      )}
      <DataTable key={metric + start} label={bySchool ? '各招生院校历年数据' : '各本科专业历年数据'} idKey="id" columns={columns} data={rows} />
    </div>
  );
}
