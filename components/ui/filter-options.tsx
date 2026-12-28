'use client';

import { ToggleGroup } from 'radix-ui';
import { SelectField } from './select';
import { cn } from './cn';

/** 窄屏支持横滑，空间紧张时换用系统选择器。 */
export function FilterOptions<T extends string>({ label, value, options, onChange, size, compactOnMobile }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  size?: 'sm' | 'md' | 'lg';
  compactOnMobile?: boolean;
}) {
  const choose = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (option) onChange(option.value);
  };
  return (
    <div className="scroll-x-thin min-w-0 max-w-full">
      {compactOnMobile && <SelectField containerClassName="sm:hidden" label={label} isLabelHidden size={size}
        value={value} options={options} onChange={choose} />}
      <ToggleGroup.Root type="single" aria-label={label} value={value} onValueChange={choose}
        className={cn('flex w-full min-w-max gap-1 rounded-md bg-muted p-1', compactOnMobile && 'max-sm:hidden')}>
        {options.map((item) => (
          <ToggleGroup.Item key={item.value} value={item.value} data-slot="segment"
            className={cn(
              'min-w-max flex-auto rounded-sm text-sm font-medium whitespace-nowrap text-[var(--c-fg-sub)] hover:text-primary focus-visible:-outline-offset-2 data-[state=on]:bg-card data-[state=on]:font-semibold data-[state=on]:text-primary data-[state=on]:shadow-sm',
              size === 'sm' ? 'min-h-7 px-2.5' : 'min-h-8 px-3',
            )}>
            {item.label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
