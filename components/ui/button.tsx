'use client';

// 现代湖北教育政务风按钮原语：基于原生 button 与 Tailwind v4 令牌，支持藏青主钮、政务蓝、暖金、浅灰次钮与透明文字钮。

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'navy' | 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'small' | 'middle' | 'large';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  htmlType?: 'button' | 'submit' | 'reset';
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  navy:
    'border border-transparent bg-[var(--c-navy)] text-white shadow-[var(--shadow-xs)] hover:bg-[var(--c-navy-hover)] active:bg-[var(--c-navy-deep)]',
  primary:
    'border border-transparent bg-[var(--c-accent)] text-white shadow-[var(--shadow-xs)] hover:bg-[var(--c-accent-hover)]',
  gold:
    'border border-transparent bg-[var(--c-gold)] text-white shadow-[var(--shadow-xs)] hover:bg-[var(--c-gold-hover)]',
  secondary:
    'border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-xs)] hover:border-[var(--c-navy)]/40 hover:bg-[var(--c-surface)] dark:hover:border-[var(--c-accent)]/60',
  outline:
    'border border-[var(--c-accent)]/45 bg-[var(--c-accent-soft)] text-[var(--c-accent)] hover:border-[var(--c-accent)] hover:bg-[var(--c-card)]',
  ghost:
    'border border-transparent bg-transparent text-[var(--c-accent)] hover:bg-[var(--c-accent-soft)]',
  danger:
    'border border-transparent bg-[var(--c-danger)] text-white shadow-[var(--shadow-xs)] hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  small: 'min-h-[32px] px-2.5 py-1 text-xs gap-1.5',
  middle: 'min-h-[36px] px-3.5 py-1.5 text-sm gap-1.5',
  large: 'min-h-[40px] px-5 py-2 text-sm gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'middle',
  htmlType = 'button',
  loading = false,
  block = false,
  icon,
  iconPosition = 'left',
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const iconNode = loading ? (
    <Loader2 size={size === 'small' ? 13 : 15} className="shrink-0 animate-spin" aria-hidden />
  ) : (
    icon
  );

  return (
    <button
      type={htmlType}
      disabled={isDisabled}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-150 select-none',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        block ? 'w-full min-w-0' : 'shrink-0',
        className,
      )}
      {...rest}
    >
      {iconPosition === 'left' && iconNode}
      {children}
      {iconPosition === 'right' && iconNode}
    </button>
  );
}
