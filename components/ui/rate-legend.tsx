'use client';

// 全站统一计划/报名比色阶图例条：三阶克制色点 + 清晰文字。

import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export function RateLegend({ className }: { className?: string }) {
  const { t, isEn } = useI18n();
  const items = isEn
    ? [
        { label: '<30% Competitive', dotClass: 'bg-[var(--c-amber)]' },
        { label: '30–65% Moderate', dotClass: 'bg-[var(--c-accent)]' },
        { label: '≥65% Relaxed (≥100% Surplus)', dotClass: 'bg-[var(--c-emerald)]' },
      ]
    : [
        { label: '<30% 激烈', dotClass: 'bg-[var(--c-amber)]' },
        { label: '30–65% 适中', dotClass: 'bg-[var(--c-accent)]' },
        { label: '≥65% 宽松（≥100% 报名不足计划）', dotClass: 'bg-[var(--c-emerald)]' },
      ];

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
