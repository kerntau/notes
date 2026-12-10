'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { PageShell } from '@/components/ui/page-shell';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <PageShell width="prose">
      <p className="text-xs font-medium text-[var(--c-muted-fg)]">出错了</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">页面加载出错</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--c-muted-fg)]">
        可以重试；若持续失败，请刷新页面。数据查询失败时，筛选控件仍可继续调整。
      </p>
      <div className="mt-5 flex items-center gap-2">
        <button type="button" onClick={reset} className="min-h-9 rounded-md bg-[var(--c-accent)] px-4 text-sm font-medium text-white">
          重试
        </button>
        <Link href="/" className="min-h-9 rounded-md border border-[var(--c-border)] px-4 text-sm leading-9 hover:border-[var(--c-accent)]">
          回到首页
        </Link>
      </div>
    </PageShell>
  );
}
