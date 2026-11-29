// 全站统一关键指标卡原语：surface / bordered / glass 三种语义表面，保证桌面与移动端字号、边距一致。

import { cn } from './cn';

export function StatTile({
  label,
  value,
  sub,
  extra,
  variant = 'surface',
  valueClassName,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  extra?: React.ReactNode;
  variant?: 'surface' | 'bordered' | 'glass';
  valueClassName?: string;
  className?: string;
}) {
  const isGlass = variant === 'glass';
  return (
    <div
      className={cn(
        '@container tnum rounded-md px-3 py-2.5 sm:px-4 sm:py-3',
        variant === 'surface' && 'bg-[var(--c-bg)]',
        variant === 'bordered' && 'border border-[var(--c-border)] bg-[var(--c-bg)]',
        isGlass && 'border border-white/15 bg-white/10 backdrop-blur-sm',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between gap-2 text-xs',
          isGlass ? 'text-white/75' : 'text-[var(--c-muted-fg)]',
        )}
      >
        <span className="truncate">{label}</span>
        {extra && <span className="hidden shrink-0 @[180px]:inline">{extra}</span>}
      </div>
      <div
        className={cn(
          'mt-1 font-mono text-base font-bold tracking-tight @[200px]:text-lg',
          isGlass ? 'text-white' : 'text-[var(--c-fg)]',
          valueClassName,
        )}
      >
        {value}
      </div>
      {sub && (
        <p className={cn('mt-0.5 text-xs', isGlass ? 'text-white/70' : 'text-[var(--c-fg-sub)]')}>
          {sub}
        </p>
      )}
    </div>
  );
}
