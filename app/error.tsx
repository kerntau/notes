'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'antd';
import {
  AlertTriangle,
  Check,
  Copy,
  Home,
  MessageCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/components/ui/cn';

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

const QUICK_LINKS = [
  { href: '/eligible', zh: '查可报', en: 'Eligibility' },
  { href: '/schools', zh: '院校库', en: 'Schools' },
  { href: '/majors', zh: '专业库', en: 'Majors' },
  { href: '/analysis', zh: '择校分析', en: 'Analysis' },
  { href: '/trends', zh: '政策趋势', en: 'Trends' },
] as const;

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t, isEn } = useI18n();
  const [reloading, setReloading] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleCopyDiagnostic = async () => {
    const info = [
      `Error: ${detailText || 'Unknown error'}`,
      typeof window !== 'undefined' ? `URL: ${window.location.href}` : '',
      typeof navigator !== 'undefined' ? `UA: ${navigator.userAgent}` : '',
      `Time: ${new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(info);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 旧版浏览器不支持剪贴板 API 时静默忽略
    }
  };

  return (
    <div data-error-boundary="true" className="relative overflow-hidden">
      {/* 顶部柔和环境光晕 */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b to-transparent',
          reloading
            ? 'from-[var(--c-accent-soft)]/75 via-[var(--c-accent-soft)]/15'
            : 'from-[var(--c-amber-soft)]/80 via-[var(--c-amber-soft)]/15',
        )}
      />

      <div className="w-content relative mx-auto px-4 py-14 sm:px-6 sm:py-20">
        {/* 严格居中的单一视觉主轴 */}
        <div className="mx-auto flex max-w-[540px] flex-col items-center text-center">
          {/* 同心圆环状态图徽 */}
          <div className="relative mb-6 flex h-20 w-20 items-center justify-center" aria-hidden>
            <span
              className={cn(
                'absolute inset-0 rounded-full border border-dashed opacity-45',
                reloading ? 'border-[var(--c-accent)]' : 'border-[var(--c-amber)]',
              )}
            />
            <span
              className={cn(
                'absolute inset-2 rounded-full',
                reloading ? 'bg-[var(--c-accent-soft)]' : 'bg-[var(--c-amber-soft)]',
              )}
            />
            <span
              className={cn(
                'relative flex h-12 w-12 items-center justify-center rounded-full border bg-[var(--c-card)] shadow-sm',
                reloading
                  ? 'border-[var(--c-accent)]/25 text-[var(--c-accent)]'
                  : 'border-[var(--c-amber)]/30 text-[var(--c-amber)]',
              )}
            >
              {reloading ? (
                <RefreshCw size={22} strokeWidth={2} className="animate-spin" />
              ) : (
                <AlertTriangle size={22} strokeWidth={2} />
              )}
            </span>
          </div>

          <span
            className={cn(
              'mb-2.5 inline-flex items-center rounded-full border px-3 py-0.5 font-mono text-xs font-semibold',
              reloading
                ? 'border-[var(--c-accent)]/25 bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                : 'border-[var(--c-amber)]/25 bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
            )}
          >
            {reloading ? t('正在同步最新资源', 'SYNCING UPDATE') : t('页面加载受阻', 'RECOVERY')}
          </span>

          <h1 className="text-balance text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
            {reloading
              ? t('检测到站点更新，正在自动恢复…', 'Updating page resources…')
              : t('页面加载出错', 'Something went wrong')}
          </h1>

          <p className="mt-2.5 max-w-[44ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {t(
              '通常由弱网中断或站点刚发版、旧缓存未同步导致，点击「强制刷新」即可清除旧缓存并恢复正常。',
              'Usually caused by a brief network drop or stale cache after a release. Tap Force Refresh to clear old cache and recover.',
            )}
          </p>

          {/* 居中主操作栏 */}
          <div className="mt-7 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <Button
              type="primary"
              size="large"
              loading={reloading}
              icon={<RefreshCw size={15} strokeWidth={2} aria-hidden />}
              onClick={() => {
                setReloading(true);
                void hardReloadClean();
              }}
              className="w-full px-6 font-semibold sm:w-auto"
            >
              {t('强制刷新', 'Force Refresh')}
            </Button>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
              <Button
                size="large"
                loading={reloading}
                icon={<RotateCcw size={15} strokeWidth={1.9} aria-hidden />}
                onClick={reset}
                className="w-full sm:w-auto"
              >
                {t('原地重试', 'Retry')}
              </Button>
              <Link href="/" className="w-full sm:w-auto">
                <Button
                  size="large"
                  icon={<Home size={15} strokeWidth={1.9} aria-hidden />}
                  className="w-full sm:w-auto"
                >
                  {t('回到首页', 'Home')}
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* 底部轻量化导航条 + 折叠诊断区 */}
        <div className="mx-auto mt-12 max-w-[600px] space-y-5 sm:mt-14">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[var(--c-border)] pt-6 text-xs text-[var(--c-fg-sub)]">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-[var(--c-accent)]"
              >
                {isEn ? item.en : item.zh}
              </Link>
            ))}
          </div>

          {detailText && (
            <details className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] text-xs">
              <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-4 py-3 font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)]">
                <span>{t('查看技术诊断信息', 'Technical details')}</span>
                <span className="font-mono text-[var(--c-muted-fg)]">{error?.name || 'Error'}</span>
              </summary>
              <div className="space-y-3 border-t border-[var(--c-border)] bg-[var(--c-bg)]/60 px-4 py-3.5">
                <p className="break-all font-mono leading-relaxed text-[var(--c-muted-fg)]">
                  {detailText}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[var(--c-muted-fg)]">
                    <MessageCircle size={13} strokeWidth={1.85} className="text-[var(--c-accent)]" aria-hidden />
                    {t('如仍复现，请反馈至 ', 'Still failing? Report via ')}
                    <span className="font-mono font-semibold text-[var(--c-accent)]">
                      {t('微信 COTWIKI', 'WeChat COTWIKI')}
                    </span>
                  </span>
                  <Button
                    size="small"
                    icon={copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                    onClick={handleCopyDiagnostic}
                  >
                    {copied ? t('已复制', 'Copied') : t('复制诊断信息', 'Copy Details')}
                  </Button>
                </div>
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
