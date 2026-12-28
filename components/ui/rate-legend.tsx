'use client';

// 全站统一计划/报名比色阶图例条，复用 lib/zsb/metrics.ts 标准阈值。

import { RATE_LEGEND_ITEMS } from '@/lib/zsb/metrics';
import { cn } from './cn';

export function RateLegend({ className }: { className?: string }) {
  return (
    <div className={cn('tnum flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--c-muted-fg)]', className)}>
      <span className="font-medium text-[var(--c-fg-sub)]">普通计划 / 普通报名</span>
      {RATE_LEGEND_ITEMS.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', item.dotClass)} aria-hidden />
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
