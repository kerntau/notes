'use client';

// 基于 @base-ui/react/dialog 封装的 Modal 弹窗与 Drawer 侧滑/底部抽屉：
// 原生支持 Esc 关闭、焦点锁定、滚动锁定与无障碍 aria-modal。

import type { ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: ReactNode;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number | string;
  className?: string;
  bodyClassName?: string;
  hideClose?: boolean;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = 520,
  className,
  bodyClassName,
  hideClose = false,
}: ModalProps) {
  const { t } = useI18n();
  const maxWidthStyle = typeof width === 'number' ? `${width}px` : width;

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-[80] bg-[var(--c-navy-deep)]/45 backdrop-blur-[3px] transition-opacity duration-150 dark:bg-black/65" />
        <BaseDialog.Viewport className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-5">
          <BaseDialog.Popup
            style={{ maxWidth: maxWidthStyle }}
            className={cn(
              'soft-reveal relative flex max-h-[calc(100dvh-24px)] w-full flex-col overflow-hidden rounded-xl border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-popover)] outline-none sm:max-h-[calc(100dvh-48px)]',
              className,
            )}
          >
            {(title || !hideClose) && (
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--c-border)] px-4 py-3.5 sm:px-5">
                <div className="min-w-0 flex-1">
                  {title && (
                    <BaseDialog.Title className="text-base font-semibold leading-snug text-[var(--c-fg)]">
                      {title}
                    </BaseDialog.Title>
                  )}
                  {description && (
                    <BaseDialog.Description className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                      {description}
                    </BaseDialog.Description>
                  )}
                </div>
                {!hideClose && (
                  <BaseDialog.Close
                    aria-label={t('关闭弹窗', 'Close modal')}
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <X size={16} strokeWidth={2} aria-hidden />
                  </BaseDialog.Close>
                )}
              </div>
            )}

            <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5', bodyClassName)}>
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3 sm:px-5">
                {footer}
              </div>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: ReactNode;
  placement?: 'left' | 'right' | 'bottom';
  width?: string;
  height?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Drawer({
  open,
  onOpenChange,
  title,
  placement = 'right',
  width = 'min(320px, 88vw)',
  height = '76vh',
  children,
  footer,
  className,
  bodyClassName,
}: DrawerProps) {
  const { t } = useI18n();
  const isBottom = placement === 'bottom';

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-[80] bg-[var(--c-navy-deep)]/45 backdrop-blur-[3px] transition-opacity duration-150 dark:bg-black/65" />
        <BaseDialog.Viewport
          className={cn(
            'fixed inset-0 z-[85] flex',
            placement === 'right' && 'justify-end',
            placement === 'left' && 'justify-start',
            isBottom && 'items-end justify-center',
          )}
        >
          <BaseDialog.Popup
            style={isBottom ? { height } : { width }}
            className={cn(
              'soft-fade flex flex-col overflow-hidden bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-popover)] outline-none',
              placement === 'right' && 'h-full border-l border-[var(--c-border-strong)]',
              placement === 'left' && 'h-full border-r border-[var(--c-border-strong)]',
              isBottom && 'w-full max-h-[90dvh] rounded-t-xl border-t border-[var(--c-border-strong)]',
              className,
            )}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--c-border)] px-4 py-3.5">
              <BaseDialog.Title className="min-w-0 flex-1 truncate text-base font-semibold text-[var(--c-fg)]">
                {title}
              </BaseDialog.Title>
              <BaseDialog.Close
                aria-label={t('关闭抽屉', 'Close drawer')}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
              >
                <X size={16} strokeWidth={2} aria-hidden />
              </BaseDialog.Close>
            </div>

            <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain p-4', bodyClassName)}>
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-[var(--c-border)] bg-[var(--c-card)] px-4 py-3">
                {footer}
              </div>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
