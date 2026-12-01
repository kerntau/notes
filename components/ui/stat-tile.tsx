// 全站统一关键指标原语：Semi 现代柔和圆角卡片与柔灰填充块。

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
        '@container tnum rounded-lg px-4 py-3.5 transition-colors',
        variant === 'surface' && 'bg-[var(--c-surface)]/85',
        variant === 'bordered' && 'semi-card',
        variant === 'plain' && 'rounded-none border-l-2 border-[var(--c-accent)]/50 bg-transparent pl-3.5 pr-2 py-1',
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
