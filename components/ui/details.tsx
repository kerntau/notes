'use client';

import { useState, type ReactNode } from 'react';
import { Collapsible } from 'radix-ui';
import { cn } from './cn';

/** 按需挂载招生明细，避免在长列表中预先渲染全部历年数据。 */
export function Details({ trigger, children, inline, defaultIsOpen, isOpen, onOpenChange }: {
  trigger: ReactNode;
  children: ReactNode;
  inline?: boolean;
  defaultIsOpen?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  // 未展开的面板不参与尺寸测量。首次打开后由 Radix 管理后续的进出场和焦点。
  const [activated, setActivated] = useState(!!(isOpen ?? defaultIsOpen));
  function change(open: boolean) {
    if (open && !activated) setActivated(true);
    onOpenChange?.(open);
  }
  return (
    <Collapsible.Root open={isOpen} defaultOpen={defaultIsOpen} onOpenChange={change}
      className={cn('min-w-0', !inline && 'rounded-lg border border-border bg-card px-3')}>
      <Collapsible.Trigger data-slot="details-trigger" className="flex min-h-11 w-full items-center justify-between gap-2 py-1.5 text-left font-medium hover:text-primary">
        <span className="min-w-0 flex-1">{trigger}</span>
        <span className="disclosure-mark" aria-hidden />
      </Collapsible.Trigger>
      {(activated || isOpen) && (
        <Collapsible.Content data-slot="details-body" className="min-w-0 pb-3">
          <div className="soft-reveal">{children}</div>
        </Collapsible.Content>
      )}
    </Collapsible.Root>
  );
}
