'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { Details } from '@/components/ui/details';
import { AlertTriangle, Check, Copy, Home, MessageCircle, RefreshCw, RotateCcw } from '@/components/ui/icons';
import { WechatContactButton } from '@/components/promo-modal';
import { isRecoverableChunkError, recoverFromChunkError } from '@/lib/chunk-recovery';

const QUICK_LINKS = [
  { href: '/eligible', label: '查可报' },
  { href: '/analysis', label: '择校分析' },
  { href: '/schools', label: '院校库' },
  { href: '/majors', label: '专业库' },
  { href: '/trends', label: '政策与趋势' },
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
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    console.error(error);

    // 发版切换、WebView 陈旧缓存或瞬时断网引发的 chunk 错配：自动清缓存整页刷新恢复（15 秒内防循环）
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
      setCopyFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div data-error-boundary="true" className="w-content mx-auto px-4 py-12 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-[580px] space-y-5">
        <Panel flush>
          <div className="px-5 py-8 text-center sm:px-10 sm:py-10">
            <div className="mx-auto mb-5 flex justify-center" aria-hidden>
              {reloading ? (
                <RefreshCw className="animate-spin text-[var(--c-accent)]" size={52} />
              ) : (
                <AlertTriangle className="text-[var(--c-amber)]" size={52} />
              )}
            </div>

            <p className="font-mono text-xs font-semibold tracking-wider text-[var(--c-amber)]">
              {reloading ? '正在加载最新版本' : '页面恢复'}
            </p>

            <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
              {reloading ? '检测到站点更新，正在自动恢复…' : '暂时无法打开此页'}
            </h1>

            <p className="mx-auto mt-2.5 max-w-[420px] text-sm leading-6 text-[var(--c-fg-sub)]">
              请检查网络连接后重试。如果页面仍然打不开，可以强制刷新以加载最新资源。
            </p>

            <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row sm:items-center">
              <Button onClick={() => {
                  setReloading(true);
                  void recoverFromChunkError({ force: true });
                }} className="w-full sm:w-auto" disabled={reloading} aria-busy={reloading}>
                <RefreshCw size={14} strokeWidth={2} aria-hidden />强制刷新
              </Button>
              {!recoverable && (
                <Button onClick={reset} className="w-full sm:w-auto" variant="outline">
                  <RotateCcw size={14} strokeWidth={1.9} aria-hidden />重试当前页
                </Button>
              )}
              <Button className="w-full sm:w-auto" variant="outline" asChild>
                <Link href="/"><Home size={14} strokeWidth={1.9} aria-hidden />返回首页</Link>
              </Button>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-1.5 border-t border-[var(--c-border)] pt-5">
              {QUICK_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-md bg-[var(--c-bg)] px-3 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </Panel>

        {detailText && (
          <Details trigger="技术诊断详情与问题反馈" defaultIsOpen={false}>
            <div className="space-y-3 text-xs">
              <p className="break-all rounded-md bg-[var(--c-bg)] px-3 py-2 font-mono leading-5 text-[var(--c-fg-sub)]">
                {detailText}
              </p>
              {copyFailed && <p role="status">无法自动复制，请选中上方信息手动复制。</p>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button onClick={handleCopyDiagnostic} variant="outline" size="sm">
                  {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}{copied ? '已复制诊断信息' : '复制诊断信息'}
                </Button>
                <span className="inline-flex items-center gap-1 text-[var(--c-muted-fg)]">
                  <MessageCircle size={12} aria-hidden />
                  <span>持续异常可反馈：</span>
                  <WechatContactButton defaultTab="wechat" />
                </span>
              </div>
            </div>
          </Details>
        )}
      </div>
    </div>
  );
}
