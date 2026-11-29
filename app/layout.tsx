import type { Metadata } from 'next';
import { Geist, Noto_Sans_SC, Plus_Jakarta_Sans } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { PwaManager } from '@/components/pwa-manager';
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

const SPECULATION_RULES = JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          { href_matches: withBase('/*') },
          { not: { href_matches: withBase('/data/*') } },
          { not: { selector_matches: '[target="_blank"]' } },
        ],
      },
      eagerness: 'conservative',
    },
  ],
});

export const metadata: Metadata = {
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
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" data-theme="light" className={`${plusJakarta.variable} ${geist.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: UI_INIT_SCRIPT }} />
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: SPECULATION_RULES }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <a href="#main-content" className="skip-link">跳到主要内容</a>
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
