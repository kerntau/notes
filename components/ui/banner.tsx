'use client';

// 政务提示横幅原语：干净 1px 细框 + 语义图标，用于口径说明、风险预警与状态反馈（无左粗彩条）。

import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from './cn';

export type BannerType = 'info' | 'warning' | 'success' | 'danger';

const STYLE_MAP: Record<
  BannerType,
  { wrap: string; iconCls: string; Icon: typeof Info }
> = {
  info: {
    wrap: 'border-[var(--c-border-strong)] bg-[var(--c-card)]',
    iconCls: 'text-[var(--c-accent)]',
    Icon: Info,
  },
  warning: {
    wrap: 'border-[var(--c-amber)]/35 bg-[var(--c-warn-bg)]',
    iconCls: 'text-[var(--c-amber)]',
    Icon: AlertTriangle,
  },
  success: {
    wrap: 'border-[var(--c-emerald)]/30 bg-[var(--c-card)]',
    iconCls: 'text-[var(--c-emerald)]',
    Icon: CheckCircle2,
  },
  danger: {
    wrap: 'border-[var(--c-danger)]/35 bg-[var(--c-danger-soft)]',
    iconCls: 'text-[var(--c-danger)]',
    Icon: AlertCircle,
  },
};

export function Banner({
  type = 'info',
  title,
  description,
  action,
  className,
}: {
  type?: BannerType;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { wrap, iconCls, Icon } = STYLE_MAP[type];

  return (
    <div
      role={type === 'danger' || type === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap justify-between gap-x-4 gap-y-2 rounded-lg border px-3.5 py-2.5 text-sm leading-normal text-[var(--c-fg)]',
        !title && action ? 'items-center' : 'items-start',
        wrap,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <span className="inline-flex h-[1.5em] shrink-0 items-center justify-center" aria-hidden>
          <Icon size={16} strokeWidth={2} className={iconCls} />
        </span>
        <div className={cn('min-w-0 flex-1', title && 'space-y-1')}>
          {title && <p className="font-semibold leading-normal text-[var(--c-fg)]">{title}</p>}
          {description && <div className="leading-normal text-[var(--c-fg-sub)]">{description}</div>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center">{action}</div>}
    </div>
  );
}
