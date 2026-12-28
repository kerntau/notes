'use client';

import { useState } from 'react';
import { historyPlanOf, TRACKS, type PlanHistoryPoint, type Track } from '@/lib/zsb/query';
import { formatNumber as fmt, formatPercent, getRateTextClass, percentOf } from '@/lib/zsb/metrics';
import { cn } from './cn';
import { Details } from './details';
import { SectionTabs } from './section-tabs';

type HistoryMode = 'total' | Exclude<Track, 'all'>;
type Metric = Exclude<keyof PlanHistoryPoint, 'year'> | 'rate';
type Group = 'regular' | 'plans' | 'admission';
type Column = { key: Metric; label: string };

const COLUMNS: Record<Group, Column[]> = {
  regular: [
    { key: 'regular', label: '普通计划' }, { key: 'applicants', label: '普通报名' }, { key: 'rate', label: '计划报名比' },
  ],
  plans: [
    { key: 'total', label: '总计' }, { key: 'regular', label: '普通' }, { key: 'special', label: '专项' },
    { key: 'veteran', label: '退役' }, { key: 'skill', label: '技能' },
  ],
  admission: [{ key: 'admitted', label: '公示录取人数' }, { key: 'minScore', label: '普通最低分' }],
};

function metricValue(key: Metric, point: PlanHistoryPoint) {
  if (key === 'rate') return percentOf(point.regular, point.applicants);
  if (key === 'skill' || key === 'special') return historyPlanOf(point, key);
  return point[key];
}

