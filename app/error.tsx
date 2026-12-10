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
import { cn } from '@/components/ui/cn';
import { WechatContactButton } from '@/components/promo-modal';
import { isRecoverableChunkError, recoverFromChunkError } from '@/lib/chunk-recovery';

const QUICK_LINKS = [
  { href: '/eligible', label: '查可报' },
  { href: '/schools', label: '院校库' },
  { href: '/majors', label: '专业库' },
  { href: '/analysis', label: '择校分析' },
  { href: '/trends', label: '政策趋势' },
] as const;

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const recoverable = isRecoverableChunkError(error);
  const [reloading, setReloading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error(error);

    // 发版切换、WebView 陈旧缓存或瞬时断网引发的 chunk / 导出错配：自动清缓存整页刷新恢复（15 秒内防循环）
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
    <div data-error-boundary="true" className="w-content mx-auto px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto flex max-w-[540px] flex-col items-center text-center">
        <div
          aria-hidden
          className={cn(
            'mb-5 flex h-14 w-14 items-center justify-center rounded-md border bg-[var(--c-card)] shadow-[var(--shadow-sm)]',
            reloading
              ? 'border-[var(--c-accent)]/45 text-[var(--c-accent)]'
              : 'border-[var(--c-amber)]/45 text-[var(--c-amber)]',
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
            'mb-2.5 inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 font-mono text-xs font-semibold',
            reloading
              ? 'border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
              : 'border-[var(--c-amber)]/40 bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'inline-block h-1.5 w-1.5 rounded-full',
              reloading ? 'bg-[var(--c-accent)]' : 'bg-[var(--c-amber)]',
            )}
          />
          {reloading ? '正在同步最新资源' : '页面加载受阻'}
        </span>

        <h1 className="text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
          {reloading ? '检测到站点更新，正在自动恢复…' : '页面加载出错'}
        </h1>

        <p className="mt-2 max-w-[44ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">
          通常由弱网中断或站点刚发版、旧缓存未同步导致，点击「强制刷新」即可清除旧缓存并恢复正常。
        </p>

        <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Button
            type="primary"
            size="large"
            loading={reloading}
            icon={<RefreshCw size={15} strokeWidth={2} aria-hidden />}
            onClick={() => {
              setReloading(true);
              void recoverFromChunkError({ force: true });
            }}
            className="w-full px-6 font-semibold sm:w-auto"
          >
            强制刷新
          </Button>
          {!recoverable && (
            <Button
              size="large"
              icon={<RotateCcw size={15} strokeWidth={1.9} aria-hidden />}
              onClick={reset}
              className="w-full px-5 sm:w-auto"
            >
              重试当前页
            </Button>
          )}
          <Link href="/" className="w-full sm:w-auto">
            <Button
              size="large"
              icon={<Home size={15} strokeWidth={1.9} aria-hidden />}
              className="w-full px-5 sm:w-auto"
            >
              回到首页
            </Button>
          </Link>
        </div>

        {detailText && (
          <details className="mt-6 w-full rounded-md border border-[var(--c-border)] bg-[var(--c-card)] text-left text-xs">
            <summary className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 font-medium text-[var(--c-fg-sub)] select-none hover:text-[var(--c-fg)]">
              <span>查看技术诊断详情</span>
              <span className="font-mono text-[var(--c-muted-fg)]">点击展开</span>
            </summary>
            <div className="space-y-2.5 border-t border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-3">
              <p className="break-all font-mono leading-5 text-[var(--c-fg-sub)]">{detailText}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="small"
                  icon={copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  onClick={handleCopyDiagnostic}
                >
                  {copied ? '已复制诊断信息' : '复制诊断信息'}
                </Button>
                <span className="inline-flex items-center gap-1 text-[var(--c-muted-fg)]">
                  <MessageCircle size={12} aria-hidden />
                  <span>持续报错请反馈：</span>
                  <WechatContactButton defaultTab="wechat" />
                </span>
              </div>
            </div>
          </details>
        )}

        <div className="mt-8 w-full border-t border-[var(--c-border)] pt-5">
          <p className="mb-2.5 text-xs text-[var(--c-muted-fg)]">或直接前往常用入口</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-1.5 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
