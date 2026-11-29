'use client';

import { Alert, Empty } from 'antd';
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
    <div className={cn('rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-6 py-12 text-center', className)}>
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--c-fg)]">{title}</p>
            {description && (
              <p className="mx-auto max-w-[56ch] text-xs leading-5 text-[var(--c-muted-fg)]">{description}</p>
            )}
          </div>
        }
      >
        {action}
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
    <Alert
      type="error"
      showIcon
      title={title ?? t('数据加载失败', 'Failed to load data')}
      description={message}
      action={action}
      className={className}
    />
  );
}
