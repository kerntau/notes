'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Collapse } from 'antd';
import { Check, Copy, Home, MessageCircle, RefreshCw, RotateCcw } from 'lucide-react';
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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 旧版浏览器不支持剪贴板 API 时静默忽略
    }
  };

  return (
    <div data-error-boundary="true" className="w-content mx-auto px-4 py-12 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-[580px] space-y-5">
        <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-6 py-10 text-center sm:px-10 sm:py-12">
          {/* 无框现代渐变微立体状态图标 */}
          <div className="mx-auto mb-5 flex justify-center" aria-hidden>
            {reloading ? (
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <defs>
                  <linearGradient id="er-bg-b" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#EFF5FF" />
                    <stop offset="1" stopColor="#DBEAFE" />
                  </linearGradient>
                  <linearGradient id="er-fg-b" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#4D8DFF" />
                    <stop offset="1" stopColor="#1D4ED8" />
                  </linearGradient>
                </defs>
                <rect width="64" height="64" rx="16" fill="url(#er-bg-b)" />
                <g className="origin-center animate-spin">
                  <path
                    d="M46 32a14 14 0 0 1-24.2 9.5M18 32a14 14 0 0 1 24.2-9.5"
                    stroke="url(#er-fg-b)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M43 17v6.5h-6.5M21 47v-6.5h6.5"
                    stroke="url(#er-fg-b)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </svg>
            ) : (
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <defs>
                  <linearGradient id="er-bg-a" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FFF8EB" />
                    <stop offset="1" stopColor="#FDE7C2" />
                  </linearGradient>
                  <linearGradient id="er-fg-a" x1="18" y1="14" x2="46" y2="50" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#F59E0B" />
                    <stop offset="1" stopColor="#C2410C" />
                  </linearGradient>
                </defs>
                <rect width="64" height="64" rx="16" fill="url(#er-bg-a)" />
                <path
                  d="M32 16L49 46a2.5 2.5 0 0 1-2.2 3.8H17.2A2.5 2.5 0 0 1 15 46L32 16Z"
                  fill="url(#er-fg-a)"
                />
                <path d="M32 27v9.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="32" cy="42.5" r="2.1" fill="#FFFFFF" />
              </svg>
            )}
          </div>

          <p className="font-mono text-xs font-semibold tracking-wider text-[var(--c-amber)]">
            {reloading ? 'SYNCING RESOURCES' : 'PAGE RECOVERY'}
          </p>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
            {reloading ? '检测到站点更新，正在自动恢复…' : '页面加载暂时受阻'}
          </h1>

          <p className="mx-auto mt-2.5 max-w-[420px] text-sm leading-6 text-[var(--c-fg-sub)]">
            通常由弱网中断或站点更新后浏览器旧缓存未同步引起，点击「强制刷新」即可清除旧缓存并恢复。
          </p>

          <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row sm:items-center">
            <Button
              type="primary"
              size="middle"
              loading={reloading}
              icon={<RefreshCw size={14} strokeWidth={2} aria-hidden />}
              onClick={() => {
                setReloading(true);
                void recoverFromChunkError({ force: true });
              }}
              className="w-full px-5 font-semibold sm:w-auto"
            >
              强制刷新
            </Button>
            {!recoverable && (
              <Button
                size="middle"
                icon={<RotateCcw size={14} strokeWidth={1.9} aria-hidden />}
                onClick={reset}
                className="w-full px-4 sm:w-auto"
              >
                重试当前页
              </Button>
            )}
            <Link href="/" className="w-full sm:w-auto">
              <Button
                size="middle"
                icon={<Home size={14} strokeWidth={1.9} aria-hidden />}
                className="w-full px-4 sm:w-auto"
              >
                返回首页
              </Button>
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-1.5 border-t border-[var(--c-border)] pt-5">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md bg-[var(--c-bg)] px-3 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {detailText && (
          <Collapse
            size="small"
            items={[
              {
                key: 'diag',
                label: <span className="text-xs font-medium text-[var(--c-fg-sub)]">技术诊断详情与问题反馈</span>,
                children: (
                  <div className="space-y-3 text-xs">
                    <p className="break-all rounded-md bg-[var(--c-bg)] px-3 py-2 font-mono leading-5 text-[var(--c-fg-sub)]">
                      {detailText}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button
                        size="small"
                        icon={copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                        onClick={handleCopyDiagnostic}
                      >
                        {copied ? '已复制诊断信息' : '复制诊断信息'}
                      </Button>
                      <span className="inline-flex items-center gap-1 text-[var(--c-muted-fg)]">
                        <MessageCircle size={12} aria-hidden />
                        <span>持续异常可反馈：</span>
                        <WechatContactButton defaultTab="wechat" />
                      </span>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}
