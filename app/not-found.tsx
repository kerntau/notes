'use client';

import Link from 'next/link';
import { Button } from 'antd';
import { ArrowRight, Home, Search } from 'lucide-react';

const DESTINATIONS = [
  { href: '/eligible', title: '查可报专业', desc: '按专科目录精准匹配 2026 计划' },
  { href: '/analysis', title: '择校分析', desc: '赛道格局、同考科目与成本梯度' },
  { href: '/schools', title: '招生院校库', desc: '53 所高校全景档案与官方来源' },
  { href: '/majors', title: '本科专业库', desc: '203 个专业历年招录与考试科目' },
] as const;

export default function NotFound() {
  return (
    <div className="w-content mx-auto px-4 py-12 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-[640px] space-y-6">
        <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-6 py-10 text-center sm:px-10 sm:py-12">
          {/* 无框现代渐变微立体指南针徽标 */}
          <div className="mx-auto mb-5 flex justify-center" aria-hidden>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <defs>
                <linearGradient id="nf-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#EFF5FF" />
                  <stop offset="1" stopColor="#DBEAFE" />
                </linearGradient>
                <linearGradient id="nf-fg" x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4D8DFF" />
                  <stop offset="1" stopColor="#1D4ED8" />
                </linearGradient>
                <linearGradient id="nf-ac" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#BFDBFE" />
                  <stop offset="1" stopColor="#60A5FA" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="16" fill="url(#nf-bg)" />
              <circle cx="32" cy="32" r="17" fill="url(#nf-ac)" opacity="0.55" />
              <path d="M40.5 23.5l-4.8 12.2-12.2 4.8 4.8-12.2 12.2-4.8Z" fill="url(#nf-fg)" />
              <circle cx="32" cy="32" r="2.6" fill="#FFFFFF" />
            </svg>
          </div>

          <p className="tnum font-mono text-xs font-semibold tracking-widest text-[var(--c-accent)]">
            404 · NOT FOUND
          </p>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
            没有找到这个页面
          </h1>

          <p className="mx-auto mt-2.5 max-w-[420px] text-sm leading-6 text-[var(--c-fg-sub)]">
            该链接可能已变更或失效，也可能是对应的院校与专业档案尚未收录。你可以返回首页或直接重新检索。
          </p>

          <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row sm:items-center">
            <Link href="/" className="w-full sm:w-auto">
              <Button
                type="primary"
                size="middle"
                icon={<Home size={14} strokeWidth={2} aria-hidden />}
                className="w-full px-5 font-semibold sm:w-auto"
              >
                返回首页
              </Button>
            </Link>
            <Link href="/eligible" className="w-full sm:w-auto">
              <Button
                size="middle"
                icon={<Search size={14} strokeWidth={1.9} aria-hidden />}
                className="w-full px-5 sm:w-auto"
              >
                按专科查可报
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {DESTINATIONS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-4 py-3.5 transition-colors hover:border-[var(--c-border-strong)] hover:bg-[var(--c-bg)]"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">{item.desc}</p>
              </div>
              <ArrowRight
                size={15}
                strokeWidth={1.9}
                className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
