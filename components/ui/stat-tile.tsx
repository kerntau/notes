// 全站统一关键指标原语：采用现代数据编辑通栏/竖线分区，去 glass 模糊与多余圆角大卡。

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
        '@container tnum rounded-sm px-3.5 py-3 sm:px-4 sm:py-3.5',
        variant === 'surface' && 'bg-[var(--c-surface)]',
        variant === 'bordered' && 'border border-[var(--c-border)] bg-[var(--c-card)]',
        variant === 'plain' && 'border-l-2 border-[var(--c-border-strong)] bg-transparent pl-3.5 pr-2 py-1',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--c-muted-fg)]">
        <span className="truncate">{label}</span>
        {extra && <span className="hidden shrink-0 @[180px]:inline">{extra}</span>}
      </div>
      <div
        className={cn(
          'mt-1.5 text-lg font-semibold leading-tight text-[var(--c-fg)] @[190px]:text-xl',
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
