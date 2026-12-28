'use client';

import './global.css';
import { AlertTriangle } from '@/components/ui/icons';

// 根布局异常时不依赖主题容器，捕获 Root Layout 内共享分块错配并自动执行清缓存自愈。

import { useEffect, useState } from 'react';
import { isRecoverableChunkError, recoverFromChunkError } from '@/lib/chunk-recovery';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const recoverable = isRecoverableChunkError(error);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error(error);
    if (!recoverable) return;
    setReloading(true);
    void recoverFromChunkError().then((triggered) => {
      if (!triggered) setReloading(false);
    });
  }, [error, recoverable]);

  return (
    <html lang="zh-Hans">
      <body className="flex min-h-dvh items-center justify-center bg-[var(--c-bg)] px-4 py-12 text-[var(--c-fg)]">
        <div
          data-error-boundary="true"
          className="mx-auto flex w-full max-w-[460px] flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-6 py-9 text-center shadow-[var(--shadow-sm)] sm:px-8"
        >
          <AlertTriangle size={52} aria-hidden className="mb-4 text-[var(--c-amber)]" />

          <h1 className="text-lg font-bold tracking-tight text-[var(--c-fg)]">
            {reloading ? '检测到站点更新，正在自动恢复…' : '暂时无法打开此页'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--c-fg-sub)]">
            请检查网络连接后重试。强制刷新会重新加载最新的页面资源。
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={reloading}
              onClick={() => {
                setReloading(true);
                void recoverFromChunkError({ force: true });
              }}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-[var(--c-accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--c-accent-hover)] disabled:opacity-60"
            >
              {reloading ? '正在刷新…' : '强制刷新'}
            </button>
            {!recoverable && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] px-4 text-sm font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)]"
              >
                重试
              </button>
            )}
          </div>
        </div>
      </body>
    </html>
  );
}
