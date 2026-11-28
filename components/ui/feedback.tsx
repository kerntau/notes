import { cn } from './cn';

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-lg border border-dashed border-[var(--c-border-strong)] bg-[var(--c-card)] px-5 py-10 text-center', className)}>
      <p className="text-base font-medium">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-[52ch] text-sm text-[var(--c-muted-fg)]">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = '数据加载失败',
  message,
  action,
  className,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cn('rounded-lg border border-[var(--c-danger)]/30 bg-[var(--c-warn-bg)] px-4 py-3', className)}>
      <p className="text-sm font-semibold text-[var(--c-danger)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--c-warn-fg)]">{message}</p>
      {action && <div className="mt-3 flex items-center gap-2">{action}</div>}
    </div>
  );
}

/** 口径徽标：任何计划类数字旁边都要有它，写清是哪种统计口径。 */
export function CaliberTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-sm bg-[var(--c-muted)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-muted-fg)]', className)}>
      {children}
    </span>
  );
}

export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-xs leading-5 text-[var(--c-muted-fg)]', className)}>{children}</p>;
}
