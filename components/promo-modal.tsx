'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterOptions } from '@/components/ui/filter-options';
import { BookOpen, Check, ChevronRight, Copy, MessageCircle } from '@/components/ui/icons';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { withBase } from '@/lib/zsb/base-path';

export const AUTHOR_WECHAT = 'ouoinaa';
export const SHOP_URL = 'https://wzyp.cn/item/wstzio';

export type PromoTab = 'preview' | 'cover' | 'wechat';

const OPEN_EVENT = 'zsb:open-promo-modal';

/** 从站内任意位置按需唤起高清试读与下单弹窗 */
export function openPromoModal(tab: PromoTab = 'preview') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PromoTab>(OPEN_EVENT, { detail: tab }));
  }
}

/** 顶栏克制资料入口 */
export function PromoHeaderTrigger() {
  return (
    <Button onClick={() => openPromoModal('preview')} className="inline-flex items-center justify-center font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]" variant="ghost" size="default">
      <BookOpen size={17} strokeWidth={1.9} className="text-[var(--c-accent)]" />C 语言资料
    </Button>
  );
}

const ResourceReader = dynamic(() => import('./resource-reader'), {
  ssr: false,
  loading: () => <div role="status" className="grid min-h-48 place-items-center text-sm text-muted-foreground">正在加载试读页…</div>,
});

function Contact() {
  return (
    <div className="flex flex-col items-center gap-2 py-2 text-center">
      <picture>
        <source srcSet={withBase('/images/promo-wx-qr.webp')} type="image/webp" />
        <img src={withBase('/images/promo-wx-qr.png')} width={206} height={206} alt="站长微信二维码" />
      </picture>
      <p className="text-title font-semibold select-all">{AUTHOR_WECHAT}</p>
      <p className="text-sm text-muted-foreground">资料咨询、售后与数据纠错 · 10:00–15:00</p>
    </div>
  );
}

/** 先打开面板并接管焦点，只有进入资料页才加载试读组件。 */
export function PromoModalHost() {
  const [open, setOpen] = useState(false);
  const [contactOnly, setContactOnly] = useState(false);
  const [tab, setTab] = useState<PromoTab>('preview');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'done' | 'manual'>('idle');

  useEffect(() => {
    const onOpen = (e: Event) => {
      const next = (e as CustomEvent<PromoTab>).detail;
      setContactOnly(next === 'wechat');
      setTab(next === 'cover' || next === 'wechat' ? next : 'preview');
      setCopyStatus('idle');
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (copyStatus !== 'done') return;
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(AUTHOR_WECHAT);
      setCopyStatus('done');
    } catch {
      setCopyStatus('manual');
    }
  }

  const contact = tab === 'wechat';
  return (
    <AdaptiveDialog fitContent open={open} close={() => setOpen(false)} width={contactOnly ? 412 : 790}
      title={contactOnly ? '微信联系作者' : 'C 语言讲义与 285 题精解'}
      footer={(
        <>
          <div className="flex gap-2">
            {!contact && <Button size="lg" className="min-w-0 flex-1" asChild>
              <a href={SHOP_URL} target="_blank" rel="noopener noreferrer sponsored">去自动小铺下单<ChevronRight size={15} aria-hidden /></a>
            </Button>}
            <Button size="lg" variant={contact ? 'default' : 'outline'} className={contact ? 'w-full' : ''} onClick={copy}>
              {copyStatus === 'done' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copyStatus === 'done' ? '已复制' : '复制微信'}
            </Button>
          </div>
          <span role="status" className="sr-only">{copyStatus === 'done' && '微信号已复制'}</span>
          {copyStatus === 'manual' && <p role="status" className="mt-2 text-center text-caption">
            无法自动复制，请长按或选中微信号 <strong className="select-all">{AUTHOR_WECHAT}</strong>
          </p>}
        </>
      )}
    >
      {!contactOnly && <div className="mb-4 max-w-sm">
        <FilterOptions<PromoTab> label="资料预览与咨询" value={tab} onChange={setTab} options={[
          { value: 'preview', label: '内页试读' },
          { value: 'cover', label: '全套封面' },
          { value: 'wechat', label: '微信客服' },
        ]} />
      </div>}
      {contact ? <Contact /> : <ResourceReader kind={tab} />}
    </AdaptiveDialog>
  );
}

/** 从页尾直接打开联系方式。 */
export function WechatContactButton({
  className = '',
  showIcon = false,
  defaultTab = 'wechat',
}: {
  className?: string;
  showIcon?: boolean;
  defaultTab?: PromoTab;
}) {
  return (
    <Button className={className} onClick={() => openPromoModal(defaultTab)} variant="ghost" size="sm">
      {showIcon ? <MessageCircle size={14} aria-hidden /> : undefined}{`微信：${AUTHOR_WECHAT}`}
    </Button>
  );
}
