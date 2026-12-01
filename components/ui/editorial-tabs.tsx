'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/components/ui/cn';

export type EditorialTabItem = {
  key: string;
  label: string;
};

/** 现代政务横向页签栏：原生水平滚动、藏青/亮蓝下划线激活态，适配桌面与移动端触控。 */
export function EditorialTabs({
  items,
  activeKey,
  onChange,
  extra,
  size = 'default',
  ariaLabel,
  className,
}: {
  items: EditorialTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  extra?: React.ReactNode;
  size?: 'default' | 'small';
  ariaLabel?: string;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = listRef.current;
    const activeEl = wrap?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!wrap || !activeEl) return;
    const wrapRect = wrap.getBoundingClientRect();
    const tabRect = activeEl.getBoundingClientRect();
    if (tabRect.right > wrapRect.right - 8) {
      wrap.scrollBy({ left: tabRect.right - wrapRect.right + 16 });
    } else if (tabRect.left < wrapRect.left + 8) {
      wrap.scrollBy({ left: tabRect.left - wrapRect.left - 16 });
    }
  }, [activeKey]);

  return (
    <div className={cn('relative flex items-center justify-between gap-3 border-b border-[var(--c-border)]', className)}>
      <div className="relative min-w-0 flex-1">
        <div
          ref={listRef}
          role="tablist"
          aria-label={ariaLabel}
          className="scroll-x-thin flex items-center gap-4 pr-6 sm:gap-6 sm:pr-0"
        >
          {items.map((item) => {
            const active = item.key === activeKey;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(item.key)}
                className={cn(
                  'relative -mb-px inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap border-b-2 font-medium transition-colors',
                  size === 'small' ? 'min-h-[38px] py-2 text-xs sm:text-sm' : 'min-h-[40px] py-2 text-sm sm:min-h-[44px] sm:py-2.5 sm:text-base',
                  active
                    ? 'border-[var(--c-navy)] font-semibold text-[var(--c-navy)] dark:border-[var(--c-accent)] dark:text-[var(--c-accent)]'
                    : 'border-transparent text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 right-0 bottom-px w-7 bg-gradient-to-l from-[var(--c-bg)] to-transparent sm:hidden"
        />
      </div>
      {extra && <div className="shrink-0">{extra}</div>}
    </div>
  );
}
