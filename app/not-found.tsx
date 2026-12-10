'use client';

import Link from 'next/link';
import { Button } from 'antd';
import { BarChart3, BookOpen, Building2, Home, SearchCheck } from 'lucide-react';

const DESTINATIONS = [
  {
    href: '/eligible',
    Icon: SearchCheck,
    title: '查可报专业',
    desc: '专科目录精准匹配',
  },
  {
    href: '/schools',
    Icon: Building2,
    title: '招生院校库',
    desc: '53 所高校历年档案',
  },
  {
    href: '/majors',
    Icon: BookOpen,
    title: '本科专业库',
    desc: '203 个专业与科目',
  },
  {
    href: '/trends',
    Icon: BarChart3,
    title: '政策与趋势',
    desc: '11 年招录与分数线',
  },
] as const;

export default function NotFound() {
  return (
    <div className="w-content mx-auto px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto flex max-w-[540px] flex-col items-center text-center">
        <div className="mb-4 select-none" aria-hidden>
          <svg
            viewBox="0 0 260 88"
            className="h-18 w-auto sm:h-22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line
              x1="12"
              y1="78"
              x2="248"
              y2="78"
              stroke="var(--c-border-strong)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <text
              x="130"
              y="62"
              textAnchor="middle"
              fill="var(--c-accent)"
              fontFamily="var(--font-inter), ui-sans-serif, system-ui, sans-serif"
              fontWeight="700"
              fontSize="64"
              letterSpacing="-2"
            >
              404
            </text>
          </svg>
        </div>

        <h1 className="text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
          没有找到这个页面
        </h1>

        <p className="mt-2 max-w-[42ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">
          该链接可能已失效，或对应的院校与专业档案不存在。
        </p>

        <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <Link href="/" className="w-full sm:w-auto">
            <Button
              type="primary"
              size="large"
              icon={<Home size={15} strokeWidth={2} aria-hidden />}
              className="w-full px-6 font-semibold sm:w-auto"
            >
              回到首页
            </Button>
          </Link>
          <Link href="/eligible" className="w-full sm:w-auto">
            <Button
              size="large"
              icon={<SearchCheck size={15} strokeWidth={1.9} aria-hidden />}
              className="w-full px-5 sm:w-auto"
            >
              按专科查可报
            </Button>
          </Link>
        </div>
      </div>

      <div className="w-prose mx-auto mt-10 sm:mt-14">
        <div className="mb-3 flex items-center gap-3">
          <span className="h-px flex-1 bg-[var(--c-border)]" aria-hidden />
          <span className="text-xs font-medium text-[var(--c-muted-fg)]">快速前往核心查询</span>
          <span className="h-px flex-1 bg-[var(--c-border)]" aria-hidden />
        </div>

        <div className="grid grid-cols-2 overflow-hidden rounded-md border border-[var(--c-border)] bg-[var(--c-card)] sm:grid-cols-4">
          {DESTINATIONS.map(({ href, Icon, title, desc }, idx) => (
            <Link
              key={href}
              href={href}
              className={`group flex flex-col items-center px-3.5 py-4 text-center text-[var(--c-fg)] transition-colors hover:bg-[var(--c-bg)] ${
                idx % 2 === 1 ? 'border-l border-[var(--c-border)]' : idx === 2 ? 'sm:border-l sm:border-[var(--c-border)]' : ''
              } ${idx >= 2 ? 'border-t border-[var(--c-border)] sm:border-t-0' : ''}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--c-accent)]/30 bg-[var(--c-accent-soft)] text-[var(--c-accent)] transition-colors group-hover:border-[var(--c-accent)]">
                <Icon size={17} strokeWidth={1.9} aria-hidden />
              </span>
              <p className="mt-2.5 text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                {title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">{desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
