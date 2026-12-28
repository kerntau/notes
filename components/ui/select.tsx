'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Popover } from 'radix-ui';
import { Command } from 'cmdk';
import { Check, ChevronDown, Search } from './icons';
import { DialogFrame } from './adaptive-dialog';
import { cn } from './cn';

type Option = { value: string; label: string; description?: string; disabled?: boolean };

type SelectProps = {
  label: string;
  value: string | null;
  options: readonly Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  disabledMessage?: string;
  hasClear?: boolean;
  hasSearch?: boolean;
  searchPlaceholder?: string;
  emptySearchText?: string;
  startIcon?: ReactNode;
  renderValue?: (option: Option) => ReactNode;
  variant?: 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  containerClassName?: string;
};

function SearchChoices({ label, value, items, sheet, searchPlaceholder, emptySearchText, onChange }:
  Pick<SelectProps, 'label' | 'value' | 'searchPlaceholder' | 'emptySearchText' | 'onChange'> & {
    items: readonly Option[]; sheet: boolean;
  }) {
  const selected = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (sheet || !selected.current) return;
    // 等待浮层完成定位，再露出原选项，不改变键盘焦点。
    const frame = requestAnimationFrame(() => selected.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, [sheet]);
  return (
    <Command label={label} defaultValue={items.find((item) => item.value === value)?.label} loop
      className={cn('flex min-h-0 flex-col', sheet ? 'h-[min(30rem,60dvh)]' : 'max-h-[min(340px,var(--radix-popover-content-available-height))]')}>
      <div className={cn('flex shrink-0 items-center gap-2 px-3', sheet ? 'mx-4 my-2 rounded-md bg-muted' : 'border-b border-border')}>
        <Search size={16} aria-hidden className="text-muted-foreground" />
        <Command.Input placeholder={searchPlaceholder} onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) event.stopPropagation();
        }} className="h-11 w-full min-w-0 text-md outline-none" />
      </div>
      <Command.List className={cn('min-h-0 overflow-y-auto overscroll-contain', sheet ? 'px-2 py-1.5' : 'p-1')}>
        <Command.Empty className="p-3 text-center text-sm text-muted-foreground">{emptySearchText}</Command.Empty>
        <Command.Group>
          {items.map((option) => (
            <Command.Item key={option.value} ref={option.value === value ? selected : undefined} value={option.label} disabled={option.disabled}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-primary"
              onSelect={() => onChange(option.value)}>
              <span className="min-w-0 flex-1 py-1.5 text-left [overflow-wrap:anywhere]">{option.label}</span>
              {option.description && <span className="shrink-0 text-xs text-muted-foreground">{option.description}</span>}
              {option.value === value && <Check size={16} aria-hidden />}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command>
  );
}

/** 短选项使用系统选择器，专业目录支持直接搜索名称和代码。 */
export function SelectField({
  value, options, label, placeholder, isLabelHidden, onChange, hasClear, isDisabled, disabledMessage, hasSearch,
  searchPlaceholder, emptySearchText, startIcon, renderValue, variant, size, containerClassName,
}: SelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const current = options.find((option) => option.value === value);
  const fallback = placeholder || '不限';
  const items = hasClear && !options.some((item) => item.value === '')
    ? [{ value: '', label: fallback }, ...options] : options;
  const frame = cn(
    'select-field relative flex w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-sm font-medium transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20',
    size === 'lg' ? 'h-11' : size === 'sm' ? 'h-9' : 'h-10',
    variant === 'ghost' && 'justify-end border-transparent bg-transparent px-1 text-[var(--c-fg-sub)]',
    hasSearch && 'h-auto min-h-10 scroll-my-1.5 py-2',
    isDisabled ? 'opacity-55' : 'hover:border-ring',
  );
  const display = (
    <>
      {startIcon}
      <span className={cn('min-w-0 text-left', hasSearch ? 'whitespace-normal [overflow-wrap:anywhere]' : 'truncate', variant !== 'ghost' && 'flex-1', !current && 'text-muted-foreground')}>
        {current ? renderValue?.(current) ?? current.label : fallback}
      </span>
      <ChevronDown size={15} aria-hidden className="shrink-0 text-muted-foreground" />
    </>
  );

  // 打开时确定展示方式，键盘弹出或屏幕旋转不会重建输入框。
  function toggle(next: boolean) {
    if (next) setSheet(window.matchMedia('(max-width: 639px), (pointer: coarse)').matches);
    setOpen(next);
  }
  const choices = hasSearch && (
    <SearchChoices label={label} value={value} items={items} sheet={sheet} searchPlaceholder={searchPlaceholder}
      emptySearchText={emptySearchText} onChange={(next) => { setOpen(false); onChange(next); }} />
  );

  return (
    <div className={cn('min-w-0', containerClassName)}>
      <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'mb-1.5 block text-sm font-medium'}>{label}</label>
      {hasSearch ? (
        <Popover.Root open={open && !sheet} onOpenChange={toggle}>
          <Popover.Trigger id={id} aria-expanded={open} disabled={isDisabled} className={frame} title={isDisabled ? disabledMessage : current?.label}>
            {display}
          </Popover.Trigger>
          {sheet ? (
            <DialogFrame open={open} title={label} width={480} focusInput fitContent close={() => setOpen(false)}>
              {choices}
            </DialogFrame>
          ) : (
            <Popover.Portal>
              <Popover.Content aria-label={label} align="start" sideOffset={5} collisionPadding={12}
                className="z-[80] w-[max(var(--radix-popover-trigger-width),260px)] max-w-[calc(100vw-24px)] overflow-hidden rounded-lg border border-border bg-popover shadow-md">
                {choices}
              </Popover.Content>
            </Popover.Portal>
          )}
        </Popover.Root>
      ) : (
        <div className={frame}>
          {display}
          <select id={id} value={value ?? ''} disabled={isDisabled} onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 size-full cursor-pointer text-md opacity-0 disabled:cursor-default">
            {!hasClear && !current && <option disabled value="">{fallback}</option>}
            {items.map((item) => (
              <option key={item.value} value={item.value} disabled={item.disabled}>
                {item.label}{item.description && ' · ' + item.description}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
