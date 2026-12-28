'use client';

import type { ReactNode } from 'react';
import { Collapsible } from 'radix-ui';
import { ChevronDown } from './icons';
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
  return (
    <Collapsible.Root open={isOpen} defaultOpen={defaultIsOpen} onOpenChange={onOpenChange}
      className={cn('min-w-0', !inline && 'rounded-lg border border-border bg-card px-3')}>
      <Collapsible.Trigger data-slot="details-trigger" className="group flex min-h-11 w-full items-center justify-between gap-2 py-1.5 text-left font-medium hover:text-primary">
        <span className="min-w-0 flex-1">{trigger}</span>
        <ChevronDown size={16} aria-hidden className="shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </Collapsible.Trigger>
      <Collapsible.Content data-slot="details-body" className="min-w-0 pb-3">{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}
