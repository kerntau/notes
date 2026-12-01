'use client';

// 基于 @base-ui/react/progress 封装的线性进度条原语：用于公办占比与计划/报名比刻度展示。

import { Progress as BaseProgress } from '@base-ui/react/progress';
import { cn } from './cn';

export function Progress({
  percent,
  stroke = 'var(--c-accent)',
  trackColor = 'var(--c-surface)',
  height = 5,
  className,
  'aria-label': ariaLabel,
}: {
  percent: number;
  stroke?: string;
  trackColor?: string;
  height?: number;
  className?: string;
  'aria-label'?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));

  return (
    <BaseProgress.Root value={clamped} aria-label={ariaLabel} className={cn('w-full', className)}>
      <BaseProgress.Track
        className="relative w-full overflow-hidden rounded-full"
        style={{ height, backgroundColor: trackColor }}
      >
        <BaseProgress.Indicator
          className="h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${clamped}%`, backgroundColor: stroke }}
        />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
