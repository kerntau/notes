'use client';

import { useState } from 'react';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { FilterOptions } from '@/components/ui/filter-options';
import { ZoomIn } from '@/components/ui/icons';
import { withBase } from '@/lib/zsb/base-path';

const pages = {
  preview: { title: '试读内页', alt: '讲义图解与同步习题解析，共 4 页', width: 1600, height: 900 },
  cover: { title: '全套封面', alt: '2027 专升本 C 语言讲义与题解封面', width: 900, height: 900 },
};

type Scale = 'fit' | 'original' | 'large';

/** 图片按原始比例展示，放大后可在读图区域滑动或用方向键平移。 */
export default function ResourceReader({ kind }: { kind: keyof typeof pages }) {
  const [zoom, setZoom] = useState(false);
  const [scale, setScale] = useState<Scale>('original');
  const { title, alt, width, height } = pages[kind];
  const path = withBase('/images/promo-c-' + kind);
  const image = (
    <picture>
      <source srcSet={path + '.webp'} type="image/webp" />
      <img src={path + '.jpg'} width={width} height={height} alt={alt} className="block h-auto w-full" />
    </picture>
  );

  return (
    <div className="grid gap-4 md:grid-cols-[1.18fr_1fr] md:gap-6">
      <button type="button" aria-label={'放大' + title} onClick={() => { setScale('original'); setZoom(true); }}
        className="relative mx-auto w-full cursor-zoom-in self-start overflow-hidden rounded-md border border-border bg-white"
        style={{ maxWidth: kind === 'cover' ? 280 : width }}
      >
        {image}
        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-black/75 px-2 py-1 text-xs font-medium text-white">
          <ZoomIn size={14} aria-hidden />放大
        </span>
      </button>
      <div className="space-y-3 text-caption leading-relaxed text-secondary-foreground sm:text-sm">
        <p className="font-semibold text-foreground">2027 专升本 · 谭浩强第五版 · PDF</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
          <dt className="font-medium text-foreground">95 页讲义</dt>
          <dd>35 幅内存、指针与链表图解，5 张速查表</dd>
          <dt className="font-medium text-foreground">136 页题解</dt>
          <dd>213 道同步题，6 套 150 分无选择题实战卷</dd>
          <dt className="font-medium text-foreground">43 份文件</dt>
          <dd>整册带书签，另含 40 份分章资料，支持 16 开黑白打印</dd>
        </dl>
        <p className="border-t border-border pt-3 text-caption text-muted-foreground">24 小时自动发货，每单限一人进正版售后群，3 月可在群内领取押题卷。客服时间 10:00–15:00。</p>
      </div>
      <AdaptiveDialog fitContent open={zoom} close={() => setZoom(false)} width={1190} title={title}
        footer={<FilterOptions<Scale> label="试读缩放" value={scale} onChange={setScale} options={[
          { value: 'fit', label: '适合屏幕' },
          { value: 'original', label: '原图' },
          { value: 'large', label: '放大' },
        ]} />}
      >
        <div role="region" aria-label={alt + '，可滑动查看'} tabIndex={0}
          className="max-h-[min(65dvh,calc(100dvh-210px))] overflow-auto overscroll-contain">
          <div className="mx-auto" style={{ width: scale === 'fit' ? '100%' : width * (scale === 'large' ? 1.5 : 1),
            maxWidth: scale === 'fit' ? 'min(' + width + 'px, ' + 65 * width / height + 'dvh)' : undefined }}>
            {image}
          </div>
        </div>
      </AdaptiveDialog>
    </div>
  );
}
