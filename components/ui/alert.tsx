import type { ReactNode } from 'react';
import { AlertTriangle, CircleCheck, CircleX, Info } from './icons';
import { cn } from './cn';

const kinds = {
  info: [Info, 'bg-accent text-accent-foreground'],
  success: [CircleCheck, 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'],
  warning: [AlertTriangle, 'bg-[var(--c-warn-bg)] text-[var(--c-warn-fg)]'],
  error: [CircleX, 'bg-[var(--c-danger-soft)] text-destructive'],
} as const;

/** 为可恢复的错误和招生口径提示保留可选操作区。 */
export function Alert({ status = 'info', title, description, endContent, children, role, className }: {
  status?: keyof typeof kinds;
  title: ReactNode;
  children?: ReactNode;
  description?: ReactNode;
  endContent?: ReactNode;
  role?: 'alert' | 'status';
  className?: string;
}) {
  const [Icon, tone] = kinds[status];
  return (
    <div data-slot="alert" role={role} className={cn('flex flex-wrap items-start gap-2 rounded-md p-3 text-sm leading-6', tone, className)}>
      <Icon size={18} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 basis-48 break-words">
        <div className="font-medium">{title}</div>
        {description && <div className="mt-0.5 text-[var(--c-fg-sub)]">{description}</div>}
      </div>
      {children && <div className="w-full">{children}</div>}
      {endContent && <div className="flex max-w-full flex-wrap items-center gap-2">{endContent}</div>}
    </div>
  );
}
