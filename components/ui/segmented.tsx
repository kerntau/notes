'use client';

// 基于 Semi RadioGroup(type="button") 封装的泛型分段控制器：
// 提供现代柔灰轨道、白色浮起选中项，以及移动端可选全宽等分能力。

import type { ReactNode } from 'react';
import { Radio, RadioGroup } from '@douyinfe/semi-ui';
import { cn } from './cn';

export type SegmentedOption<T extends string | number> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
};

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  size = 'middle',
  block = false,
  mobileBlock = false,
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  /** 仅在窄屏（<640px）铺满等分，桌面端保持自然内容宽度。 */
  mobileBlock?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const buttonSize = size === 'small' ? 'small' : size === 'large' ? 'large' : 'middle';

  return (
    <RadioGroup
      type="button"
      buttonSize={buttonSize}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value as T)}
      className={cn(
        'zsb-segmented',
        block && 'zsb-segmented-block',
        mobileBlock && 'zsb-segmented-mobile-block',
        className,
      )}
    >
      {options.map((opt) => (
        <Radio key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
          {opt.label}
        </Radio>
      ))}
    </RadioGroup>
  );
}
