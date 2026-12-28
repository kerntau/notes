import Link from 'next/link';
import { compilationDate } from '@/lib/zsb/server';
import { BrandMark } from '@/components/ui/icons';
import { PromoHeaderTrigger, WechatContactButton } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

/** 页脚保留报考依据和授权说明，联系入口与数据查询分开。 */
export function SiteFooter() {
  return (
    <footer className="mt-5 border-t border-[var(--c-border)] bg-white pb-[var(--dock-inset)] lg:pb-0">
      <div className="w-wide site-gutter py-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:gap-8">
          <div className="max-w-xl">
            <Link prefetch={false} href="/" className="inline-flex min-h-11 items-center gap-2 text-md font-bold">
              <BrandMark size={28} aria-hidden />湖北专升本实录
            </Link>
            <p className="mt-1 text-pretty text-sm leading-6 text-[var(--c-fg-sub)]">
              招生计划、考试科目与分数线整理自湖北省教育厅和各高校公开资料。报考资格及招生安排以当年官方公告为准。
            </p>
            <p className="mt-2 text-xs text-muted-foreground">招生数据汇编于 <time className="tnum" dateTime={compilationDate()}>{compilationDate()}</time></p>
          </div>
          <div className="flex shrink-0 flex-col gap-1 md:items-end">
            <nav aria-label="查询与政策" className="flex flex-wrap gap-x-5 text-sm font-semibold">
              <Link prefetch={false} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--c-accent)]" href="/eligible/">查可报</Link>
              <Link prefetch={false} className="inline-flex min-h-11 items-center hover:text-[var(--c-accent)]" href="/analysis/">择校分析</Link>
              <Link prefetch={false} className="inline-flex min-h-11 items-center hover:text-[var(--c-accent)]" href="/trends/">政策与趋势</Link>
            </nav>
            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
              <PromoHeaderTrigger />
              <WechatContactButton defaultTab="wechat" showIcon />
              <SponsorTrigger label="赞赏支持" variant="header" />
            </div>
          </div>
        </div>
        <p className="mt-5 border-t border-[var(--c-border)] pt-4 text-xs leading-5 text-[var(--c-muted-fg)]">
          本站源码及整理数据遵循 CC BY-NC-SA 4.0 协议。校徽和校园照片的权利归原权利人所有。转载及二次开发须保留署名并以相同协议开源，禁止商用、付费引流或二次售卖。
        </p>
      </div>
    </footer>
  );
}
