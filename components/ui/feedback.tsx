'use client';

import { Inbox } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Banner } from './banner';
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
    <div className={cn('civic-card flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--c-surface)] text-[var(--c-muted-fg)]">
        <Inbox size={22} strokeWidth={1.75} aria-hidden />
      </div>
      <p className="mt-3.5 text-base font-semibold text-[var(--c-fg)]">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-[56ch] text-sm leading-relaxed text-[var(--c-muted-fg)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  action,
  className,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <Banner
      type="danger"
      title={title ?? t('数据加载失败', 'Failed to load data')}
      description={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{message}</span>
          {action}
        </div>
      }
      className={className}
    />
  );
}
