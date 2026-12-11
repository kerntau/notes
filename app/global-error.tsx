'use client';

// 根布局级零外部组件依赖错误兜底：捕获 Root Layout 内共享分块错配并自动执行清缓存自愈。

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
          <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden className="mb-4">
            <defs>
              <linearGradient id="ge-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                <stop stopColor="#EFF5FF" />
                <stop offset="1" stopColor="#DBEAFE" />
              </linearGradient>
              <linearGradient id="ge-fg" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#4D8DFF" />
                <stop offset="1" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#ge-bg)" />
            <path
              d="M46 32a14 14 0 0 1-24.2 9.5M18 32a14 14 0 0 1 24.2-9.5"
              stroke="url(#ge-fg)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M43 17v6.5h-6.5M21 47v-6.5h6.5"
              stroke="url(#ge-fg)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <h1 className="text-lg font-bold tracking-tight text-[var(--c-fg)]">
            {reloading ? '检测到站点更新，正在自动恢复…' : '页面资源同步受阻'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--c-fg-sub)]">
            通常由站点刚发版、旧缓存未同步或网络波动引起，点击「强制刷新」即可清除旧缓存并恢复正常。
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={reloading}
              onClick={() => {
                setReloading(true);
                void recoverFromChunkError({ force: true });
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-[var(--c-accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--c-accent-hover)] disabled:opacity-60"
            >
              {reloading ? '正在刷新…' : '强制刷新'}
            </button>
            {!recoverable && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] px-4 text-sm font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)]"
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
