'use client';

// PWA Service Worker 注册、离线状态感知与 manifest.json 数据版本更新轻提示。

import { useEffect, useState } from 'react';
import { Button } from 'antd';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';

const DATA_VERSION_KEY = 'zsb_2027_data_ver';

export function PwaManager() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // 生产静态站点注册 Service Worker（避免 dev 热更新冲突）
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(withBase('/sw.js'), { scope: withBase('/') })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateReady(true);
              }
            });
          });
        })
        .catch(() => {});
    }

    // 检查 manifest.json 数据版本是否变化
    const checkVersion = () => {
      if (!navigator.onLine) return;
      fetch(withBase('/data/manifest.json'), { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .then((m: { version?: string } | null) => {
          if (!m?.version) return;
          try {
            const prev = window.localStorage.getItem(DATA_VERSION_KEY);
            if (prev && prev !== m.version) {
              setUpdateReady(true);
            }
            window.localStorage.setItem(DATA_VERSION_KEY, m.version);
          } catch {}
        })
        .catch(() => {});
    };

    const timer = window.setTimeout(checkVersion, 3000);
    window.addEventListener('focus', checkVersion);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('focus', checkVersion);
    };
  }, []);

  if (dismissed || (!offline && !updateReady)) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] px-3.5 py-2 text-xs md:bottom-5"
    >
      {updateReady ? (
        <>
          <RefreshCw size={14} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
          <span className="text-[var(--c-fg)]">
            {t('招考数据已更新，刷新获取最新内容', 'Admissions data updated. Refresh to load.')}
          </span>
          <Button
            type="primary"
            size="small"
            onClick={() => window.location.reload()}
          >
            {t('刷新', 'Reload')}
          </Button>
        </>
      ) : (
        <>
          <WifiOff size={14} strokeWidth={2} className="shrink-0 text-[var(--c-amber)]" aria-hidden />
          <span className="text-[var(--c-fg-sub)]">
            {t('当前处于离线模式，正在使用本地缓存数据', 'Offline mode — showing cached local data')}
          </span>
        </>
      )}
      <button
        type="button"
        aria-label={t('关闭提示', 'Dismiss')}
        onClick={() => setDismissed(true)}
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
      >
        <X size={14} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
