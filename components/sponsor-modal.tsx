'use client';

// 开源免费声明与作者赞赏弹窗（点击后按需展示微信/支付宝收款码，不占用首屏流量）。

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Coffee } from '@/components/ui/icons';
import { withBase } from '@/lib/zsb/base-path';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { FilterOptions } from '@/components/ui/filter-options';
import { AUTHOR_WECHAT } from './promo-modal';

/** 打开赞赏说明，收款码仅在打开后加载。 */
export function SponsorTrigger({
  label = '请作者喝杯咖啡',
  size = 'small',
  block = false,
  variant = 'default',
}: {
  label?: string;
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  variant?: 'default' | 'header';
}) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<'wechat' | 'alipay'>('wechat');
  const wechat = method === 'wechat';
  const path = withBase('/images/sponsor-' + method);

  return (
    <>
      <Button onClick={() => setOpen(true)} className={block ? 'w-full' : undefined} variant={variant === 'header' ? 'ghost' : 'secondary'} size={size === 'small' ? 'sm' : size === 'large' ? 'lg' : 'default'}>
        <Coffee size={14} strokeWidth={1.9} className={variant === 'header' ? 'text-[var(--c-amber)]' : undefined} />{label}
      </Button>

      <AdaptiveDialog fitContent open={open} close={() => setOpen(false)} width={460} title="支持项目持续维护">
        <div className="space-y-4 text-sm leading-relaxed text-secondary-foreground">
          <p>本站为湖北专升本考生免费提供院校、专业与历年招生数据。若对你有帮助，欢迎请作者喝杯咖啡。</p>
          <FilterOptions<'wechat' | 'alipay'> label="赞赏方式" value={method} onChange={setMethod} options={[
            { value: 'wechat', label: '微信支付' }, { value: 'alipay', label: '支付宝' },
          ]} />
          <picture className="mx-auto grid h-[min(35dvh,280px)] place-items-center">
            <source srcSet={path + '.webp'} type="image/webp" />
            <img key={method} src={path + (wechat ? '.png' : '.jpg')} alt={(wechat ? '微信' : '支付宝') + '收款码'}
              width={560} height={wechat ? 763 : 840} decoding="async" className="block h-[min(35dvh,280px)] w-auto rounded-md object-contain" />
          </picture>
          <div className="space-y-2 border-t border-border pt-3 text-caption text-muted-foreground">
            <p>数据来自湖北省教育厅及招生高校公开渠道，仅供参考。纠错请联系微信 <strong className="select-all">{AUTHOR_WECHAT}</strong>。</p>
            <p>CC BY-NC-SA 4.0 · 转载、引用及二次开发请保留署名并以相同协议共享。禁止商用、付费引流或转卖。</p>
          </div>
        </div>
      </AdaptiveDialog>
    </>
  );
}
