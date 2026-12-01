'use client';

// 基于 @base-ui/react/tabs 封装的政务底线页签组：支持键盘左右切换与受控面板渲染。

import type { ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { cn } from './cn';

export type TabItem = {
  key: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};

export function Tabs({
  items,
  activeKey,
  onChange,
  ariaLabel,
  className,
}: {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <BaseTabs.Root
      value={activeKey}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next);
      }}
      className={cn('w-full', className)}
    >
      <BaseTabs.List
        aria-label={ariaLabel}
        className="scroll-x-thin flex items-center gap-5 border-b border-[var(--c-border)] sm:gap-6"
      >
        {items.map((item) => (
          <BaseTabs.Tab
            key={item.key}
            value={item.key}
            disabled={item.disabled}
            className={cn(
              'relative -mb-px inline-flex min-h-[40px] shrink-0 cursor-pointer items-center whitespace-nowrap border-b-2 border-transparent py-2 text-sm font-medium text-[var(--c-fg-sub)] outline-none transition-colors',
              'hover:text-[var(--c-fg)]',
              'data-[active]:border-[var(--c-navy)] data-[active]:font-semibold data-[active]:text-[var(--c-navy)]',
              'dark:data-[active]:border-[var(--c-accent)] dark:data-[active]:text-[var(--c-accent)]',
              'disabled:pointer-events-none disabled:opacity-45',
            )}
          >
            {item.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
      {items.map((item) => (
        <BaseTabs.Panel key={item.key} value={item.key} className="outline-none">
          {item.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}
