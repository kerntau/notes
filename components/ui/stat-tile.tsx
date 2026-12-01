// 全站统一关键指标原语：无多余彩色装饰条，清晰数据层级与留白。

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
  variant?: 'surface' | 'bordered' | 'plain';
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        '@container tnum rounded-lg px-3.5 py-3 transition-colors sm:px-4 sm:py-3.5',
        variant === 'surface' && 'bg-[var(--c-surface)]/85',
        variant === 'bordered' && 'civic-card',
        variant === 'plain' && 'rounded-none bg-transparent px-3.5 py-3 sm:px-5 sm:py-4',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--c-muted-fg)]">
        <span className="truncate">{label}</span>
        {extra && <span className="hidden shrink-0 @[180px]:inline">{extra}</span>}
      </div>
      <div
        className={cn(
          'mt-1.5 text-lg font-bold leading-tight text-[var(--c-fg)] @[190px]:text-xl',
          valueClassName,
        )}
      >
        {value}
      </div>
      {sub && (
        <p className="mt-1 text-xs leading-5 text-[var(--c-fg-sub)]">
          {sub}
        </p>
      )}
    </div>
  );
}
