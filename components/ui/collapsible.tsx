'use client';

// 基于 @base-ui/react/collapsible 封装的折叠面板原语：支持轻内联折叠（inline）与卡片分组折叠（card）。

import type { ReactNode } from 'react';
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn';

export function CollapsibleItem({
  header,
  children,
  defaultOpen = false,
  keepMounted = false,
  variant = 'card',
  className,
  contentClassName,
}: {
  header: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  keepMounted?: boolean;
  variant?: 'inline' | 'card';
  className?: string;
  contentClassName?: string;
}) {
  const isInline = variant === 'inline';

  return (
    <BaseCollapsible.Root defaultOpen={defaultOpen} className={cn('w-full', className)}>
      <BaseCollapsible.Trigger
        className={cn(
          'group flex w-full cursor-pointer items-center justify-between gap-2.5 text-left outline-none transition-colors',
          isInline
            ? 'rounded-sm py-1 text-sm hover:opacity-85'
            : 'px-4 py-3.5 hover:bg-[var(--c-surface)]/55 sm:px-5',
        )}
      >
        <span className="min-w-0 flex-1">{header}</span>
        <ChevronRight
          size={isInline ? 14 : 16}
          strokeWidth={2}
          aria-hidden
          className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-data-[panel-open]:rotate-90"
        />
      </BaseCollapsible.Trigger>
      <BaseCollapsible.Panel
        keepMounted={keepMounted}
        className={cn(
          'overflow-hidden',
          isInline ? 'pt-2' : 'border-t border-[var(--c-border)] bg-[var(--c-bg)]/50 px-4 py-3.5 sm:px-5',
          contentClassName,
        )}
      >
        {children}
      </BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  );
}

export function CollapsibleGroup({
  items,
  defaultOpenKeys = [],
  keepMounted = false,
  className,
}: {
  items: { key: string; header: ReactNode; content: ReactNode }[];
  defaultOpenKeys?: string[];
  keepMounted?: boolean;
  className?: string;
}) {
  const openSet = new Set(defaultOpenKeys);

  return (
    <div className={cn('divide-y divide-[var(--c-border)]', className)}>
      {items.map((item) => (
        <CollapsibleItem
          key={item.key}
          header={item.header}
          defaultOpen={openSet.has(item.key)}
          keepMounted={keepMounted}
          variant="card"
        >
          {item.content}
        </CollapsibleItem>
      ))}
    </div>
  );
}
