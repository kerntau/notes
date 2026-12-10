'use client';

import { Alert, Empty, Tag } from 'antd';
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
    <Alert
      type="error"
      showIcon
      title={title}
      description={message}
      action={action}
      className={className}
    />
  );
}

/** 口径徽标：任何计划类数字旁边都要有它，写清是哪种统计口径。 */
export function CaliberTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <Tag className={cn('m-0 text-xs', className)}>{children}</Tag>;
}

export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-xs leading-5 text-[var(--c-muted-fg)]', className)}>{children}</p>;
}
