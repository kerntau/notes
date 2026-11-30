'use client';

// 「院校 × 专业」历年计划、报名人数与最低分走势条 + 响应式历年明细表（桌面等宽表、移动 4 栏齐整网格）。

import { Collapse } from 'antd';
import { useI18n } from '@/lib/i18n';
import type { PlanHistoryPoint } from '@/lib/zsb/query';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { cn } from './cn';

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
  const { t, fmt } = useI18n();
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

  const hasExtraDetail =
    history.length > 1 ||
    history.some((h) => h.applicants != null || h.admitted != null || h.minScore != null);

  const rowsDesc = history.slice().reverse();

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--c-muted-fg)]">
          {anyApplicants ? t('历年（计划/报）：', 'History (Quota/Apps):') : t('历年计划：', 'Quota History:')}
        </span>
        {recent.map((pt) => {
          const v = valOf(pt);
          const isCur = pt.year === activeYear;
          const barW = v != null && v > 0 ? Math.max(14, Math.round((v / maxVal) * 100)) : 0;
          const r = ratePct(pt.regular ?? pt.total, pt.applicants);
          return (
            <span
              key={pt.year}
              title={t(
                `${pt.year}年 总计划 ${fmt(pt.total)} 人${pt.regular != null ? `（普通 ${fmt(pt.regular)}）` : ''}${pt.applicants != null ? `，报名 ${fmt(pt.applicants)} 人` : ''}${r != null ? `，计划/报名 ${r}%` : ''}${pt.minScore != null ? `，最低分 ${pt.minScore}` : ''}`,
                `${pt.year}: Total ${fmt(pt.total)}${pt.regular != null ? ` (Reg ${fmt(pt.regular)})` : ''}${pt.applicants != null ? `, Apps ${fmt(pt.applicants)}` : ''}${r != null ? `, Ratio ${r}%` : ''}${pt.minScore != null ? `, Min ${pt.minScore}` : ''}`,
              )}
              className={cn(
                'tnum relative inline-flex items-center gap-1 overflow-hidden rounded-sm border px-2 py-0.5 text-xs leading-5',
                isCur
                  ? 'border-[var(--c-accent)] font-semibold text-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
              )}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] transition-[width] duration-300"
                style={{
                  width: `${barW}%`,
                  backgroundColor: isCur ? 'var(--c-accent)' : 'var(--c-border-strong)',
                }}
              />
              <span className="opacity-70">&apos;{String(pt.year).slice(2)}</span>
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
          <span className="inline-flex items-center rounded-sm border border-[var(--c-accent)]/50 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-accent)]">
            {t(`${activeYear} 新增`, `New in ${activeYear}`)}
          </span>
        ) : delta !== null && delta !== 0 ? (
          <span
            className={cn(
              'tnum inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium leading-4',
              delta > 0
                ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                : 'border-[var(--c-amber)]/50 text-[var(--c-amber)]',
            )}
          >
            {delta > 0 ? `+${delta}` : `${delta}`}
          </span>
        ) : null}
      </div>

      {hasExtraDetail && (
        <Collapse
          ghost
          size="small"
          destroyOnHidden
          className="inline-collapse"
          items={[
            {
              key: 'hist',
              label: (
                <span className="text-xs font-medium text-[var(--c-accent)]">
                  {t(
                    `历年明细（${history[0].year}—${history[history.length - 1].year}，共 ${history.length} 年）`,
                    `Yearly Breakdown (${history[0].year}–${history[history.length - 1].year}, ${history.length} yrs)`,
                  )}
                </span>
              ),
              children: (
                <div className="rounded-sm border border-[var(--c-border)] bg-[var(--c-card)]">
                  {/* 移动端 4 栏严格对齐网格：表头与数据列宽完全同轨，零折行错位 */}
                  <div className="tnum sm:hidden">
                    <div className="grid grid-cols-[46px_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,0.85fr)] items-center border-b border-[var(--c-border-strong)] bg-[var(--c-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--c-fg-sub)]">
                      <span>{t('年份', 'Yr')}</span>
                      <span className="text-right">{t('总/普通', 'Tot/Reg')}</span>
                      <span className="text-right">{t('报名/比', 'App/Pct')}</span>
                      <span className="text-right">{t('实录/分', 'Adm/Min')}</span>
                    </div>
                    <ul className="divide-y divide-[var(--c-border)]">
                      {rowsDesc.map((pt) => {
                        const r = ratePct(pt.regular ?? pt.total, pt.applicants);
                        const isCur = pt.year === activeYear;
                        return (
                          <li
                            key={pt.year}
                            className={cn(
                              'grid grid-cols-[46px_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,0.85fr)] items-center px-2.5 py-2 text-xs leading-tight',
                              isCur && 'bg-[var(--c-accent-soft)]/35',
                            )}
                          >
                            <span className={cn('font-semibold', isCur ? 'text-[var(--c-accent)]' : 'text-[var(--c-fg)]')}>
                              {pt.year}
                            </span>
                            <span className="text-right text-[var(--c-fg)]">
                              <strong className="font-semibold">{fmt(pt.total)}</strong>
                              <span className="text-[var(--c-muted-fg)]">/{fmt(pt.regular)}</span>
                            </span>
                            <span className="text-right">
                              <span className="text-[var(--c-fg-sub)]">
                                {pt.applicants != null ? fmt(pt.applicants) : '—'}
                              </span>
                              {r != null && (
                                <span className={cn('ml-1 font-semibold', getRateTextClass(r))}>{r}%</span>
                              )}
                            </span>
                            <span className="text-right">
                              {pt.minScore != null ? (
                                <strong className="font-semibold text-[var(--c-emerald)]">{pt.minScore}</strong>
                              ) : pt.admitted != null ? (
                                <span className="text-[var(--c-fg-sub)]">{fmt(pt.admitted)}</span>
                              ) : (
                                <span className="text-[var(--c-muted-fg)]">—</span>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* 桌面端 7 栏标准细线表：表头单行固定、数字右对齐齐平 */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="tnum w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[var(--c-border-strong)] bg-[var(--c-surface)] text-xs font-semibold text-[var(--c-fg-sub)]">
                          <th className="whitespace-nowrap px-3 py-2 text-left">{t('年份', 'Year')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('总计划', 'Total')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('普通', 'Regular')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('报名', 'Apps')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('计划/报名', 'Ratio')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('实录', 'Admitted')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right">{t('最低分', 'Min Score')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--c-border)]">
                        {rowsDesc.map((pt) => {
                          const r = ratePct(pt.regular ?? pt.total, pt.applicants);
                          const isCur = pt.year === activeYear;
                          return (
                            <tr
                              key={pt.year}
                              className={cn(
                                'transition-colors hover:bg-[var(--c-bg)]',
                                isCur && 'bg-[var(--c-accent-soft)]/30',
                              )}
                            >
                              <td className={cn('whitespace-nowrap px-3 py-2 font-semibold', isCur ? 'text-[var(--c-accent)]' : 'text-[var(--c-fg)]')}>
                                {pt.year}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-[var(--c-fg)]">{fmt(pt.total)}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-[var(--c-fg-sub)]">{fmt(pt.regular)}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-[var(--c-fg-sub)]">
                                {pt.applicants != null ? fmt(pt.applicants) : '—'}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right">
                                {r != null ? (
                                  <span className={cn('font-semibold', getRateTextClass(r))}>{r}%</span>
                                ) : (
                                  <span className="text-[var(--c-muted-fg)]">—</span>
                                )}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-[var(--c-fg-sub)]">
                                {pt.admitted != null ? fmt(pt.admitted) : '—'}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right">
                                {pt.minScore != null ? (
                                  <span className="font-semibold text-[var(--c-emerald)]">{pt.minScore}</span>
                                ) : (
                                  <span className="text-[var(--c-muted-fg)]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
