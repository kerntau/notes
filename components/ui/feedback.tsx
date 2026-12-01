'use client';

import { Banner, Empty } from '@douyinfe/semi-ui';
import { Inbox } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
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
    <div className={cn('semi-card px-6 py-12 text-center', className)}>
      <Empty
        image={
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--c-surface)] text-[var(--c-muted-fg)]">
            <Inbox size={22} strokeWidth={1.75} aria-hidden />
          </div>
        }
        title={<span className="text-base font-semibold text-[var(--c-fg)]">{title}</span>}
        description={
          description ? (
            <span className="mx-auto block max-w-[56ch] text-sm leading-relaxed text-[var(--c-muted-fg)]">
              {description}
            </span>
          ) : undefined
        }
      >
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </Empty>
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
      fullMode={false}
      bordered
      closeIcon={null}
      title={title ?? t('数据加载失败', 'Failed to load data')}
      description={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{message}</span>
          {action}
        </div>
      }
      className={cn('rounded-lg', className)}
    />
  );
}
