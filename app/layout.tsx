import type { Metadata } from 'next';
import Link from 'next/link';
import { ColorSchemeScript } from '@mantine/core';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { withBase } from '@/lib/bi/base-path';

export const metadata: Metadata = {
  title: {
    default: '湖北专升本数据站',
    template: '%s | 湖北专升本数据站',
  },
  description: '湖北省普通专升本（统招）2016—2026 年政策、招生、院校、专业与考试数据，支持自由查询、图表分析与本地看板。',
  manifest: withBase('/site.webmanifest'),
  icons: { icon: withBase('/favicon.ico'), apple: withBase('/apple-touch-icon.png') },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" suppressHydrationWarning>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <footer className="site-footer">
              <div className="mx-auto w-full max-w-[1600px] px-4">
                <p>
                  数据口径：计划数 ≠ 录取人数，报名人数 ≠ 审核通过人数；2022—2026 年计划与报名总数多为第三方统计，已在指标与明细中标注；
                  缺失显示「未公布」，不按 0 计；不收录真题、样题或回忆版试题。
                </p>
                <p className="mt-1">
                  <Link href="/quality">数据质量</Link>
                  <span className="mx-1.5">·</span>
                  <Link href="/sources">来源清单</Link>
                  <span className="mx-1.5">·</span>
                  <Link href="/policy">年度政策</Link>
                  <span className="mx-1.5">·</span>
                  <span>本站为纯静态站点，所有查询与计算在浏览器本地完成。</span>
                </p>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
