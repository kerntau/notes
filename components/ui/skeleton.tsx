'use client';

// 轻量化骨架屏原语：零第三方依赖，纯 CSS pulse 动画。

import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export function Skeleton({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const widths = ['w-2/5', 'w-full', 'w-11/12', 'w-4/5', 'w-5/6', 'w-3/4'];
  return (
    <div role="status" aria-label={t('加载中', 'Loading')} className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'animate-pulse rounded-sm bg-[var(--c-surface)]',
            i === 0 ? 'h-4' : 'h-3.5',
            widths[i % widths.length],
          )}
        />
      ))}
    </div>
  );
}
