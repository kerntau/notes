'use client';

import Link from 'next/link';
import { Button } from 'antd';
import { BarChart3, BookOpen, Building2, Home, SearchCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

const DESTINATIONS = [
  {
    href: '/eligible',
    Icon: SearchCheck,
    zhTitle: '查可报专业',
    enTitle: 'Eligibility',
    zhDesc: '专科目录精准匹配',
    enDesc: 'Associate major match',
  },
  {
    href: '/schools',
    Icon: Building2,
    zhTitle: '招生院校库',
    enTitle: 'Universities',
    zhDesc: '53 所高校历年档案',
    enDesc: '53 university profiles',
  },
  {
    href: '/majors',
    Icon: BookOpen,
    zhTitle: '本科专业库',
    enTitle: 'Majors',
    zhDesc: '203 个专业与科目',
    enDesc: '203 majors & exams',
  },
  {
    href: '/trends',
    Icon: BarChart3,
    zhTitle: '政策与趋势',
    enTitle: 'Trends',
    zhDesc: '11 年招录与分数线',
    enDesc: '11-yr trends & cutoffs',
  },
] as const;

export default function NotFound() {
  const { t, isEn } = useI18n();

  return (
    <div className="relative overflow-hidden">
      {/* 顶部柔和径向光晕，打破空白单调感 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[var(--c-accent-soft)]/70 via-[var(--c-accent-soft)]/15 to-transparent"
      />

      <div className="w-content relative mx-auto px-4 py-14 sm:px-6 sm:py-20">
        {/* 严格居中的视觉主轴 */}
        <div className="mx-auto flex max-w-[540px] flex-col items-center text-center">
          {/* 建筑感 404 矢量字标 + 细线标尺 */}
          <div className="relative mb-5 select-none" aria-hidden>
            <svg
              viewBox="0 0 260 96"
              className="h-20 w-auto sm:h-24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <line x1="12" y1="84" x2="248" y2="84" stroke="var(--c-border-strong)" strokeWidth="1" strokeDasharray="3 4" />
              <circle cx="130" cy="46" r="34" stroke="var(--c-accent)" strokeOpacity="0.18" strokeWidth="1.25" strokeDasharray="4 4" />
              <text
                x="130"
                y="68"
                textAnchor="middle"
                fill="var(--c-accent)"
                fillOpacity="0.92"
                fontFamily="var(--font-mono)"
                fontWeight="800"
                fontSize="68"
                letterSpacing="-3"
              >
                404
              </text>
            </svg>
          </div>

          <h1 className="text-balance text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
            {t('没有找到这个页面', 'Page Not Found')}
          </h1>

          <p className="mt-2.5 max-w-[42ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {t(
              '该链接可能已失效，或对应的院校与专业档案不存在。',
              'This link may have expired, or the university / major profile does not exist.',
            )}
          </p>

          <div className="mt-7 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <Link href="/" className="w-full sm:w-auto">
              <Button
                type="primary"
                size="large"
                icon={<Home size={15} strokeWidth={2} aria-hidden />}
                className="w-full px-6 font-semibold sm:w-auto"
              >
                {t('回到首页', 'Back Home')}
              </Button>
            </Link>
            <Link href="/eligible" className="w-full sm:w-auto">
              <Button
                size="large"
                icon={<SearchCheck size={15} strokeWidth={1.9} aria-hidden />}
                className="w-full px-5 sm:w-auto"
              >
                {t('按专科查可报', 'Check Eligibility')}
              </Button>
            </Link>
          </div>
        </div>

        {/* 底部四列对称直达入口 */}
        <div className="w-prose mx-auto mt-12 sm:mt-16">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--c-border)]" aria-hidden />
            <span className="text-xs font-medium text-[var(--c-muted-fg)]">
              {t('快速前往核心查询', 'Quick Navigation')}
            </span>
            <span className="h-px flex-1 bg-[var(--c-border)]" aria-hidden />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {DESTINATIONS.map(({ href, Icon, zhTitle, enTitle, zhDesc, enDesc }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-3.5 py-4 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--c-accent)]/40 hover:shadow-sm"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--c-accent-soft)] text-[var(--c-accent)] transition-colors group-hover:bg-[var(--c-accent)] group-hover:text-white">
                  <Icon size={18} strokeWidth={1.9} aria-hidden />
                </span>
                <p className="mt-3 text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                  {isEn ? enTitle : zhTitle}
                </p>
                <p className="mt-1 text-xs text-[var(--c-muted-fg)]">
                  {isEn ? enDesc : zhDesc}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
