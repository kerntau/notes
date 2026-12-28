'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { RefreshCw, Search } from '@/components/ui/icons';
import { cn } from './cn';
import { StatusTag } from './status-tag';

/** 展示查询无结果时的说明和可选操作。 */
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
    <div role="status" className={cn('flex min-w-0 flex-col items-center gap-2 px-4 py-12 text-center text-pretty', className)}>
      <Search size={26} aria-hidden className="mb-1 text-muted-foreground" />
      <h3 className="text-base font-semibold">{title}</h3>
      {description && <p className="max-w-md text-sm leading-6 text-muted-foreground">{description}</p>}
      {action && <div className="mt-2 flex max-w-full flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

/** 数据加载失败时提供错误信息与重试入口。 */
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
      role="alert"
      status="error"
      title={title}
      description={message}
      className={className}
      endContent={
        action ?? (
          <Button onClick={() => window.location.reload()} variant="outline" size="sm">
            <RefreshCw size={12} aria-hidden />刷新重试
          </Button>
        )
      }
    />
  );
}

/** 标明招生计划的统计口径。 */
export function CaliberTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <StatusTag className={cn('shrink-0 whitespace-nowrap text-xs', className)}>{children}</StatusTag>;
}

/** 统计口径、来源等补充说明。 */
export function Note({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-xs leading-5 text-[var(--c-muted-fg)]', className)}>{children}</p>;
}
