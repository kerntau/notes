'use client';

// 极净政务风文本输入原语：支持前后缀图标、一键清空与三档统一高度（30 / 36 / 40px）。

import type { InputHTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'prefix'> {
  value?: string;
  onChange?: (value: string) => void;
  size?: 'small' | 'middle' | 'large';
  prefix?: ReactNode;
  suffix?: ReactNode;
  showClear?: boolean;
  inputClassName?: string;
}

const SIZE_MAP = {
  small: 'min-h-[32px] text-xs',
  middle: 'min-h-[36px] text-sm',
  large: 'min-h-[40px] text-sm',
} as const;

export function Input({
  value = '',
  onChange,
  size = 'middle',
  prefix,
  suffix,
  showClear = false,
  className,
  inputClassName,
  disabled,
  ...rest
}: InputProps) {
  const { t } = useI18n();
  const hasClear = showClear && Boolean(value) && !disabled;

  return (
    <div
      className={cn(
        'group inline-flex w-full items-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-xs)] transition-all duration-150',
        'focus-within:border-[var(--c-accent)] focus-within:ring-2 focus-within:ring-[var(--c-accent-soft)]',
        disabled && 'cursor-not-allowed opacity-60',
        SIZE_MAP[size],
        className,
      )}
    >
      {prefix && (
        <span className="inline-flex shrink-0 items-center pl-2.5 pr-1.5 text-[var(--c-muted-fg)]">
          {prefix}
        </span>
      )}
      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(
          'civic-input-field min-w-0 flex-1 bg-transparent py-1 text-[var(--c-fg)] outline-none placeholder:text-[var(--c-muted-fg)]',
          !prefix && 'pl-3',
          !suffix && !hasClear && 'pr-3',
          inputClassName,
        )}
        {...rest}
      />
      {hasClear && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('清空输入', 'Clear input')}
          onClick={() => onChange?.('')}
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)] mr-1"
        >
          <X size={13} strokeWidth={2} aria-hidden />
        </button>
      )}
      {suffix && (
        <span className="inline-flex shrink-0 items-center pl-1 pr-2.5 text-[var(--c-muted-fg)]">
          {suffix}
        </span>
      )}
    </div>
  );
}
