import type { Metadata } from 'next';
import Script from 'next/script';
import { Geist, Noto_Sans_SC, Plus_Jakarta_Sans } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { PwaManager } from '@/components/pwa-manager';
import { PromoModalHost } from '@/components/promo-modal';
import { SkipLink } from '@/components/ui/skip-link';
import { JsonLd } from '@/components/seo/json-ld';
import { withBase } from '@/lib/zsb/base-path';
import { UI_INIT_SCRIPT } from '@/lib/ui-settings-script';
import {
  buildDatasetJsonLd,
  buildWebSiteJsonLd,
  DEFAULT_OG_IMAGE_ALT,
  getDefaultOgImage,
  getSiteOrigin,
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
} from '@/lib/seo';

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

const ogImage = getDefaultOgImage();
const verificationOther: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION) {
  verificationOther['baidu-site-verification'] = process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION;
}
if (process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION) {
  verificationOther['msvalidate.01'] = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
}

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  category: 'education',
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { telephone: false, email: false, address: false },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || Object.keys(verificationOther).length
    ? {
        verification: {
          ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
            ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
            : {}),
          ...(Object.keys(verificationOther).length ? { other: verificationOther } : {}),
        },
      }
    : {}),
  manifest: withBase('/site.webmanifest'),
  icons: {
    icon: [
      { url: withBase('/favicon-48x48.png'), sizes: '48x48', type: 'image/png' },
      { url: withBase('/favicon-192x192.png'), sizes: '192x192', type: 'image/png' },
      { url: withBase('/logo.svg'), type: 'image/svg+xml' },
      { url: withBase('/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon.ico') },
    ],
    apple: withBase('/apple-touch-icon.png'),
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: SITE_NAME,
    title: DEFAULT_OG_IMAGE_ALT,
    description: '收录 48 所在招高校（公办 17 · 民办 31）、203 个本科专业、811 专科目录与 2016—2026 历年计划、网报、报录比及分数线。',
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_OG_IMAGE_ALT,
    description: '48 所在招高校 · 203 个本科专业 · 2016—2026 历年计划、网报、报录比与分数线查询。',
    images: [ogImage.url],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" data-theme="light" className={`${plusJakarta.variable} ${geist.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: UI_INIT_SCRIPT }} />
        <JsonLd data={[buildWebSiteJsonLd(), buildDatasetJsonLd()]} />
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
            <PromoModalHost />
          </div>
        </Providers>
        <Script id="ms-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "zlpk3cne4f");`}
        </Script>
      </body>
    </html>
  );
}
