import type { Metadata } from 'next';
import { Geist, Noto_Sans_SC, Plus_Jakarta_Sans } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { PwaManager } from '@/components/pwa-manager';
import { SkipLink } from '@/components/ui/skip-link';
import { withBase } from '@/lib/zsb/base-path';
import { UI_INIT_SCRIPT } from '@/lib/ui-settings-script';

/** 英文与拉丁正文字体：几何温润，与中文黑体重心自然衔接 */
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-latin',
  display: 'swap',
});

/** 精密数据与数字字体：挺拔锐利，原生 tabular-nums 等宽对齐 */
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-num',
  display: 'swap',
});

/** 中文字体：思源黑体 Variable 可变字体，全字重细腻平滑、跨平台告别微软雅黑 */
const notoSansSC = Noto_Sans_SC({
  subsets: ['latin'],
  variable: '--font-noto-sc',
  display: 'swap',
});

const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
).trim();
const ogImagePath = withBase('/og-image.png');
const ogImageUrl = rawSiteUrl ? new URL(ogImagePath, rawSiteUrl).toString() : ogImagePath;
const ogAlt = '2027 湖北专升本 · 院校与专业招录全景查询';

export const metadata: Metadata = {
  ...(rawSiteUrl ? { metadataBase: new URL(rawSiteUrl) } : {}),
  title: {
    default: '2027 湖北专升本',
    template: '%s · 2027 湖北专升本',
  },
  description: '2027 年湖北省普通专升本考试倒计时、专业报考查询、53 所院校与历年分专业人数、分数线、报录比及政策指南。',
  manifest: withBase('/site.webmanifest'),
  icons: {
    icon: [
      { url: withBase('/logo.svg'), type: 'image/svg+xml' },
      { url: withBase('/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon.ico') },
    ],
    apple: withBase('/apple-touch-icon.png'),
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: '2027 湖北专升本',
    title: ogAlt,
    description: '收录 48 所在招高校（公办 17 · 民办 31）、203 个本科专业、811 专科目录与 2016—2026 历年计划、网报、报录比及分数线。',
  },
  twitter: {
    card: 'summary_large_image',
    title: ogAlt,
    description: '48 所在招高校 · 203 个本科专业 · 2016—2026 历年计划、网报、报录比与分数线查询。',
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" data-theme="light" className={`${plusJakarta.variable} ${geist.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <head>
        <meta property="og:image" content={ogImageUrl} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={ogAlt} />
        <meta name="twitter:image" content={ogImageUrl} />
        <meta name="twitter:image:alt" content={ogAlt} />
        <script dangerouslySetInnerHTML={{ __html: UI_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <SkipLink />
            <SiteHeader />
            <div id="main-content" className="flex-1" tabIndex={-1}>{children}</div>
            <SiteFooter />
            <MobileTabBar />
            <PwaManager />
          </div>
        </Providers>
      </body>
    </html>
  );
}
