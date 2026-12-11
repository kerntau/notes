import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Inter, Noto_Sans_SC } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileDock } from '@/components/mobile-dock';
import { ChunkRecovery } from '@/components/chunk-recovery';
import { PromoModalHost } from '@/components/promo-modal';
import { CHUNK_RECOVERY_BOOT_SCRIPT } from '@/lib/chunk-recovery';
import { withBase } from '@/lib/zsb/base-path';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansSC = Noto_Sans_SC({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sc',
  display: 'swap',
});

const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://cot.wiki'
).replace(/\/+$/, '');

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f4f6f9',
};

const OG_LOGO_URL = `${SITE_ORIGIN}${withBase('/og-logo.png?v=8')}`;
const SITE_TITLE = '2027 湖北专升本招考实录 · 院校专业与分数线查询';
const SITE_SUMMARY =
  '收录 53 所高校全景档案（2026 在招 48 所）、203 个本科专业、811 专科目录与 2016—2026 历年计划、网报、报录比及分数线。';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_TITLE,
    template: '%s · 湖北专升本实录',
  },
  description:
    '2027 湖北专升本招考实录：湖北省普通专升本一站式公益查询平台，按教育部高职目录查可报本科专业，收录 53 所院校（2026 在招 48 所）历年招生计划、网报人数、计划报名比、最低录取分数线、考试科目教材与政策趋势。',
  keywords: [
    '2027湖北专升本招考实录',
    '湖北专升本实录',
    '2027湖北专升本',
    '湖北专升本查可报',
    '湖北专升本院校库',
    '湖北专升本专业库',
    '湖北专升本分数线',
    '湖北专升本报录比',
  ],
  applicationName: '2027 湖北专升本招考实录',
  manifest: withBase('/site.webmanifest'),
  icons: {
    icon: [
      { url: withBase('/logo.svg?v=8'), type: 'image/svg+xml' },
      { url: withBase('/favicon-48x48.png?v=8'), sizes: '48x48', type: 'image/png' },
      { url: withBase('/favicon-32x32.png?v=8'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon-192x192.png?v=8'), sizes: '192x192', type: 'image/png' },
      { url: withBase('/favicon.ico?v=8') },
    ],
    shortcut: withBase('/favicon.ico?v=8'),
    apple: withBase('/apple-touch-icon.png?v=8'),
  },
  openGraph: {
    type: 'website',
    url: `${SITE_ORIGIN}${withBase('/')}`,
    locale: 'zh_CN',
    siteName: '2027 湖北专升本招考实录',
    title: SITE_TITLE,
    description: SITE_SUMMARY,
    images: [
      {
        url: OG_LOGO_URL,
        secureUrl: OG_LOGO_URL,
        width: 512,
        height: 512,
        type: 'image/png',
        alt: '2027 湖北专升本招考实录',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: SITE_TITLE,
    description: SITE_SUMMARY,
    images: [OG_LOGO_URL],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" className={`${inter.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <head>
        <meta itemProp="name" content={SITE_TITLE} />
        <meta itemProp="description" content={SITE_SUMMARY} />
        <meta itemProp="image" content={OG_LOGO_URL} />
        <link rel="dns-prefetch" href="https://www.clarity.ms" />
        <link rel="preconnect" href="https://www.clarity.ms" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: CHUNK_RECOVERY_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <a href="#main-content" className="skip-link">跳到主要内容</a>
            <SiteHeader />
            <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>{children}</main>
            <SiteFooter />
            <MobileDock />
            <ChunkRecovery />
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
