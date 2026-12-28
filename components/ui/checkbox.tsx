'use client';

import type { ReactNode } from 'react';
import { Checkbox as Primitive } from 'radix-ui';
import { Check } from './icons';

/** 复选框连同标签作为一个可点击区域。 */
export function Checkbox({ label, value, onChange, isDisabled }: {
  label: ReactNode;
  value: boolean;
  onChange: (checked: boolean) => void;
  isDisabled?: boolean;
}) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium has-disabled:cursor-default has-disabled:opacity-55">
      <Primitive.Root checked={value} disabled={isDisabled} onCheckedChange={(next) => onChange(next === true)}
        className="grid size-5 shrink-0 place-items-center rounded-sm border border-input bg-card text-primary-foreground data-[state=checked]:border-primary data-[state=checked]:bg-primary">
        <Primitive.Indicator><Check size={15} strokeWidth={2.5} aria-hidden /></Primitive.Indicator>
      </Primitive.Root>
      {label}
    </label>
  );
}
