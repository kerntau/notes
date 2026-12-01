'use client';

// 计划 × 报名 × 计划/报名比紧凑指标块：桌面端靠右纵排，移动端通栏圆角三格。

import { useI18n } from '@/lib/i18n';
import { getRateVisual } from '@/lib/zsb/metrics';
import { Progress } from './progress';
import { Tooltip } from './tooltip';
import { cn } from './cn';

export function PlanMetric({
  plan,
  planLabel,
  applicants,
  ratePct,
  subText,
  hideRateReason,
  rateScopeNote,
}: {
  plan: number | null | undefined;
  planLabel: string;
  applicants?: number | null;
  ratePct?: number | null;
  subText?: string | null;
  hideRateReason?: string | null;
  rateScopeNote?: string | null;
}) {
  const { t, fmt, locale, isEn } = useI18n();
  const rv = getRateVisual(ratePct, locale);
  const pctWidth = ratePct != null ? Math.min(100, Math.max(6, Math.round(ratePct))) : 0;
  const showDemand = !hideRateReason && applicants != null;
  const tooltipText = [rv.hint, rateScopeNote].filter(Boolean).join(isEn ? '; ' : '；');

  return (
    <div className="tnum shrink-0 sm:min-w-[180px] sm:w-auto">
      <div className="grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-surface)]/75 py-2 text-center sm:hidden">
        <div className="px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">{planLabel}</p>
          <p className="mt-0.5 text-base font-semibold text-[var(--c-fg)]">{fmt(plan)}</p>
        </div>
        <div className="px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">
            {hideRateReason ? t('报名口径', 'Track Scope') : t('普通报名', 'Applicants')}
          </p>
          <p className="mt-0.5 text-base font-semibold text-[var(--c-fg)]">
            {showDemand ? fmt(applicants) : '—'}
          </p>
        </div>
        <div className="px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">{t('计划/报名', 'Quota/App')}</p>
          <p className={cn('mt-0.5 text-base font-semibold', showDemand ? rv.textClass : 'text-[var(--c-muted-fg)]')}>
            {showDemand && ratePct != null ? `${ratePct}%` : '—'}
          </p>
        </div>
      </div>

      <div className="hidden sm:flex sm:flex-col sm:items-end">
        <div className="flex items-baseline gap-1">
          <span className="text-lg font-semibold leading-tight text-[var(--c-fg)]">{fmt(plan)}</span>
          <span className="text-xs text-[var(--c-muted-fg)]">{t('人', 'seats')}</span>
        </div>
        <p className="text-xs text-[var(--c-muted-fg)]">{subText ?? planLabel}</p>

        {hideRateReason ? (
          <Tooltip
            content={t(
              '全省网报人数按普通考生分专业统计，专项/退役/技能赛道无对应分专业网报明细，不混算报录比',
              'Provincial online applicant counts are reported for the Regular track only; Special, Veteran, and Skills tracks have no per-major applicant breakdown.',
            )}
          >
            <p className="mt-2 cursor-help text-right text-xs text-[var(--c-muted-fg)]">{hideRateReason}</p>
          </Tooltip>
        ) : showDemand ? (
          <Tooltip content={tooltipText}>
            <div className="mt-2 w-full cursor-help space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--c-muted-fg)]">{t(`报名 ${fmt(applicants)}`, `${fmt(applicants)} apps`)}</span>
                <span className={cn('font-semibold', rv.textClass)}>
                  {ratePct != null ? `${ratePct}%` : '—'}
                  {ratePct != null && ratePct >= 100 && (
                    <span className="ml-1 font-normal">{t('足额', 'Surplus')}</span>
                  )}
                </span>
              </div>
              <Progress
                percent={pctWidth}
                stroke={rv.stroke}
                trackColor="var(--c-surface)"
                height={5}
                aria-label={t('计划与报名比例', 'Quota to applicant ratio')}
              />
            </div>
          </Tooltip>
        ) : (
          <p className="mt-2 text-xs text-[var(--c-muted-fg)]">{t('报名未公布', 'Apps N/A')}</p>
        )}
      </div>
    </div>
  );
}
