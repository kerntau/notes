'use client';

// 政务风无头分段控制器（基于 @base-ui/react/tabs）：
// 柔灰轨道 + 白色浮起激活项（藏青/高亮蓝字），三档高度（30 / 34 / 40px），支持窄屏等分铺满。

import type { ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { cn } from './cn';

export type SegmentedOption<T extends string | number> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
};

const HEIGHT_CLASS = {
  small: 'min-h-[32px]',
  middle: 'min-h-[36px]',
  large: 'min-h-[40px]',
} as const;

const ITEM_SIZE_CLASS = {
  small: 'px-2.5 py-1 text-xs',
  middle: 'px-3 py-1 text-xs sm:text-sm',
  large: 'px-3.5 py-1.5 text-sm',
} as const;

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  size = 'middle',
  block = false,
  mobileBlock = false,
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  /** 仅在窄屏（<640px）等分铺满，桌面端保持自然宽度。 */
  mobileBlock?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <BaseTabs.Root
      value={String(value)}
      onValueChange={(next) => {
        const hit = options.find((o) => String(o.value) === String(next));
        if (hit) onChange(hit.value);
      }}
      className={cn(block ? 'block w-full' : mobileBlock ? 'block w-full sm:inline-block sm:w-auto' : 'inline-block', className)}
    >
      <BaseTabs.List
        aria-label={ariaLabel}
        className={cn(
          'items-stretch gap-0.5 rounded-md border border-[var(--c-border)] bg-[var(--c-surface)] p-[3px] max-w-full',
          HEIGHT_CLASS[size],
          block
            ? 'grid w-full grid-flow-col auto-cols-fr'
            : mobileBlock
              ? 'grid w-full grid-flow-col auto-cols-fr sm:inline-flex sm:w-auto'
              : 'inline-flex',
        )}
      >
        {options.map((opt) => (
          <BaseTabs.Tab
            key={String(opt.value)}
            value={String(opt.value)}
            disabled={opt.disabled}
            className={cn(
              'inline-flex h-full min-w-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-sm font-medium text-[var(--c-fg-sub)] outline-none select-none transition-all duration-150',
              'hover:text-[var(--c-fg)]',
              'data-[active]:bg-[var(--c-card)] data-[active]:font-semibold data-[active]:text-[var(--c-navy)] data-[active]:shadow-[var(--shadow-xs)]',
              'dark:data-[active]:text-[var(--c-accent)]',
              'disabled:pointer-events-none disabled:opacity-45',
              ITEM_SIZE_CLASS[size],
              (block || mobileBlock) && 'px-1.5 sm:px-3',
            )}
          >
            <span className="truncate">{opt.label}</span>
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  );
}
