'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { openPromoModal, WechatContactButton } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

export function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-16 border-t border-[var(--c-border)] bg-[var(--c-card)] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-[env(safe-area-inset-bottom)]">
      <div className="w-wide space-y-5 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={withBase('/logo.svg?v=5')}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-base font-semibold text-[var(--c-fg)]">{t('2027 湖北专升本招考实录', '2027 Hubei ZSB')}</span>
            <span className="rounded-sm border border-[var(--c-border-strong)] px-2 py-0.5 text-xs font-medium text-[var(--c-fg-sub)]">
              CC BY-NC-SA 4.0
            </span>
            <span className="hidden text-sm text-[var(--c-muted-fg)] md:inline">
              {t('湖北省普通专升本 2016—2026 公开招考数据整理', 'Public admissions dataset for Hubei Transfer Exam (2016–2026)')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--c-fg-sub)]">
            <Link href="/eligible" className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--c-accent)]">{t('查可报', 'Eligibility')}</Link>
            <Link href="/analysis" className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--c-accent)]">{t('择校分析', 'Analysis')}</Link>
            <Link href="/schools" className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--c-accent)]">{t('院校库', 'Schools')}</Link>
            <Link href="/majors" className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--c-accent)]">{t('专业库', 'Majors')}</Link>
            <Link href="/trends" className="inline-flex min-h-[36px] items-center transition-colors hover:text-[var(--c-accent)]">{t('政策与趋势', 'Trends & Policy')}</Link>
            <SponsorTrigger label={t('赞赏支持', 'Support')} size="small" variant="header" />
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--c-border)] pt-5 text-sm leading-relaxed text-[var(--c-muted-fg)]">
          <p className="max-w-[72ch] text-pretty">
            <strong className="font-medium text-[var(--c-fg-sub)]">{t('开源协议：', 'License: ')}</strong>
            {t(
              '本项目源码与整理数据基于 CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）公益开放，仅限非商业学习与备考检索，禁止第三方搬运或二次贩卖；转载及二次开发请保留署名并沿用相同协议。',
              'Code and curated data are released under CC BY-NC-SA 4.0 for non-commercial public use. Unauthorized third-party resale is prohibited; derivatives must keep attribution and share alike.',
            )}
          </p>
          <p className="max-w-[72ch] text-pretty">
            <strong className="font-medium text-[var(--c-fg-sub)]">{t('数据口径：', 'Data Notice: ')}</strong>
            {t(
              '整理自湖北省教育厅及各招生高校公开简章，仅供备考检索参考，最终请以当年官方公布为准。',
              'Compiled from official charters of the Hubei Department of Education and participating universities for reference only; always verify with the latest official announcements.',
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[var(--c-fg-sub)]">
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={14} strokeWidth={1.85} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
              <span>{t('数据纠错与联系：', 'Corrections & contact: ')}</span>
              <WechatContactButton defaultTab="preview" />
            </span>
            <button
              type="button"
              onClick={() => openPromoModal('preview')}
              className="inline-flex min-h-[36px] cursor-pointer items-center font-medium text-[var(--c-accent)] transition-opacity hover:opacity-80"
            >
              {t('27 专升本 C 语言讲义与 285 题精解（查看预览）', '2027 C Language Study Pack (Preview)')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
