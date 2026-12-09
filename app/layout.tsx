import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Geist, Noto_Sans_SC } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileTabBar } from '@/components/mobile-tab-bar';
import { PwaManager } from '@/components/pwa-manager';
import { ChunkRecovery } from '@/components/chunk-recovery';
import { PromoModalHost } from '@/components/promo-modal';
import { CommandPaletteHost } from '@/components/ui/command-palette';
import { SkipLink } from '@/components/ui/skip-link';
import { JsonLd } from '@/components/seo/json-ld';
import { withBase } from '@/lib/zsb/base-path';
import { CHUNK_RECOVERY_BOOT_SCRIPT } from '@/lib/chunk-recovery';
import { UI_INIT_SCRIPT } from '@/lib/ui-settings-script';
import {
  absoluteUrl,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  DEFAULT_OG_IMAGE_ALT,
  getDefaultOgImage,
  getSiteOrigin,
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_SHORT_NAME,
} from '@/lib/seo';

/** 拉丁字符与数字主字体：Geist，原生 tabular-nums 等宽对齐 */
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-latin',
  display: 'swap',
});

/** 中文字体：思源黑体 Variable 可变字体（优先走系统原生苹方/微软雅黑，按需异步回退，不抢占首屏预加载带宽） */
const notoSansSC = Noto_Sans_SC({
  subsets: ['latin'],
  variable: '--font-noto-sc',
  display: 'swap',
  preload: false,
});

const ogImage = getDefaultOgImage();
const verificationOther: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION) {
  verificationOther['baidu-site-verification'] = process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION;
}
if (process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION) {
  verificationOther['msvalidate.01'] = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f6f9' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1522' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: `%s · ${SITE_SHORT_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  category: 'education',
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { telephone: false, email: false, address: false },
  alternates: {
    types: {
      'text/plain': absoluteUrl('/llms.txt'),
    },
  },
  other: {
    'applicable-device': 'pc,mobile',
  },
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
      { url: withBase('/logo.svg?v=7'), type: 'image/svg+xml' },
      { url: withBase('/favicon-48x48.png?v=7'), sizes: '48x48', type: 'image/png' },
      { url: withBase('/favicon-32x32.png?v=7'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon-192x192.png?v=7'), sizes: '192x192', type: 'image/png' },
      { url: withBase('/favicon.ico?v=7') },
    ],
    shortcut: withBase('/favicon.ico?v=7'),
    apple: withBase('/apple-touch-icon.png?v=7'),
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    alternateLocale: ['en_US'],
    siteName: SITE_NAME,
    url: absoluteUrl('/'),
    title: DEFAULT_OG_IMAGE_ALT,
    description: '收录 48 所在招高校（公办 17 · 民办 31）、203 个本科专业、811 专科目录与 2016—2026 历年计划、网报、报录比及分数线。',
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_OG_IMAGE_ALT,
    description: '48 所在招高校 · 203 个本科专业 · 2016—2026 历年计划、网报、报录比与分数线查询。',
    images: [{ url: ogImage.url, alt: ogImage.alt }],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" data-theme="light" data-elder="false" translate="no" className={`notranslate ${geist.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <link rel="dns-prefetch" href="https://www.clarity.ms" />
        <link rel="preconnect" href="https://www.clarity.ms" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: UI_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: CHUNK_RECOVERY_BOOT_SCRIPT }} />
        <JsonLd data={[buildWebSiteJsonLd(), buildOrganizationJsonLd()]} />
      </head>
      <body className="min-h-dvh">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <SkipLink />
            <SiteHeader />
            <main id="main-content" className="flex-1" tabIndex={-1}>{children}</main>
            <SiteFooter />
            <MobileTabBar />
            <PwaManager />
            <ChunkRecovery />
            <CommandPaletteHost />
            <PromoModalHost />
          </div>
        </Providers>
        <Script id="ms-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "zmsi0atbu4");`}
        </Script>
      </body>
    </html>
  );
}
