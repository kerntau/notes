import type { Metadata } from 'next';
import { Inter, Noto_Sans_SC } from 'next/font/google';
import './global.css';
import { Providers } from './providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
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
    <html lang="zh-Hans" className={`${inter.variable} ${notoSansSC.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <a href="#main-content" className="skip-link">跳到主要内容</a>
            <SiteHeader />
            <div id="main-content" className="flex-1" tabIndex={-1}>{children}</div>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
