'use client';

import { Breadcrumb } from './breadcrumb';
import { cn } from './cn';

/** 展示当前页面在站点中的位置、标题与主要操作。 */
export function PageHeader({
  title,
  description,
  hideDescriptionOnMobile = false,
  breadcrumb,
  actions,
  className,
}: {
  title: string;
  description?: string;
  hideDescriptionOnMobile?: boolean;
  breadcrumb?: { href?: string; label: string }[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('min-w-0', className)}>
      {breadcrumb && breadcrumb.length > 1 && (
        <div className="mb-2"><Breadcrumb items={breadcrumb} /></div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-auto items-center gap-3">
          <div className="min-w-0">
            <h1 className="page-title text-foreground">{title}</h1>
            {description && (
              <p className={cn('mt-1 text-sm leading-6 text-[var(--c-fg-sub)]', hideDescriptionOnMobile && 'hidden sm:block')}>{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
