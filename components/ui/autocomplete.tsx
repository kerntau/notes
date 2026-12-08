'use client';

// 极速自动补全检索框：支持键盘上下导航、Enter 确认、Esc 收起、清空按钮与自定义选项渲染。

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export interface AutoCompleteProps<T extends { value: string }> {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  data: T[];
  onSelect?: (item: T) => void;
  onFocus?: () => void;
  renderItem?: (item: T, highlighted: boolean) => ReactNode;
  placeholder?: string;
  ariaLabel?: string;
  size?: 'small' | 'middle' | 'large';
  prefix?: ReactNode;
  showClear?: boolean;
  className?: string;
  inputClassName?: string;
}

const SIZE_MAP = {
  small: 'min-h-[32px] text-xs',
  middle: 'min-h-[36px] text-sm',
  large: 'min-h-[40px] text-sm',
} as const;

export function AutoComplete<T extends { value: string }>({
  id,
  value,
  onChange,
  data,
  onSelect,
  onFocus,
  renderItem,
  placeholder,
  ariaLabel,
  size = 'large',
  prefix,
  showClear = false,
  className,
  inputClassName,
}: AutoCompleteProps<T>) {
  const { t } = useI18n();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const visible = open && data.length > 0;
  const hasClear = showClear && Boolean(value);

  useEffect(() => {
    setActiveIdx(-1);
  }, [value, data.length]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const pick = (item: T) => {
    setOpen(false);
    setActiveIdx(-1);
    onSelect?.(item);
  };

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <div
        className={cn(
          'flex w-full items-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-xs)] transition-all duration-150',
          'focus-within:border-[var(--c-accent)] focus-within:ring-2 focus-within:ring-[var(--c-accent-soft)]',
          SIZE_MAP[size],
        )}
      >
        {prefix && (
          <span className="inline-flex shrink-0 items-center pl-2.5 pr-1.5 text-[var(--c-muted-fg)]">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={visible}
          aria-controls={visible ? listId : undefined}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            onFocus?.();
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (!visible) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((i) => (i + 1) % data.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx((i) => (i <= 0 ? data.length - 1 : i - 1));
            } else if (e.key === 'Enter' && activeIdx >= 0 && data[activeIdx]) {
              e.preventDefault();
              pick(data[activeIdx]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          className={cn(
            'civic-input-field min-w-0 flex-1 bg-transparent py-1 text-[var(--c-fg)] outline-none placeholder:text-[var(--c-muted-fg)]',
            !prefix && 'pl-3',
            !hasClear && 'pr-3',
            inputClassName,
          )}
        />
        {hasClear && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={t('清空输入', 'Clear input')}
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="mr-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
          >
            <X size={13} strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>

      {visible && (
        <ul
          id={listId}
          role="listbox"
          className="soft-fade absolute left-0 right-0 top-[calc(100%+6px)] z-[70] max-h-[320px] overflow-y-auto rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] p-1 shadow-[var(--shadow-popover)]"
        >
          {data.map((item, idx) => {
            const highlighted = idx === activeIdx;
            return (
              <li key={`${item.value}-${idx}`} role="option" aria-selected={highlighted}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(item);
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center rounded-sm px-2.5 py-2 text-left text-sm transition-colors',
                    highlighted ? 'bg-[var(--c-surface)]' : 'hover:bg-[var(--c-surface)]/80',
                  )}
                >
                  {renderItem ? renderItem(item, highlighted) : item.value}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
