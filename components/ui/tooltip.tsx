'use client';

// 基于 @base-ui/react/tooltip 封装的轻提示原语：使用 render 透传触发器元素，杜绝嵌套 button 冲突。

import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { cn } from './cn';

export function Tooltip({
  content,
  children,
  side = 'top',
  className,
}: {
  content: ReactNode;
  children: ReactElement | ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}) {
  if (!content) return <>{children}</>;

  const triggerEl = isValidElement(children) ? (
    children
  ) : (
    <span className="inline-flex">{children}</span>
  );

  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={triggerEl} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={6} className="z-[100]">
          <BaseTooltip.Popup
            className={cn(
              'max-w-[280px] rounded-md border border-[var(--c-border-strong)] bg-[var(--c-navy-deep)] px-2.5 py-1.5 text-xs leading-relaxed text-white shadow-[var(--shadow-popover)]',
              className,
            )}
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
