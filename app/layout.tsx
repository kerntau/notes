import type { Metadata } from 'next';
import Link from 'next/link';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { withBase } from '@/lib/zsb/base-path';

export const metadata: Metadata = {
  title: {
    default: '2027 湖北专升本',
    template: '%s · 2027 湖北专升本',
  },
  description: '2027 年湖北省普通专升本考试倒计时、专业报考查询、53 所院校与历年分专业人数、报录比及政策指南。',
  manifest: withBase('/site.webmanifest'),
  icons: {
    icon: [
      { url: withBase('/logo.svg'), type: 'image/svg+xml' },
      { url: withBase('/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon.ico') },
    ],
    apple: withBase('/apple-touch-icon.png'),
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <a href="#main-content" className="skip-link">跳到主要内容</a>
            <SiteHeader />
            <div id="main-content" className="flex-1" tabIndex={-1}>{children}</div>
            <footer className="mt-14 border-t border-[var(--c-border)] bg-[var(--c-card)]">
              <div className="w-wide flex flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-[var(--c-muted-fg)] sm:px-8">
                <div className="flex items-center gap-2.5">
                  <img src={withBase('/logo.svg')} alt="" width={20} height={20} className="h-5 w-5 shrink-0" />
                  <span className="font-semibold text-[var(--c-fg)]">2027 湖北专升本</span>
                  <span className="hidden sm:inline">· 湖北省普通全日制专升本招考数据与政策查询</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <Link href="/eligible" className="transition-colors hover:text-[var(--c-fg)]">查可报</Link>
                  <Link href="/schools" className="transition-colors hover:text-[var(--c-fg)]">院校库</Link>
                  <Link href="/majors" className="transition-colors hover:text-[var(--c-fg)]">专业库</Link>
                  <Link href="/trends" className="transition-colors hover:text-[var(--c-fg)]">政策与趋势</Link>
                </div>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
