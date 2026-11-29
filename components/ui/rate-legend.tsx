'use client';

// 全站统一计划/报名比色阶图例条，复用 lib/zsb/metrics.ts 标准阈值。

import { useI18n } from '@/lib/i18n';
import { getRateLegendItems } from '@/lib/zsb/metrics';
import { cn } from './cn';

export function RateLegend({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const items = getRateLegendItems(locale);

  return (
    <div className={cn('tnum flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--c-muted-fg)]', className)}>
      <span className="font-medium text-[var(--c-fg-sub)]">{t('计划/报名比色阶：', 'Quota/Applicant Ratio:')}</span>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', item.dotClass)} aria-hidden />
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
