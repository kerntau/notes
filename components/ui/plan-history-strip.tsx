'use client';

// 「院校 × 专业」历年计划与报名人数走势条：默认呈现近 5 年「招/报」双指标与增减趋势，支持展开 2016—2026 完整历年表。

import type { PlanHistoryPoint } from '@/lib/zsb/query';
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

  const idxActive = history.findIndex((h) => h.year === activeYear);
  const curPt = idxActive >= 0 ? history[idxActive] : history[history.length - 1];
  const prevPt = idxActive > 0 ? history[idxActive - 1] : null;
  const curVal = curPt ? valOf(curPt) : null;
  const prevVal = prevPt ? valOf(prevPt) : null;
  const delta = curVal !== null && prevVal !== null ? curVal - prevVal : null;
  const isNewInYear = idxActive === 0 && history.length === 1 && activeYear >= 2022;

  const hasExtraDetail = history.length > 1 || history.some((h) => h.applicants != null || h.admitted != null || h.minScore != null);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-[var(--c-muted-fg)]">历年招/报：</span>
        <div className="flex flex-wrap items-center gap-1">
          {recent.map((pt) => {
            const v = valOf(pt);
            const isCur = pt.year === activeYear;
            const barW = v != null && v > 0 ? Math.max(14, Math.round((v / maxVal) * 100)) : 0;
            const r = ratePct(pt.regular ?? pt.total, pt.applicants);
            return (
              <span
                key={pt.year}
                title={`${pt.year}年 总计划 ${fmt(pt.total)} 人${pt.regular != null ? `（普通 ${fmt(pt.regular)}）` : ''}${pt.applicants != null ? ` · 报名 ${fmt(pt.applicants)} 人` : ''}${r != null ? ` · 计划/报名 ${r}%` : ''}${pt.admitted != null ? ` · 录取 ${fmt(pt.admitted)}` : ''}`}
                className={cn(
                  'tnum relative inline-flex items-center gap-1 overflow-hidden rounded-sm border px-1.5 py-0.5 text-[11px] leading-4',
                  isCur
                    ? 'border-[var(--c-accent)]/35 bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                    : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
                )}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-0 left-0 h-[2px]"
                  style={{
                    width: `${barW}%`,
                    backgroundColor: isCur ? 'var(--c-accent)' : 'rgba(15,23,42,0.18)',
                  }}
                />
                <span className="opacity-70">{String(pt.year).slice(2)}年</span>
                <span>{fmt(v)}</span>
                {pt.applicants != null && (
                  <span className={isCur ? 'opacity-80' : 'text-[var(--c-muted-fg)]'}>
                    /{fmt(pt.applicants)}报
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {isNewInYear ? (
          <span className="rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--c-accent)]">
            {activeYear} 新增
          </span>
        ) : delta !== null ? (
          <span
            className={cn(
              'tnum rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
              delta > 0
                ? 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
                : delta < 0
                  ? 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]'
                  : 'bg-[var(--c-muted)] text-[var(--c-muted-fg)]',
            )}
          >
            {delta > 0 ? `较上年 +${delta}` : delta < 0 ? `较上年 ${delta}` : '与上年持平'}
          </span>
        ) : null}
      </div>

      {hasExtraDetail && (
        <details className="group">
          <summary className="inline-flex items-center gap-1 text-[11px] text-[var(--c-accent)] hover:underline">
            展开完整历年计划与报名明细（{history[0].year}—{history[history.length - 1].year}，共 {history.length} 年）
          </summary>
          <div className="mt-2 overflow-x-auto rounded-md border border-[var(--c-border)] bg-[var(--c-bg)]">
            <table className="w-full min-w-[480px] border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-[var(--c-border)] text-[var(--c-muted-fg)]">
                  <th className="px-2.5 py-1.5 font-medium">年份</th>
                  <th className="px-2.5 py-1.5 font-medium">总计划</th>
                  <th className="px-2.5 py-1.5 font-medium">普通计划</th>
                  <th className="px-2.5 py-1.5 font-medium">报名人数</th>
                  <th className="px-2.5 py-1.5 font-medium">计划/报名比</th>
                  <th className="px-2.5 py-1.5 font-medium">实际录取</th>
                  <th className="px-2.5 py-1.5 font-medium">最低分</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--c-border)] tnum">
                {history.slice().reverse().map((pt) => {
                  const r = ratePct(pt.regular ?? pt.total, pt.applicants);
                  return (
                    <tr
                      key={pt.year}
                      className={pt.year === activeYear ? 'bg-[var(--c-accent-soft)]/50 font-semibold text-[var(--c-fg)]' : 'text-[var(--c-fg-sub)]'}
                    >
                      <td className="px-2.5 py-1.5">{pt.year} 年</td>
                      <td className="px-2.5 py-1.5">{fmt(pt.total)}</td>
                      <td className="px-2.5 py-1.5">{fmt(pt.regular)}</td>
                      <td className="px-2.5 py-1.5 font-medium text-[var(--c-fg)]">{pt.applicants != null ? fmt(pt.applicants) : '未公布'}</td>
                      <td className="px-2.5 py-1.5">
                        {r != null ? (
                          <span className={r < 25 ? 'font-semibold text-[var(--c-amber)]' : r >= 65 ? 'font-semibold text-[var(--c-emerald)]' : 'text-[var(--c-accent)]'}>
                            {r}%
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-2.5 py-1.5">{pt.admitted != null ? fmt(pt.admitted) : '未公布'}</td>
                      <td className="px-2.5 py-1.5">{pt.minScore != null ? `${pt.minScore} 分` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
