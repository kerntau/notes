'use client';

// 极简现代通栏页脚：清爽纯白底收口，与整站通透轻盈质感一致。

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { WechatContactButton } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="modern-footer mt-10 pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-[env(safe-area-inset-bottom)]">
      <div className="w-wide px-page space-y-4 py-6 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <img
              src={withBase('/logo.svg?v=7')}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-sm font-semibold text-[var(--c-fg)]">
              {t('2027 湖北专升本招考实录', '2027 Hubei ZSB Archive')}
            </span>
            <span className="rounded-sm border border-[var(--c-border)] px-1.5 py-0.5 font-mono text-xs text-[var(--c-muted-fg)]">
              CC BY-NC-SA 4.0
            </span>
          </div>

          <nav aria-label={t('页脚导航', 'Footer navigation')} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:gap-x-5 sm:text-sm">
            <Link href="/eligible" className="text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('查可报', 'Eligibility')}</Link>
            <Link href="/analysis" className="text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('择校分析', 'Analysis')}</Link>
            <Link href="/schools" className="text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('院校库', 'Schools')}</Link>
            <Link href="/majors" className="text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('专业库', 'Majors')}</Link>
            <Link href="/trends" className="text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('政策趋势', 'Trends')}</Link>
            <SponsorTrigger label={t('赞赏支持', 'Support')} size="small" variant="header" />
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--c-border)] pt-3.5 text-xs leading-relaxed text-[var(--c-muted-fg)]">
          <p className="max-w-[78ch] text-pretty">
            {t(
              '整理自湖北省教育厅及各招生高校 2016—2026 公开简章，基于 CC BY-NC-SA 4.0 公益开放，仅供非商业备考检索，禁止二次贩卖；最终以当年官方公告为准。',
              'Compiled from official 2016–2026 notices under CC BY-NC-SA 4.0 for non-commercial reference only; always verify with official university charters.',
            )}
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[var(--c-fg-sub)]">
            <MessageCircle size={13} strokeWidth={1.85} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
            <span>{t('纠错与联系：', 'Contact: ')}</span>
            <WechatContactButton defaultTab="wechat" />
          </span>
        </div>
      </div>
    </footer>
  );
}
