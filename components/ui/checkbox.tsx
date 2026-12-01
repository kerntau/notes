'use client';

// 基于 @base-ui/react/checkbox 封装的复选框原语：整行标签可点击、藏青/亮蓝勾选态。

import type { ReactNode } from 'react';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';
import { cn } from './cn';

export function Checkbox({
  checked,
  defaultChecked,
  onChange,
  disabled,
  children,
  className,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-2 select-none text-sm text-[var(--c-fg)]',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <BaseCheckbox.Root
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onCheckedChange={(next) => onChange?.(Boolean(next))}
        className={cn(
          'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)] transition-colors duration-150',
          'hover:border-[var(--c-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-accent)]',
          'data-[checked]:border-[var(--c-navy)] data-[checked]:bg-[var(--c-navy)] data-[checked]:text-white',
          'dark:data-[checked]:border-[var(--c-accent)] dark:data-[checked]:bg-[var(--c-accent)]',
        )}
      >
        <BaseCheckbox.Indicator className="flex items-center justify-center">
          <Check size={12} strokeWidth={2.6} aria-hidden />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {children}
    </label>
  );
}
