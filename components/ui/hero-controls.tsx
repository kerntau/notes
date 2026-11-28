'use client';

// 基于 HeroUI v3 官方复合组件的统一精简封装，全站所有选择框、标签页、搜索框、复选框与提示统一走这里。

import type { ReactNode } from 'react';
import {
  Alert,
  Checkbox,
  Label,
  ListBox,
  SearchField,
  Select,
  Tabs,
} from '@heroui/react';
import { cn } from './cn';

export type SelectOption = { value: string; label: string };

/** HeroUI v3 Select 封装（支持可选清空项）。 */
export function HeroSelect({
  label,
  ariaLabel,
  placeholder = '请选择',
  value,
  options,
  onChange,
  allowEmpty,
  emptyLabel = '全部',
  size = 'sm',
  className,
}: {
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const EMPTY_KEY = '__ALL__';
  const items: SelectOption[] = allowEmpty
    ? [{ value: EMPTY_KEY, label: emptyLabel }, ...options]
    : options;
  const currentKey = allowEmpty && !value ? EMPTY_KEY : value;
  const heightCls = size === 'md' ? 'h-10 min-h-10 text-sm' : 'h-9 min-h-9 text-xs';

  return (
    <Select
      aria-label={ariaLabel ?? label ?? placeholder}
      placeholder={placeholder}
      value={currentKey || null}
      onChange={(next) => {
        const key = next == null ? '' : String(next);
        onChange(allowEmpty && key === EMPTY_KEY ? '' : key);
      }}
      fullWidth
      variant="secondary"
      className={cn('min-w-0 gap-0', className)}
    >
      {label && <Label className="mb-1.5 block text-xs leading-4 font-medium text-[var(--c-muted-fg)]">{label}</Label>}
      <Select.Trigger className={cn(heightCls, 'rounded-md border border-[var(--c-border)] bg-[var(--c-card)] px-3 shadow-none transition-[border-color] duration-150 hover:border-[var(--c-border-strong)]')}>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover className="max-h-72 overflow-y-auto rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] p-1 shadow-lg">
        <ListBox>
          {items.map((opt) => (
            <ListBox.Item
              key={opt.value}
              id={opt.value}
              textValue={opt.label}
              className="rounded-md px-2.5 py-1.5 text-xs"
            >
              {opt.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** HeroUI v3 Tabs 封装（支持分段胶囊与下划线两种外观）。 */
export function HeroTabs({
  value,
  onChange,
  items,
  ariaLabel,
  variant = 'primary',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string }[];
  ariaLabel?: string;
  variant?: 'primary' | 'secondary';
  className?: string;
}) {
  return (
    <Tabs
      selectedKey={value}
      onSelectionChange={(key) => onChange(String(key))}
      variant={variant}
      className={cn('w-auto', className)}
    >
      <Tabs.ListContainer className="w-auto">
        <Tabs.List aria-label={ariaLabel ?? '切换视图'} className="w-auto flex-nowrap">
          {items.map((item) => (
            <Tabs.Tab key={item.value} id={item.value} className="w-auto shrink-0 whitespace-nowrap px-3 text-xs">
              {item.label}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
    </Tabs>
  );
}

/** HeroUI v3 Checkbox 封装。 */
export function HeroCheckbox({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  className?: string;
}) {
  return (
    <Checkbox isSelected={checked} onChange={onChange} className={cn('flex flex-row items-center gap-2', className)}>
      <Checkbox.Control className="shrink-0">
        <Checkbox.Indicator />
      </Checkbox.Control>
      <Checkbox.Content className="min-w-0">
        <Label className="cursor-pointer text-xs leading-5 text-[var(--c-fg)]">{label}</Label>
      </Checkbox.Content>
    </Checkbox>
  );
}

/** HeroUI v3 SearchField 封装。 */
export function HeroSearch({
  label,
  ariaLabel,
  placeholder,
  value,
  onChange,
  className,
}: {
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <SearchField
      value={value}
      onChange={onChange}
      aria-label={ariaLabel ?? label ?? placeholder ?? '搜索'}
      fullWidth
      variant="secondary"
      className={cn('min-w-0 gap-0', className)}
    >
      {label && <Label className="mb-1.5 block text-xs leading-4 font-medium text-[var(--c-muted-fg)]">{label}</Label>}
      <SearchField.Group className="h-9 rounded-md border border-[var(--c-border)] bg-[var(--c-card)] shadow-none transition-[border-color] duration-150 hover:border-[var(--c-border-strong)]">
        <SearchField.SearchIcon />
        <SearchField.Input placeholder={placeholder} className="text-xs" />
        <SearchField.ClearButton />
      </SearchField.Group>
    </SearchField>
  );
}

/** HeroUI v3 Alert 封装。 */
export function HeroAlert({
  status = 'default',
  title,
  children,
  className,
}: {
  status?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Alert status={status} className={cn('rounded-lg', className)}>
      <Alert.Indicator />
      <Alert.Content>
        {title && <Alert.Title className="text-sm font-semibold">{title}</Alert.Title>}
        <Alert.Description className="text-xs leading-5">{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
