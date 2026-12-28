import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Inter } from 'next/font/google';
import './global.css';
import './navigation.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileDock } from '@/components/mobile-dock';
import { ChunkRecovery } from '@/components/chunk-recovery';
import { PromoModalHost } from '@/components/promo-modal';
import { CHUNK_RECOVERY_BOOT_SCRIPT } from '@/lib/chunk-recovery';
import { SITE_NAME, SITE_ORIGIN } from '@/lib/zsb/seo';
import { withBase } from '@/lib/zsb/base-path';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

// 首次绘制前识别 QQ 浏览器和 QQ 内置窗口，排除同样带 MQQBrowser 标记的微信。
const QQ_BROWSER_SCRIPT = String.raw`
  if (/\b(?:M?QQBrowser|QQ)\//i.test(navigator.userAgent) && !/MicroMessenger/i.test(navigator.userAgent)) {
    document.documentElement.setAttribute('data-qq-browser', '');
  }
`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: SITE_NAME,
  applicationName: SITE_NAME,
  manifest: withBase('/site.webmanifest?v=10'),
  icons: {
    icon: [
      { url: withBase('/logo.svg?v=10'), type: 'image/svg+xml' },
      { url: withBase('/favicon-48x48.png?v=10'), sizes: '48x48', type: 'image/png' },
      { url: withBase('/favicon-32x32.png?v=10'), sizes: '32x32', type: 'image/png' },
      { url: withBase('/favicon-192x192.png?v=10'), sizes: '192x192', type: 'image/png' },
      { url: withBase('/favicon.ico?v=10') },
    ],
    shortcut: withBase('/favicon.ico?v=10'),
    apple: withBase('/apple-touch-icon.png?v=10'),
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hans" data-theme="light" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: QQ_BROWSER_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: CHUNK_RECOVERY_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <a href="#main-content" className="skip-link">跳到主要内容</a>
            <SiteHeader />
            <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>{children}</main>
            <SiteFooter />
            <MobileDock />
            <ChunkRecovery />
            <PromoModalHost />
          </div>
        </Providers>
        <Script id="ms-clarity" strategy="lazyOnload">
          {`if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname)) (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "zmsi0atbu4");`}
        </Script>
      </body>
    </html>
  );
}
