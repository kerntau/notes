'use client';

// 政务状态微标与计数角标原语：4px 精密小圆角，低饱和软底语义配色。

import type { ReactNode } from 'react';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'navy' | 'accent' | 'emerald' | 'amber' | 'gold' | 'danger';

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
  navy: 'bg-[var(--c-navy)] text-white',
  accent: 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]',
  emerald: 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]',
  amber: 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
  gold: 'bg-[var(--c-gold-soft)] text-[var(--c-amber)]',
  danger: 'bg-[var(--c-danger-soft)] text-[var(--c-danger)]',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium leading-snug',
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** 附着于按钮右上角的计数徽章（替代 Semi Badge count）。 */
export function CountBadge({
  count,
  children,
  className,
}: {
  count?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn('relative inline-flex', className)}>
      {children}
      {typeof count === 'number' && count > 0 && (
        <span className="tnum pointer-events-none absolute -top-1.5 -right-1.5 inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[var(--c-navy)] px-1.5 py-0.5 text-xs font-semibold leading-none text-white ring-2 ring-[var(--c-card)] dark:bg-[var(--c-accent)]">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </span>
  );
}
