'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button, Card } from 'antd';
import { PageShell } from '@/components/ui/page-shell';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <PageShell width="prose" className="py-10">
      <Card>
        <p className="text-xs font-medium text-[var(--c-muted-fg)]">出错了</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)]">页面加载出错</h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--c-fg-sub)]">
          可以重试；若持续失败，请刷新页面。数据查询失败时，筛选控件仍可继续调整。
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="primary" onClick={reset}>重试</Button>
          <Link href="/"><Button>回到首页</Button></Link>
        </div>
      </Card>
    </PageShell>
  );
}
