'use client';

// 近期招生与报名变化，展开后按年度查看全部指标。

import { Details } from '@/components/ui/details';
import { pixel, proportional } from '@/components/ui/data-table';
import { DataTable, type DataColumn } from './data-table';
import { historyPlanOf, TRACKS, type PlanHistoryPoint, type Track } from '@/lib/zsb/query';
import { formatNumber as fmt, formatPercent, getRateTextClass, percentOf } from '@/lib/zsb/metrics';
import { cn } from './cn';

type HistoryMetric = {
  key: Exclude<keyof PlanHistoryPoint, 'year'> | 'rate';
  label: string;
};

const HISTORY_METRICS: HistoryMetric[] = [
  { key: 'total', label: '总计划' },
  { key: 'regular', label: '普通计划' },
  { key: 'special', label: '专项计划' },
  { key: 'veteran', label: '退役计划' },
  { key: 'skill', label: '技能计划' },
  { key: 'applicants', label: '普通报名' },
  { key: 'rate', label: '计划报名比' },
  { key: 'admitted', label: '公示录取人数' },
  { key: 'minScore', label: '普通最低分' },
];

function metricValue(key: HistoryMetric['key'], point: PlanHistoryPoint) {
  if (key === 'rate') return percentOf(point.regular, point.applicants);
  if (key === 'skill' || key === 'special') return historyPlanOf(point, key);
  return point[key];
}

function renderMetric(key: HistoryMetric['key'], point: PlanHistoryPoint) {
  const value = metricValue(key, point);
  if (value == null) return <span className="text-muted-foreground">—</span>;
  if (key === 'rate') return <span className={cn('font-semibold', getRateTextClass(value))}>{formatPercent(value)}</span>;
  if (key === 'minScore') return <span className="font-semibold text-[var(--c-emerald)]">{value}</span>;
  return <span className={key === 'total' ? 'font-medium text-[var(--c-fg)]' : 'text-[var(--c-fg-sub)]'}>{fmt(value)}</span>;
}

function HistoryTable({ history, activeYear }: { history: PlanHistoryPoint[]; activeYear: number }) {
  const metrics = HISTORY_METRICS.filter(({ key }) => key === 'total' || history.some((point) => metricValue(key, point) != null));
  const columns: DataColumn<HistoryMetric>[] = [
    {
      key: 'label',
      header: '指标',
      width: pixel(116),
      renderCell: ({ label }) => <span className="whitespace-nowrap text-xs font-medium text-[var(--c-muted-fg)]">{label}</span>,
    },
    ...history.slice().reverse().map((point): DataColumn<HistoryMetric> => {
      const active = point.year === activeYear;
      return {
        key: String(point.year),
        header: (
          <span className={cn('rounded-sm px-1 font-mono font-semibold', active && 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]')}>
            {point.year}
          </span>
        ),
        width: proportional(1, { minWidth: 86 }),
        align: 'end',
        renderCell: ({ key }) => (
          <span className={cn('block whitespace-nowrap rounded-sm px-1 py-0.5 font-mono text-xs', active && 'bg-[var(--c-accent-soft)]/60')}>
            {renderMetric(key, point)}
          </span>
        ),
      };
    }),
  ];

  return <DataTable label="历年招录明细" idKey="key" columns={columns} data={metrics} pinFirst />;
}

/** 展示近期招录变化，展开后再构建完整的年度明细表。 */
export function PlanHistoryStrip({
  history,
  activeYear,
  mode = 'total',
  maxRecent = 5,
}: {
  history?: PlanHistoryPoint[];
  activeYear: number;
  mode?: 'total' | Exclude<Track, 'all'>;
  maxRecent?: number;
}) {
  if (!history || history.length === 0) return null;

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
  const hasExtraDetail = history.length > 1 || history.some((h) => h.applicants != null || h.admitted != null || h.minScore != null);
  const heading = `${label}计划`;

  return (
    <div className="tnum space-y-1.5">
      {recent.length > 1 && (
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
      {hasExtraDetail && (
        <Details
          inline
          trigger={
            <span className="text-sm font-medium text-primary">
              历年明细（{history[0].year}—{history[history.length - 1].year} · {history.length} 年）
            </span>
          }
        >
          <HistoryTable history={history} activeYear={activeYear} />
        </Details>
      )}
    </div>
  );
}
