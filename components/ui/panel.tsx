import type { ReactNode } from 'react';
import { cn } from './cn';

/** 数据区块允许标题和工具栏折行，宽表格可贴边显示。 */
export function Panel({
  title,
  extra,
  children,
  compact,
  flush,
  className,
}: {
  title?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  compact?: boolean;
  flush?: boolean;
  className?: string;
}) {
  return (
    <div data-slot="panel" className={cn('min-w-0 rounded-lg border border-border bg-card', className)}>
      {(title || extra) && (
        <div className={cn(
          'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-4 pb-3 sm:pt-5 sm:pb-4',
          compact ? 'px-3' : 'px-4 sm:px-6',
        )}>
          {title && (
            <div className="min-w-0 text-md font-bold text-[var(--c-fg)] sm:text-title" role="heading" aria-level={2}>
              {title}
            </div>
          )}
          {extra && <div className="min-w-0 max-w-full">{extra}</div>}
        </div>
      )}
      <div className={cn('min-w-0', !flush && (compact ? 'p-3' : 'p-4 sm:p-6'), !flush && (title || extra) && 'pt-0 sm:pt-0')}>
        {children}
      </div>
    </div>
  );
}
