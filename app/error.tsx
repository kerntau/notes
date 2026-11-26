'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-24">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--c-muted-fg)]">ERROR</p>
      <h1 className="mt-2 text-2xl font-bold">页面加载出错</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--c-muted-fg)]">
        可以重试；若持续失败，请刷新页面。数据查询失败时，筛选控件仍可继续调整。
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-md px-3 py-2 text-[13px] font-medium text-white"
        style={{ background: 'var(--c-accent)' }}
      >
        重试
      </button>
    </main>
  );
}
