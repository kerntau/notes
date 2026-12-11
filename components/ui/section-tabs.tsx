'use client';

import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

export type SectionTabItem<K extends string = string> = {
  key: K;
  label: string;
  mobileLabel?: string;
  count?: number;
};

/**
 * 全站统一分段切换栏：
 * 取代 AntD Tabs 默认的底部横线与移动端灰色渐隐截断，
 * 桌面端呈现浅灰轨道 + 纯白浮起胶囊，移动端完整折行展示短标签，零裁切。
 */
export function SectionTabs<K extends string>({
  items,
  activeKey,
  onChange,
  extra,
  ariaLabel = '内容分区切换',
  className,
}: {
  items: readonly SectionTabItem<K>[];
  activeKey: K;
  onChange: (key: K) => void;
  extra?: ReactNode;
  ariaLabel?: string;
  className?: string;
}) {
  const mobileBasis =
    items.length === 2 || items.length === 4
      ? 'basis-[calc(50%-4px)]'
      : 'basis-[calc(33.333%-4px)]';

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex w-full flex-wrap items-center gap-1 rounded-lg border border-[var(--c-border)] bg-[var(--c-surface)]/85 p-1 sm:w-auto"
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          const shortLabel = item.mobileLabel ?? item.label;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.key)}
              className={cn(
                'flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs transition-all duration-150 sm:flex-none sm:basis-auto sm:px-3.5 sm:text-sm',
                mobileBasis,
                active
                  ? 'bg-[var(--c-card)] font-semibold text-[var(--c-accent)] shadow-xs'
                  : 'font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
              )}
            >
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={cn(
                    'tnum font-mono text-xs',
                    active ? 'text-[var(--c-accent)]/80' : 'text-[var(--c-muted-fg)]',
                  )}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {extra && <div className="hidden shrink-0 items-center sm:flex">{extra}</div>}
    </div>
  );
}
