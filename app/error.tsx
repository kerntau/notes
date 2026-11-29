'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Card } from 'antd';
import { useI18n } from '@/lib/i18n';
import { PageShell } from '@/components/ui/page-shell';

const RELOAD_GUARD_KEY = 'zsb_2027_chunk_reload_at';

function isRecoverableLoadError(err: Error): boolean {
  const text = `${err?.name ?? ''} ${err?.message ?? ''}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|dynamically imported module/i.test(
    text,
  );
}

async function hardReloadClean(): Promise<void> {
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // 忽略缓存清理异常
  }
  window.location.reload();
}

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error(error);

    // 移动端发版更新或瞬时断网引发的 ChunkLoadError：自动执行一次安全刷新恢复，15 秒内不重复触发以防循环
    if (typeof window !== 'undefined' && isRecoverableLoadError(error)) {
      try {
        const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
        const now = Date.now();
        if (!last || now - last > 15_000) {
          window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
          setReloading(true);
          void hardReloadClean();
        }
      } catch {
        // 隐私模式 sessionStorage 不可用时交由用户手动刷新
      }
    }
  }, [error]);

  const detailText = [error?.name, error?.message, error?.digest ? `digest: ${error.digest}` : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <PageShell width="prose" className="py-10">
      <Card>
        <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('出错了', 'Error')}</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)]">
          {reloading
            ? t('检测到资源更新，正在自动恢复…', 'Updating page resources…')
            : t('页面加载出错', 'Something went wrong')}
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--c-fg-sub)]">
          {t(
            '多由弱网中断或站点刚发布新版本导致。请点「重试」或「强制刷新」重新载入最新资源。',
            'This is usually caused by a brief network drop or a fresh site update. Tap Retry or Force Refresh to load the latest version.',
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="primary" loading={reloading} onClick={reset}>
            {t('重试', 'Retry')}
          </Button>
          <Button
            loading={reloading}
            onClick={() => {
              setReloading(true);
              void hardReloadClean();
            }}
          >
            {t('强制刷新', 'Force Refresh')}
          </Button>
          <Link href="/">
            <Button>{t('回到首页', 'Back Home')}</Button>
          </Link>
        </div>
        {detailText && (
          <details className="mt-4 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2 text-xs text-[var(--c-muted-fg)]">
            <summary className="cursor-pointer select-none font-medium text-[var(--c-fg-sub)]">
              {t('查看错误详情（便于反馈排查）', 'Technical details')}
            </summary>
            <p className="mt-1.5 break-all font-mono leading-relaxed">{detailText}</p>
          </details>
        )}
      </Card>
    </PageShell>
  );
}
