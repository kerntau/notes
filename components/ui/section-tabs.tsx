'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Tabs } from 'radix-ui';
import { cn } from './cn';

export type SectionTabItem<K extends string = string> = {
  key: K;
  label: string;
  mobileLabel?: string;
  count?: number;
};

/** 选中项保持在可视范围内，分区可由键盘、触摸和外部深链共同控制。 */
export function SectionTabs<K extends string>({
  items, activeKey, onChange, extra, ariaLabel = '内容分区切换', className, panelClassName, children,
}: {
  items: readonly SectionTabItem<K>[];
  activeKey: K;
  onChange: (key: K) => void;
  extra?: ReactNode;
  ariaLabel?: string;
  className?: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = strip.current;
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !selected) return;
    // 仅切换选项或标签宽度变化时测量，输入筛选词不触发整页布局。
    const reveal = () => {
      if (list.scrollWidth <= list.clientWidth) return;
      const tab = selected.getBoundingClientRect();
      const bar = list.getBoundingClientRect();
      if (tab.left < bar.left || tab.right > bar.right) list.scrollLeft += tab.left - bar.left - (bar.width - tab.width) / 2;
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    observer.observe(selected);
    return () => observer.disconnect();
  }, [activeKey]);
  return (
    <Tabs.Root ref={root} className="min-w-0" value={activeKey} onValueChange={(next) => {
      const item = items.find(({ key }) => key === next);
      if (!item) return;
      // 滚动到长档案中途再切换分区时，让新内容从头开始。
      const section = root.current;
      const bar = section?.firstElementChild;
      if (section && bar && bar.getBoundingClientRect().top > section.getBoundingClientRect().top + 1) {
        section.scrollIntoView({ block: 'start' });
      }
      onChange(item.key);
    }}>
      <div className={cn('flex min-w-0 items-center justify-between gap-3 border-b border-border', className)}>
        <Tabs.List ref={strip} aria-label={ariaLabel} data-slot="tabs-list"
          className="scroll-x-thin flex min-w-0 flex-1 items-center gap-1 sm:gap-4">
          {items.map((item) => (
            <Tabs.Trigger key={item.key} value={item.key} data-slot="tabs-trigger"
              className="flex min-h-11 min-w-max flex-1 items-center justify-center gap-1 border-b-2 border-transparent px-2 pt-0.5 text-sm font-medium text-[var(--c-fg-sub)] hover:text-primary focus-visible:-outline-offset-2 aria-selected:border-primary aria-selected:font-bold aria-selected:text-primary sm:flex-none sm:gap-2 sm:text-base">
              {item.mobileLabel ? <><span className="sm:hidden">{item.mobileLabel}</span><span className="hidden sm:inline">{item.label}</span></> : item.label}
              {item.count != null && <span className="tnum text-xs font-medium">{item.count}</span>}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {extra && <div className="hidden shrink-0 items-center sm:flex">{extra}</div>}
      </div>
      {items.map(({ key }) => (
        <Tabs.Content key={key} value={key} className={cn('min-w-0 focus-visible:outline-primary', panelClassName)}>
          {key === activeKey ? children : null}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
