'use client';

import Link from 'next/link';
import { Breadcrumb } from 'antd';
import { cn } from './cn';

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  className,
}: {
  title: string;
  description?: string;
  breadcrumb?: { href?: string; label: string }[];
  actions?: React.ReactNode;
  className?: string;
}) {
  const crumbItems = breadcrumb?.length
    ? [
        { title: <Link href="/">首页</Link> },
        ...breadcrumb.map((item) => ({
          title: item.href ? <Link href={item.href}>{item.label}</Link> : item.label,
        })),
      ]
    : undefined;

  return (
    <header className={cn('pb-1', className)}>
      {crumbItems && <Breadcrumb items={crumbItems} className="mb-2" />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">{title}</h1>
          {description && (
            <p className="mt-1.5 max-w-[72ch] text-pretty text-sm leading-6 text-[var(--c-fg-sub)]">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
