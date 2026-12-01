'use client';

// 统一画布底色政务页脚：顶部 2px 深藏青细线 + 开源协议与数据口径说明。

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { WechatContactButton } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-10 border-t border-[var(--c-border)] bg-[var(--c-bg)] pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:mt-14 md:pb-[env(safe-area-inset-bottom)]">
      <div className="w-wide space-y-5 px-4 py-6 sm:px-7 sm:py-9 lg:px-10 xl:px-12">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <img
              src={withBase('/logo.svg?v=6')}
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] shrink-0"
            />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('2027 湖北专升本招考实录', '2027 Hubei ZSB Archive')}
            </span>
            <span className="rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--c-fg-sub)]">
              CC BY-NC-SA 4.0
            </span>
            <span className="hidden text-sm text-[var(--c-muted-fg)] md:inline">
              {t('湖北省普通专升本 2016—2026 公开招考数据整理', 'Public admissions dataset for Hubei Transfer Exam (2016–2026)')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm sm:gap-x-5">
            <Link href="/eligible" className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('专业查可报', 'Eligibility')}</Link>
            <Link href="/analysis" className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('择校分析', 'Analysis')}</Link>
            <Link href="/schools" className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('招生院校库', 'Schools')}</Link>
            <Link href="/majors" className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('本科专业库', 'Majors')}</Link>
            <Link href="/trends" className="inline-flex min-h-[36px] items-center text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]">{t('政策与趋势', 'Trends & Policy')}</Link>
            <SponsorTrigger label={t('赞赏支持', 'Support')} size="small" variant="header" />
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--c-border)] pt-4 text-sm leading-relaxed text-[var(--c-muted-fg)]">
          <p className="max-w-[76ch] text-pretty">
            <strong className="font-medium text-[var(--c-fg-sub)]">{t('开源协议：', 'License: ')}</strong>
            {t(
              '本项目源码与整理数据基于 CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）公益开放，仅限非商业学习与备考检索，禁止第三方搬运或二次贩卖；转载及二次开发请保留署名并沿用相同协议。',
              'Code and curated data are released under CC BY-NC-SA 4.0 for non-commercial public use. Unauthorized third-party resale is prohibited; derivatives must keep attribution and share alike.',
            )}
          </p>
          <p className="max-w-[76ch] text-pretty">
            <strong className="font-medium text-[var(--c-fg-sub)]">{t('数据口径：', 'Data Notice: ')}</strong>
            {t(
              '整理自湖北省教育厅及各招生高校公开简章，仅供公益备考检索参考，最终请以当年官方公布为准。',
              'Compiled from official charters of the Hubei Department of Education and participating universities for reference only; always verify with the latest official announcements.',
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[var(--c-fg-sub)]">
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={14} strokeWidth={1.85} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
              <span>{t('数据纠错与联系：', 'Corrections & contact: ')}</span>
              <WechatContactButton defaultTab="wechat" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
