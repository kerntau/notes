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
          className="mx-auto flex max-w-[480px] flex-col items-center rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] p-6 text-center"
        >
          <h1 className="text-lg font-bold leading-snug">
            {reloading ? '检测到站点更新，正在自动恢复…' : '页面资源同步受阻'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--c-fg-sub)]">
            通常由站点刚发版、旧缓存未同步或弱网中断导致，点击「强制刷新」即可清除旧缓存并恢复正常。
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={reloading}
              onClick={() => {
                setReloading(true);
                void recoverFromChunkError({ force: true });
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-sm bg-[var(--c-accent)] px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {reloading ? '正在刷新…' : '强制刷新'}
            </button>
            {!recoverable && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-sm border border-[var(--c-border)] bg-[var(--c-surface)] px-4 text-sm font-medium text-[var(--c-fg)]"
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
