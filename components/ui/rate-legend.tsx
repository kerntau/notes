'use client';

// 全站统一计划/报名比色阶图例条 + 轻量悬浮提示变体。

import { Info } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from './cn';

function useRateLegendItems() {
  const { isEn } = useI18n();
  return isEn
    ? [
        { label: '<30% Competitive', dotClass: 'bg-[var(--c-amber)]' },
        { label: '30–65% Moderate', dotClass: 'bg-[var(--c-accent)]' },
        { label: '≥65% Relaxed (≥100% Surplus)', dotClass: 'bg-[var(--c-emerald)]' },
      ]
    : [
        { label: '<30% 竞争激烈', dotClass: 'bg-[var(--c-amber)]' },
        { label: '30–65% 适中', dotClass: 'bg-[var(--c-accent)]' },
        { label: '≥65% 宽松（≥100% 报名不足计划）', dotClass: 'bg-[var(--c-emerald)]' },
      ];
}

export function RateLegend({ className }: { className?: string }) {
  const { t } = useI18n();
  const items = useRateLegendItems();

  return (
    <div className={cn('tnum flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--c-muted-fg)]', className)}>
      <span className="font-medium text-[var(--c-fg-sub)]">{t('计划/报名比：', 'Quota/App Ratio:')}</span>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', item.dotClass)} aria-hidden />
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}

/** 轻量悬浮色阶提示：替代整行灰底图例条，不侵占列表与表格版面。 */
export function RateLegendTip({ label, className }: { label?: string; className?: string }) {
  const { t } = useI18n();
  const items = useRateLegendItems();
  const tipContent = (
    <div className="tnum space-y-1.5 py-0.5">
      <p className="font-semibold">{t('计划 / 报名比色阶', 'Quota / App Ratio Scale')}</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full ring-1 ring-white/40', item.dotClass)} aria-hidden />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Tooltip content={tipContent} side="top">
      <button
        type="button"
        aria-label={t('查看计划/报名比色阶说明', 'View quota/app ratio color legend')}
        className={cn(
          'inline-flex cursor-help items-center gap-1 text-xs text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]',
          className,
        )}
      >
        <Info size={13} strokeWidth={1.85} aria-hidden />
        {label ? <span>{label}</span> : null}
      </button>
    </Tooltip>
  );
}
