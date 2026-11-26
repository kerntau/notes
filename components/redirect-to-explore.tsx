'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** 旧的按表分页已并入数据台，保留地址做客户端跳转，避免老链接 404。 */
export function RedirectToExplore({ dataset }: { dataset?: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(dataset ? `/explore?ds=${dataset}` : '/explore');
  }, [dataset, router]);
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-16 text-center text-sm text-[var(--c-muted-fg)]">
      正在前往数据台…
    </main>
  );
}