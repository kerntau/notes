'use client';

// 基于 @base-ui/react/select 封装的无头下拉选择框：零 CSS 冲突、键盘可达、支持清空与三档高度。

import type { CSSProperties, ReactNode } from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export type SelectOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

export interface SelectProps {
  value?: string;
  onChange?: (value: string | undefined) => void;
  optionList: SelectOption[];
  placeholder?: string;
  size?: 'small' | 'middle' | 'large';
  showClear?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}

const SIZE_CLASSES = {
  small: 'min-h-[32px] px-2.5 py-1 text-xs',
  middle: 'min-h-[36px] px-3 py-1.5 text-sm',
  large: 'min-h-[40px] px-3 py-2 text-sm',
} as const;

export function Select({
  value,
  onChange,
  optionList,
  placeholder,
  size = 'middle',
  showClear = false,
  disabled = false,
  className,
  style,
  ariaLabel,
}: SelectProps) {
  const { t } = useI18n();
  const resolvedPlaceholder = placeholder ?? t('请选择', 'Select');
  const selected = optionList.find((o) => o.value === value);
  const canClear = showClear && value !== undefined && value !== '' && !disabled;

  return (
    <div className={cn('relative inline-flex w-full items-center', className)} style={style}>
      <BaseSelect.Root<string>
        value={value ?? null}
        onValueChange={(next) => onChange?.(next ?? undefined)}
        disabled={disabled}
      >
        <BaseSelect.Trigger
          aria-label={ariaLabel}
          className={cn(
            'inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] text-left text-[var(--c-fg)] shadow-[var(--shadow-xs)] transition-all duration-150',
            'hover:border-[var(--c-navy)]/45 dark:hover:border-[var(--c-accent)]/60 focus-visible:border-[var(--c-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-accent-soft)]',
            'data-[popup-open]:border-[var(--c-accent)] data-[popup-open]:ring-2 data-[popup-open]:ring-[var(--c-accent-soft)]',
            'disabled:cursor-not-allowed disabled:opacity-60',
            SIZE_CLASSES[size],
            canClear && 'pr-8',
          )}
        >
          <BaseSelect.Value className={cn('min-w-0 flex-1 truncate', !selected && 'text-[var(--c-muted-fg)]')}>
            {selected ? selected.label : resolvedPlaceholder}
          </BaseSelect.Value>
          {!canClear && (
            <BaseSelect.Icon className="inline-flex shrink-0 text-[var(--c-muted-fg)]">
              <ChevronDown size={14} strokeWidth={2} aria-hidden />
            </BaseSelect.Icon>
          )}
        </BaseSelect.Trigger>

        <BaseSelect.Portal>
          <BaseSelect.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-[90] outline-none">
            <BaseSelect.Popup
              className={cn(
                'max-h-[280px] min-w-[var(--anchor-width)] max-w-[min(360px,calc(100vw-24px))] overflow-y-auto rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] p-1 text-[var(--c-fg)] shadow-[var(--shadow-popover)] outline-none',
              )}
            >
              <BaseSelect.List className="space-y-0.5">
                {optionList.map((opt) => (
                  <BaseSelect.Item
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-sm text-[var(--c-fg)] outline-none select-none transition-colors',
                      'data-[highlighted]:bg-[var(--c-surface)] data-[selected]:bg-[var(--c-accent-soft)] data-[selected]:font-semibold data-[selected]:text-[var(--c-accent)]',
                      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
                    )}
                  >
                    <BaseSelect.ItemText className="min-w-0 flex-1 truncate">{opt.label}</BaseSelect.ItemText>
                    <BaseSelect.ItemIndicator className="inline-flex shrink-0 text-[var(--c-accent)]">
                      <Check size={14} strokeWidth={2.2} aria-hidden />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>

      {canClear && (
        <button
          type="button"
          aria-label={t('清除选择', 'Clear selection')}
          onClick={(e) => {
            e.stopPropagation();
            onChange?.(undefined);
          }}
          className="absolute right-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
        >
          <X size={13} strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  );
}
