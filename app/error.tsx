'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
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
import { isRecoverableChunkError, recoverFromChunkError } from '@/lib/chunk-recovery';
import { withBase } from '@/lib/zsb/base-path';

const QUICK_LINKS = [
  { href: '/eligible', zh: '查可报', en: 'Eligibility' },
  { href: '/schools', zh: '院校库', en: 'Schools' },
  { href: '/majors', zh: '专业库', en: 'Majors' },
  { href: '/analysis', zh: '择校分析', en: 'Analysis' },
  { href: '/trends', zh: '政策趋势', en: 'Trends' },
] as const;

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t, isEn } = useI18n();
  const recoverable = isRecoverableChunkError(error);
  const [reloading, setReloading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error(error);

    // 发版切换或瞬时断网引发的 chunk / 模块导出错配：立即进入恢复态并整页清缓存重载，15 秒内不重复触发以防循环
    if (typeof window === 'undefined' || !recoverable) return;
    setReloading(true);
    void recoverFromChunkError().then((triggered) => {
      if (!triggered) setReloading(false);
    });
  }, [error, recoverable]);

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
    <div data-error-boundary="true" className="w-content mx-auto px-4 py-10 sm:px-7 sm:py-16 lg:px-10 xl:px-12">
      {/* 严格居中的现代数据编辑主轴：无渐变光晕、方角细框 */}
      <div className="mx-auto flex max-w-[540px] flex-col items-center text-center">
        <div
          aria-hidden
          className={cn(
            'mb-5 flex h-14 w-14 items-center justify-center rounded-sm border bg-[var(--c-card)]',
            reloading
              ? 'border-[var(--c-accent)]/50 text-[var(--c-accent)]'
              : 'border-[var(--c-amber)]/50 text-[var(--c-amber)]',
          )}
        >
          {reloading ? (
            <RefreshCw size={24} strokeWidth={2} className="animate-spin" />
          ) : (
            <AlertTriangle size={24} strokeWidth={2} />
          )}
        </div>

        <span
          className={cn(
            'mb-2.5 inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs font-semibold',
            reloading
              ? 'border-[var(--c-accent)]/45 text-[var(--c-accent)]'
              : 'border-[var(--c-amber)]/45 text-[var(--c-amber)]',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'inline-block h-1.5 w-1.5 rounded-full',
              reloading ? 'bg-[var(--c-accent)]' : 'bg-[var(--c-amber)]',
            )}
          />
          {reloading ? t('正在同步最新资源', 'SYNCING UPDATE') : t('页面加载受阻', 'RECOVERY')}
        </span>

        <h1 className="text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
          {reloading
            ? t('检测到站点更新，正在自动恢复…', 'Updating page resources…')
            : t('页面加载出错', 'Something went wrong')}
        </h1>

        <p className="mt-2 max-w-[44ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">
          {t(
            '通常由弱网中断或站点刚发版、旧缓存未同步导致，点击「强制刷新」即可清除旧缓存并恢复正常。',
            'Usually caused by a brief network drop or stale cache after a release. Tap Force Refresh to clear old cache and recover.',
          )}
        </p>

        {/* 居中主操作栏 */}
        <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Button
            variant="navy"
            size="large"
            loading={reloading}
            icon={<RefreshCw size={15} strokeWidth={2} aria-hidden />}
            onClick={() => {
              setReloading(true);
              void recoverFromChunkError({ force: true });
            }}
            className="w-full px-6 font-semibold sm:w-auto"
          >
            {t('强制刷新', 'Force Refresh')}
          </Button>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
            <Button
              variant="secondary"
              size="large"
              loading={reloading}
              icon={<RotateCcw size={15} strokeWidth={1.9} aria-hidden />}
              onClick={() => {
                if (recoverable) {
                  setReloading(true);
                  void recoverFromChunkError({ force: true });
                } else {
                  reset();
                }
              }}
              className="w-full sm:w-auto"
            >
              {t('原地重试', 'Retry')}
            </Button>
            {recoverable ? (
              <a href={withBase('/')} className="w-full sm:w-auto">
                <Button
                  variant="secondary"
                  size="large"
                  icon={<Home size={15} strokeWidth={1.9} aria-hidden />}
                  className="w-full sm:w-auto"
                >
                  {t('回到首页', 'Home')}
                </Button>
              </a>
            ) : (
              <Link href="/" className="w-full sm:w-auto">
                <Button
                  variant="secondary"
                  size="large"
                  icon={<Home size={15} strokeWidth={1.9} aria-hidden />}
                  className="w-full sm:w-auto"
                >
                  {t('回到首页', 'Home')}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 底部轻量化导航条 + 折叠诊断区 */}
      <div className="mx-auto mt-10 max-w-[600px] space-y-5 sm:mt-14">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[var(--c-border)] pt-5 text-sm">
          {QUICK_LINKS.map((item) =>
            recoverable ? (
              <a
                key={item.href}
                href={withBase(`${item.href}/`)}
                className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                {isEn ? item.en : item.zh}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                {isEn ? item.en : item.zh}
              </Link>
            ),
          )}
        </div>

        {detailText && (
          <details className="rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] text-xs">
            <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-4 py-3 font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)]">
              <span>{t('查看技术诊断信息', 'Technical details')}</span>
              <span className="font-mono text-[var(--c-muted-fg)]">{error?.name || 'Error'}</span>
            </summary>
            <div className="space-y-3 border-t border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3.5">
              <p className="break-all font-mono leading-relaxed text-[var(--c-muted-fg)]">
                {detailText}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--c-muted-fg)]">
                  <MessageCircle size={13} strokeWidth={1.85} className="text-[var(--c-accent)]" aria-hidden />
                  {t('如仍复现，请反馈至 ', 'Still failing? Report via ')}
                  <span className="font-mono font-semibold text-[var(--c-accent)]">
                    {t('微信 ouoinaa', 'WeChat ouoinaa')}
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
  );
}
