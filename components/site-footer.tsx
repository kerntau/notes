import Link from 'next/link';
import { Tag } from 'antd';
import { MessageCircle } from 'lucide-react';
import { withBase } from '@/lib/zsb/base-path';
import { WechatContactButton } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-[var(--c-border)] bg-[var(--c-card)] pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-[env(safe-area-inset-bottom)]">
      <div className="w-wide space-y-4 px-3.5 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src={withBase('/logo.svg?v=8')}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0"
            />
            <span className="text-sm font-bold text-[var(--c-fg)]">2027 湖北专升本招考实录</span>
            <Tag color="red" className="m-0 font-mono text-xs font-semibold">CC BY-NC-SA 4.0</Tag>
            <span className="hidden text-xs text-[var(--c-muted-fg)] md:inline">
              · 开源免费 · 湖北省普通全日制专升本 2016—2026 招考数据整理
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--c-fg-sub)]">
            <Link href="/eligible" className="transition-colors hover:text-[var(--c-accent)]">查可报</Link>
            <Link href="/analysis" className="transition-colors hover:text-[var(--c-accent)]">择校分析</Link>
            <Link href="/schools" className="transition-colors hover:text-[var(--c-accent)]">院校库</Link>
            <Link href="/majors" className="transition-colors hover:text-[var(--c-accent)]">专业库</Link>
            <Link href="/trends" className="transition-colors hover:text-[var(--c-accent)]">政策与趋势</Link>
            <SponsorTrigger label="赞赏支持" size="small" />
          </div>
        </div>

        <div className="space-y-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-3 text-xs leading-5 text-[var(--c-muted-fg)]">
          <p className="text-pretty font-semibold text-[var(--c-danger)]">
            开源协议声明（CC BY-NC-SA 4.0 · 署名-非商业性使用-相同方式共享）：本项目全部源码与整理数据完全开源免费，严禁任何个人、机构或培训班用于商业用途、付费引流、打包售卖或二次贩卖；转载、引用或二次开发必须保留原作者署名并以相同协议开源，违者保留追究法律责任的权利。
          </p>
          <p className="text-pretty">
            <strong className="font-semibold text-[var(--c-fg-sub)]">数据来源说明：</strong>
            全站院校、专业、计划、考试科目与分数线信息均整理自湖北省教育厅、各招生高校公开简章及全网公开渠道，仅供备考检索参考；数据量较大，如有个别遗漏或统计偏差敬请见谅，最终报考请以当年官方公布为准。
          </p>
          <p className="flex flex-wrap items-center gap-1.5 text-[var(--c-fg-sub)]">
            <MessageCircle size={13} strokeWidth={1.9} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span>数据纠错、建议反馈或交流联系：</span>
            <WechatContactButton defaultTab="wechat" />
          </p>
        </div>
      </div>
    </footer>
  );
}