function HistoryTable({ history, activeYear, mode }: { history: PlanHistoryPoint[]; activeYear: number; mode: HistoryMode }) {
  // 当前年度已在摘要和考试要求中列出。只有其他年度或其他考生类别有补充数据时才提供切换。
  const inSummary = mode === 'regular' || mode === 'total';
  const registrations = history.some((pt) => pt.applicants != null)
    && history.some((pt) => (!inSummary || pt.year !== activeYear) && (pt.regular != null || pt.applicants != null));
  const admissions = history.some((pt) =>
    (pt.admitted != null && pt.year !== activeYear) || (pt.minScore != null && (!inSummary || pt.year !== activeYear)));
  const groups = [
    { key: 'regular', label: '计划与报名', enabled: registrations },
    { key: 'plans', label: '分类计划', enabled: true },
    { key: 'admission', label: '录取', enabled: admissions },
  ] as const;
  const available = groups.filter((group) => group.enabled);
  const [view, setView] = useState<Group>(mode === 'regular' ? 'regular' : 'plans');
  const active = available.find((group) => group.key === view) ?? available[0];
  const columns = COLUMNS[active.key].filter(({ key }) => history.some((pt) => metricValue(key, pt) != null));
  const points = history.filter((pt) => columns.some(({ key }) => metricValue(key, pt) != null));
  const table = points.length === 1 ? (
    <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3 text-sm">
      <div className="font-medium text-foreground"><dt className="sr-only">年份</dt><dd>{points[0].year} 年</dd></div>
      {columns.map(({ key, label }) => {
        const value = metricValue(key, points[0]);
        return (
          <div key={key} className="inline-flex gap-1">
            <dt>{label}</dt>
            <dd className="font-medium text-foreground">
              {key === 'rate' ? formatPercent(value) : fmt(value) + (key === 'minScore' ? ' 分' : ' 人')}
            </dd>
          </div>
        );
      })}
    </dl>
  ) : (
    <table className="w-full text-right text-caption sm:text-sm">
      <caption className="sr-only">历年{active.label}，仅列有记录的年份，人数单位为人，横线表示没有数据</caption>
      <thead className="text-xs text-muted-foreground sm:text-caption">
        <tr>
          <th className="sticky top-0 bg-card py-2 text-left font-medium" scope="col">年份</th>
          {columns.map(({ key, label }) => (
            <th key={key} className="sticky top-0 bg-card py-2 pl-1 font-medium" scope="col">{label}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {points.reverse().map((pt) => (
          <tr key={pt.year}>
            <th scope="row" aria-current={pt.year === activeYear ? 'date' : undefined}
              className="py-2.5 text-left font-medium text-muted-foreground aria-[current=date]:font-bold aria-[current=date]:text-primary">
              {pt.year}
            </th>
            {columns.map(({ key }) => {
              const value = metricValue(key, pt);
              return (
                <td key={key} className={cn('py-2.5 pl-1 whitespace-nowrap', value == null ? 'text-muted-foreground'
                  : key === 'rate' ? getRateTextClass(value) : 'text-foreground')}>
                  {key === 'rate' ? formatPercent(value) : fmt(value)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return available.length > 1 ? (
    <SectionTabs ariaLabel="历年明细指标" items={available} activeKey={active.key} onChange={setView}
      className="sm:[&_[data-slot=tabs-trigger]]:min-w-11 [&_[data-slot=tabs-trigger]]:px-1">{table}</SectionTabs>
  ) : table;
}

/** 单年数据由当年摘要完整呈现。多年按年份纵向对照，各类指标独立切换。 */
export function PlanHistoryStrip({ history, activeYear, mode = 'total', maxRecent = 5 }: {
  history?: PlanHistoryPoint[];
  activeYear: number;
  mode?: HistoryMode;
  maxRecent?: number;
}) {
  if (!history || history.length < 2) return null;

  const first = history[0].year;
  const last = history[history.length - 1].year;
  const end = Math.min(last, Math.max(activeYear, first + maxRecent - 1));
  const start = Math.max(first, end - maxRecent + 1);
  const recent = Array.from({ length: end - start + 1 }, (_, index) => {
    const year = start + index;
    return history.find((point) => point.year === year) ?? { year, total: null, regular: null } as PlanHistoryPoint;
  });
  const label = mode === 'total' ? '总' : TRACKS.find((item) => item.value === mode)?.short;
  const valOf = (pt: PlanHistoryPoint) => historyPlanOf(pt, mode === 'total' ? 'all' : mode);
  const anyApplicants = mode === 'regular' && recent.some((pt) => pt.applicants != null);
  const maxVal = Math.max(1, ...recent.map((pt) => Math.max(valOf(pt) ?? 0, anyApplicants ? pt.applicants ?? 0 : 0)));
  const barHeight = (value?: number | null) => value && value > 0 ? Math.max(1, Math.round(44 * value / maxVal)) : 0;
  const heading = `${label}计划`;
  const hasTrend = recent.filter((pt) => valOf(pt) != null || (anyApplicants && pt.applicants != null)).length > 1;

  return (
    <section className="tnum min-w-0 space-y-2 border-t border-border pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h4 className="text-base font-bold text-foreground">历年招生</h4>
        <span className="text-caption text-muted-foreground">{first}–{last} 年 · 共 {history.length} 年</span>
      </div>
      {hasTrend && (
        <table className="w-full table-fixed text-center text-xs leading-6">
          <caption className="sr-only">{heading}{anyApplicants && '与普通报名'}人数变化</caption>
          <thead>
            <tr>
              <th className="w-14 text-left font-normal text-muted-foreground" scope="col">年份</th>
              {recent.map(({ year }) => (
                <th scope="col" key={year} aria-current={year === activeYear ? 'date' : undefined}
                  className={cn('font-medium text-muted-foreground', year === activeYear && 'font-bold text-primary')}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr aria-hidden>
              <td />
              {recent.map((pt) => (
                <td key={pt.year}>
                  <div className="flex h-12 items-end justify-center gap-0.5 border-b border-border">
                    <span className="w-2.5 rounded-t-sm bg-primary" style={{ height: barHeight(valOf(pt)) }} />
                    {anyApplicants && <span className="w-2.5 rounded-t-sm bg-[var(--c-amber)]" style={{ height: barHeight(pt.applicants) }} />}
                  </div>
                </td>
              ))}
            </tr>
            <tr className="font-semibold text-primary">
              <th className="text-left font-medium" scope="row">{heading}</th>
              {recent.map((pt) => <td key={pt.year}>{fmt(valOf(pt))}</td>)}
            </tr>
            {anyApplicants && (
              <tr className="text-[var(--c-warn-fg)]">
                <th className="text-left font-normal" scope="row">普通报名</th>
                {recent.map((pt) => <td key={pt.year}>{fmt(pt.applicants)}</td>)}
              </tr>
            )}
          </tbody>
        </table>
      )}
      <Details inline trigger={<span className="text-primary">逐年明细</span>}>
        <HistoryTable history={history} activeYear={activeYear} mode={mode} />
      </Details>
    </section>
  );
}
