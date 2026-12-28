'use client';

import { useEffect, useEffectEvent, useRef, type PointerEvent, type ReactNode } from 'react';
import { Dialog } from 'radix-ui';
import { Button } from './button';
import { X } from './icons';
import { cn } from './cn';

type FrameProps = {
  title: ReactNode;
  width?: number;
  icon?: ReactNode;
  extra?: ReactNode;
  open: boolean;
  close: () => void;
  fitContent?: boolean;
  focusInput?: boolean;
  children: ReactNode;
};

/** 将滚动范围限定到正文，底部操作始终留在可视区。 */
export function DialogBody({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      {footer && <div className="shrink-0 border-t border-border px-4 py-3 sm:px-5">{footer}</div>}
    </>
  );
}

/** 手机底部面板与桌面对话框共享焦点管理，切换断点不会清空已输入的条件。 */
export function AdaptiveDialog({ children, footer, ...frame }: FrameProps & { footer?: ReactNode }) {
  return <DialogFrame {...frame}><DialogBody footer={footer}>{children}</DialogBody></DialogFrame>;
}

/** 标题、关闭和系统返回始终先就绪，独立加载的正文可通过 DialogBody 提供自己的操作栏。 */
export function DialogFrame({ title, open, close, fitContent, children, width = 640, icon, extra, focusInput }: FrameProps) {
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; time: number } | null>(null);

  const closeFromDevice = useEffectEvent(() => close());
  useEffect(() => {
    // 让支持系统返回手势的触屏浏览器先收起顶层抽屉，避免向页面历史追加空记录。
    const Watcher = (window as Window & { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher;
    if (!open || !Watcher || !window.matchMedia('(pointer: coarse)').matches) return;
    const watcher = new Watcher();
    watcher.addEventListener('close', closeFromDevice);
    return () => watcher.destroy();
  }, [open]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    // iOS 软键盘只改变可视区域，底部操作栏需跟随可视区域底边。
    const adjust = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      sheet.current?.style.setProperty('--keyboard-inset', (viewport.scale === 1 ? inset : 0) + 'px');
    };
    adjust();
    viewport.addEventListener('resize', adjust);
    viewport.addEventListener('scroll', adjust);
    return () => {
      viewport.removeEventListener('resize', adjust);
      viewport.removeEventListener('scroll', adjust);
    };
  }, [open]);

  function endDrag(event: PointerEvent) {
    if (!event.isPrimary || !drag.current || !sheet.current) return;
    const distance = event.clientY - drag.current.y;
    const elapsed = Math.max(1, event.timeStamp - drag.current.time);
    drag.current = null;
    sheet.current.style.transition = 'transform var(--normal) var(--ease-out)';
    if (event.type === 'pointerup' && (distance > 96 || (distance > 24 && distance / elapsed > .45))) {
      close();
    } else {
      sheet.current.style.removeProperty('transform');
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(visible) => { if (!visible) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="adaptive-dimmer" />
        <Dialog.Content ref={sheet}
          aria-describedby={undefined}
          style={{ '--dialog-width': width + 'px' } as React.CSSProperties}
          className={cn('adaptive-sheet', !fitContent && 'max-sm:h-[87dvh]')}
          onEscapeKeyDown={(event) => {
            const plot = document.activeElement?.closest('.chart-plot');
            if (plot && sheet.current?.contains(plot) && plot.parentElement?.querySelector('[role=tooltip]')) {
              event.preventDefault();
            }
          }}
          onOpenAutoFocus={(event) => {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            event.preventDefault();
            const input = focusInput && sheet.current?.querySelector<HTMLInputElement>('input:not([type=hidden])');
            (input || heading.current)?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          <div className="sheet-handle" aria-hidden
            onPointerDown={(event) => {
              if (!event.isPrimary || !sheet.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              sheet.current.style.transition = 'none';
              drag.current = { y: event.clientY, time: event.timeStamp };
            }}
            onPointerMove={(event) => {
              if (!event.isPrimary || !drag.current || !sheet.current) return;
              sheet.current.style.transform = 'translateY(' + Math.max(0, event.clientY - drag.current.y) + 'px)';
            }}
            onPointerUp={endDrag} onPointerCancel={endDrag}
          />
          <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 pb-2 sm:px-5 sm:py-3">
            {icon}
            <Dialog.Title ref={heading} tabIndex={-1} className="min-w-0 flex-1 text-pretty text-title font-bold outline-none">{title}</Dialog.Title>
            {extra}
            <Dialog.Close asChild>
              <Button aria-label="关闭" size="icon" variant="ghost"><X size={19} /></Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
