'use client';

// 「院校 × 专业」历年计划、报名人数与最低分走势条 + 横向历年明细矩阵。

import { Collapse, Tag } from 'antd';
import type { PlanHistoryPoint } from '@/lib/zsb/query';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { cn } from './cn';

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

function ratePct(plan: number | null | undefined, app: number | null | undefined): number | null {
  if (!plan || plan <= 0 || !app || app <= 0) return null;
  return Math.round((plan / app) * 1000) / 10;
}

export function PlanHistoryStrip({
  history,
  activeYear,
  mode = 'total',
  maxRecent = 5,
}: {
  history?: PlanHistoryPoint[];
  activeYear: number;
  mode?: 'total' | 'regular';
  maxRecent?: number;
}) {
  if (!history || history.length === 0) return null;

  const recent = history.slice(-maxRecent);
  const valOf = (pt: PlanHistoryPoint) => (mode === 'regular' ? (pt.regular ?? pt.total) : (pt.total ?? pt.regular));
  const maxVal = Math.max(1, ...recent.map((pt) => valOf(pt) ?? 0));
  const anyApplicants = recent.some((pt) => pt.applicants != null);

  const idxActive = history.findIndex((h) => h.year === activeYear);
  const curPt = idxActive >= 0 ? history[idxActive] : history[history.length - 1];
  const prevPt = idxActive > 0 ? history[idxActive - 1] : null;
  const curVal = curPt ? valOf(curPt) : null;
  const prevVal = prevPt ? valOf(prevPt) : null;
  const delta = curVal !== null && prevVal !== null ? curVal - prevVal : null;
  const isNewInYear = idxActive === 0 && history.length === 1 && activeYear >= 2022;

  const hasExtraDetail = history.length > 1 || history.some((h) => h.applicants != null || h.admitted != null || h.minScore != null);

  const orderedYears = history.slice().reverse();
  const dash = <span className="text-[var(--c-border-strong)]">—</span>;

  const hasRegular = orderedYears.some((pt) => pt.regular != null);
  const hasApplicants = orderedYears.some((pt) => pt.applicants != null);
  const hasAdmitted = orderedYears.some((pt) => pt.admitted != null);
  const hasMinScore = orderedYears.some((pt) => pt.minScore != null);

  const metricRows: {
    key: string;
    label: string;
    render: (pt: PlanHistoryPoint) => React.ReactNode;
  }[] = [
    {
      key: 'total',
      label: '总计划',
      render: (pt) => (pt.total != null ? <span className="font-mono font-medium text-[var(--c-fg)]">{fmt(pt.total)}</span> : dash),
    },
    ...(hasRegular
      ? [{
          key: 'regular',
          label: '普通计划',
          render: (pt: PlanHistoryPoint) => (pt.regular != null ? <span className="font-mono text-[var(--c-fg-sub)]">{fmt(pt.regular)}</span> : dash),
        }]
      : []),
    ...(hasApplicants
      ? [
          {
            key: 'applicants',
            label: '报名人数',
            render: (pt: PlanHistoryPoint) => (pt.applicants != null ? <span className="font-mono text-[var(--c-fg-sub)]">{fmt(pt.applicants)}</span> : dash),
          },
          {
            key: 'rate',
            label: '计划/报名',
            render: (pt: PlanHistoryPoint) => {
              const r = ratePct(pt.regular ?? pt.total, pt.applicants);
              return r != null ? (
                <span className={cn('font-mono font-semibold', getRateTextClass(r))}>{r}%</span>
              ) : (
                dash
              );
            },
          },
        ]
      : []),
    ...(hasAdmitted
      ? [{
          key: 'admitted',
          label: '实录人数',
          render: (pt: PlanHistoryPoint) => (pt.admitted != null ? <span className="font-mono text-[var(--c-fg-sub)]">{fmt(pt.admitted)}</span> : dash),
        }]
      : []),
    ...(hasMinScore
      ? [{
          key: 'minScore',
          label: '最低分',
          render: (pt: PlanHistoryPoint) => (pt.minScore != null ? <span className="font-mono font-semibold text-[var(--c-emerald)]">{pt.minScore}</span> : dash),
        }]
      : []),
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--c-muted-fg)]">
          {anyApplicants ? '历年(计划/报)：' : '历年计划：'}
        </span>
        {recent.map((pt) => {
          const v = valOf(pt);
          const isCur = pt.year === activeYear;
          const barW = v != null && v > 0 ? Math.max(14, Math.round((v / maxVal) * 100)) : 0;
          const r = ratePct(pt.regular ?? pt.total, pt.applicants);
          return (
            <span
              key={pt.year}
              title={`${pt.year}年 总计划 ${fmt(pt.total)} 人${pt.regular != null ? `（普通 ${fmt(pt.regular)}）` : ''}${pt.applicants != null ? ` · 报名 ${fmt(pt.applicants)} 人` : ''}${r != null ? ` · 计划/报名 ${r}%` : ''}${pt.minScore != null ? ` · 最低分 ${pt.minScore}` : ''}`}
              className={cn(
                'tnum relative inline-flex items-center gap-1 overflow-hidden rounded-sm border px-2 py-0.5 text-xs leading-5',
                isCur
                  ? 'border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
              )}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-0 h-[2px]"
                style={{
                  width: `${barW}%`,
                  backgroundColor: isCur ? 'var(--c-accent)' : 'var(--c-border-strong)',
                }}
              />
              <span className="font-mono opacity-65">&apos;{String(pt.year).slice(2)}</span>
              <span>{fmt(v)}</span>
              {pt.applicants != null && (
                <span className={isCur ? 'opacity-75' : 'text-[var(--c-muted-fg)]'}>
                  /{fmt(pt.applicants)}
                </span>
              )}
            </span>
          );
        })}

        {isNewInYear ? (
          <Tag color="blue" className="m-0 text-xs">{activeYear} 新增</Tag>
        ) : delta !== null && delta !== 0 ? (
          <Tag color={delta > 0 ? 'green' : 'orange'} className="tnum m-0 font-mono text-xs">
            {delta > 0 ? `+${delta}` : `${delta}`}
          </Tag>
        ) : null}
      </div>

      {hasExtraDetail && (
        <Collapse
          ghost
          size="small"
          destroyOnHidden
          className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
          items={[
            {
              key: 'hist',
              label: (
                <span className="text-xs font-medium text-[var(--c-accent)]">
                  历年明细（{history[0].year}—{history[history.length - 1].year} · {history.length} 年）
                </span>
              ),
              children: (
                <div className="scroll-x-thin inline-block max-w-full overflow-x-auto rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                  <table className="tnum w-auto border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--c-border)] bg-[var(--c-bg)]">
                        <th className="sticky left-0 z-10 bg-[var(--c-bg)] px-3 py-1.5 text-left font-medium whitespace-nowrap text-[var(--c-muted-fg)]">
                          指标
                        </th>
                        {orderedYears.map((pt) => (
                          <th
                            key={pt.year}
                            className={cn(
                              'min-w-[68px] px-3 py-1.5 text-right font-mono font-semibold whitespace-nowrap',
                              pt.year === activeYear
                                ? 'bg-[var(--c-accent-soft)]/70 text-[var(--c-accent)]'
                                : 'text-[var(--c-fg)]',
                            )}
                          >
                            {pt.year}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--c-border)]">
                      {metricRows.map((row) => (
                        <tr key={row.key} className="transition-colors hover:bg-[var(--c-bg)]/60">
                          <th className="sticky left-0 z-10 bg-[var(--c-card)] px-3 py-1 text-left font-medium whitespace-nowrap text-[var(--c-muted-fg)]">
                            {row.label}
                          </th>
                          {orderedYears.map((pt) => (
                            <td
                              key={pt.year}
                              className={cn(
                                'px-3 py-1 text-right whitespace-nowrap',
                                pt.year === activeYear && 'bg-[var(--c-accent-soft)]/30',
                              )}
                            >
                              {row.render(pt)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
