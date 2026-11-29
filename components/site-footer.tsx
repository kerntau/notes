import Link from 'next/link';
import { Tag } from 'antd';
import { MessageCircle } from 'lucide-react';
import { withBase } from '@/lib/zsb/base-path';
import { SponsorTrigger } from './sponsor-modal';

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-[var(--c-border)] bg-[var(--c-card)] pb-[env(safe-area-inset-bottom)] sm:mt-14">
      <div className="w-wide space-y-4 px-4 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src={withBase('/logo.svg')}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-sm font-bold text-[var(--c-fg)]">2027 湖北专升本</span>
            <Tag color="red" className="m-0 font-mono text-xs font-semibold">CC BY-NC-SA 4.0</Tag>
            <span className="hidden text-xs text-[var(--c-muted-fg)] md:inline">
              · 湖北省普通专升本 2016—2026 公开招考数据整理
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-[var(--c-fg-sub)]">
            <Link href="/eligible" className="py-0.5 transition-colors hover:text-[var(--c-accent)]">查可报</Link>
            <Link href="/analysis" className="py-0.5 transition-colors hover:text-[var(--c-accent)]">择校分析</Link>
            <Link href="/schools" className="py-0.5 transition-colors hover:text-[var(--c-accent)]">院校库</Link>
            <Link href="/majors" className="py-0.5 transition-colors hover:text-[var(--c-accent)]">专业库</Link>
            <Link href="/trends" className="py-0.5 transition-colors hover:text-[var(--c-accent)]">政策与趋势</Link>
            <SponsorTrigger label="赞赏支持" size="small" />
          </div>
        </div>

        <div className="space-y-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-3 text-xs leading-5 text-[var(--c-muted-fg)]">
          <p className="text-pretty font-semibold text-[var(--c-danger)]">
            开源协议（CC BY-NC-SA 4.0 署名-非商业性使用-相同方式共享）：全部源码与数据公益开源，严禁商用、付费引流或二次贩卖；转载、引用及二开须保留署名并以相同协议开源。
          </p>
          <p className="text-pretty">
            <strong className="font-semibold text-[var(--c-fg-sub)]">数据说明：</strong>
            整理自湖北省教育厅及各招生高校公开简章，仅供备考检索参考，最终请以当年官方公布为准。
          </p>
          <p className="flex flex-wrap items-center gap-1.5 text-[var(--c-fg-sub)]">
            <MessageCircle size={13} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span>数据纠错与反馈：</span>
            <span className="font-mono font-medium text-[var(--c-accent)]">微信 COTWIKI</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
