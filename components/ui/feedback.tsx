'use client';

import { Button, Tag } from 'antd';
import { RefreshCw } from 'lucide-react';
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
    <div className={cn('rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-6 py-12 text-center', className)}>
      <div className="mx-auto mb-3.5 flex justify-center" aria-hidden>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="es-bg" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F3F6FA" />
              <stop offset="1" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id="es-fg" x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#64748B" />
              <stop offset="1" stopColor="#334155" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="12" fill="url(#es-bg)" />
          <circle cx="22" cy="22" r="8.5" stroke="url(#es-fg)" strokeWidth="2.6" />
          <path d="M28.5 28.5L35 35" stroke="url(#es-fg)" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-[var(--c-fg)]">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-[420px] text-xs leading-5 text-[var(--c-muted-fg)]">{description}</p>
      )}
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
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden className="shrink-0">
          <defs>
            <linearGradient id="err-bg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFF2F1" />
              <stop offset="1" stopColor="#FCDCD9" />
            </linearGradient>
            <linearGradient id="err-fg" x1="12" y1="10" x2="28" y2="30" gradientUnits="userSpaceOnUse">
              <stop stopColor="#EF5350" />
              <stop offset="1" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="10" fill="url(#err-bg)" />
          <path d="M20 11l10 18a1.6 1.6 0 0 1-1.4 2.4H11.4A1.6 1.6 0 0 1 10 29l10-18Z" fill="url(#err-fg)" />
          <path d="M20 18v5.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="27.2" r="1.3" fill="#fff" />
        </svg>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-[var(--c-fg)]">{title}</p>
          <p className="break-words text-xs leading-5 text-[var(--c-fg-sub)]">{message}</p>
        </div>
      </div>
      <div className="shrink-0">
        {action ?? (
          <Button
            size="small"
            icon={<RefreshCw size={12} aria-hidden />}
            onClick={() => window.location.reload()}
          >
            刷新重试
          </Button>
        )}
      </div>
    </div>
  );
}

/** 口径徽标：任何计划类数字旁边都要有它，写清是哪种统计口径。 */
export function CaliberTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <Tag className={cn('m-0 shrink-0 whitespace-nowrap text-xs', className)}>{children}</Tag>;
}

export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-xs leading-5 text-[var(--c-muted-fg)]', className)}>{children}</p>;
}
