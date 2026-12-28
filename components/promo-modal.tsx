'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterOptions } from '@/components/ui/filter-options';
import { BookOpen } from '@/components/ui/icons';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';

export const SHOP_URL = 'https://wzyp.cn/item/wstzio';

export type PromoTab = 'preview' | 'cover';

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

/** 先打开面板并接管焦点，只有进入资料页才加载试读组件。 */
export function PromoModalHost() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PromoTab>('preview');

  useEffect(() => {
    const onOpen = (e: Event) => {
      const next = (e as CustomEvent<PromoTab>).detail;
      setTab(next === 'cover' ? next : 'preview');
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  return (
    <AdaptiveDialog fitContent open={open} close={() => setOpen(false)} width={790}
      title="C 语言讲义与 285 题精解"
      footer={(
        <Button size="lg" className="w-full" asChild>
          <a href={SHOP_URL} target="_blank" rel="noopener noreferrer sponsored">去自动小铺下单</a>
        </Button>
      )}
    >
      <div className="mb-4 max-w-sm">
        <FilterOptions<PromoTab> label="资料预览" value={tab} onChange={setTab} options={[
          { value: 'preview', label: '内页试读' },
          { value: 'cover', label: '全套封面' },
        ]} />
      </div>
      <ResourceReader kind={tab} />
    </AdaptiveDialog>
  );
}
