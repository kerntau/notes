'use client';

// 开源免费声明与作者赞赏弹窗（点击后按需展示微信/支付宝收款码，不占用首屏流量）。

import { useState } from 'react';
import { Button, Modal, Tag } from 'antd';
import { Coffee } from 'lucide-react';
import { withBase } from '@/lib/zsb/base-path';
import { AUTHOR_WECHAT } from './promo-modal';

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

  return (
    <>
      <Button
        type={variant === 'header' ? 'text' : 'default'}
        size={size}
        block={block}
        icon={<Coffee size={14} strokeWidth={1.9} className={variant === 'header' ? 'text-[var(--c-amber)]' : undefined} />}
        onClick={() => setOpen(true)}
        className={
          variant === 'header'
            ? 'inline-flex items-center justify-center text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]'
            : 'inline-flex items-center justify-center'
        }
      >
        {label}
      </Button>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={520}
        centered
        destroyOnHidden
        title={
          <div className="flex items-center gap-2">
            <Coffee size={16} strokeWidth={2} className="text-[var(--c-amber)]" aria-hidden />
            <span>支持项目持续维护</span>
            <Tag color="blue" className="m-0 text-xs font-normal">开源免费</Tag>
          </div>
        }
      >
        <div className="space-y-4 pt-2">
          <p className="text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">
            本项目完全开源免费，面向 2027 届湖北专升本考生公益提供。如果这份院校、专业与历年分数整理帮到了你，欢迎随心请作者喝杯咖啡，感谢你的认可与支持。
          </p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Tag color="green" className="m-0 text-xs font-semibold">微信支付</Tag>
                <span className="text-xs text-[var(--c-muted-fg)]">扫码赞赏</span>
              </div>
              <div className="flex w-full max-w-[200px] flex-1 items-center justify-center overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <picture className="block w-full">
                  <source srcSet={withBase('/images/sponsor-wechat.webp')} type="image/webp" />
                  <img
                    src={withBase('/images/sponsor-wechat.png')}
                    alt="微信收款码"
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full object-contain"
                  />
                </picture>
              </div>
            </div>

            <div className="flex flex-col items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Tag color="blue" className="m-0 text-xs font-semibold">支付宝</Tag>
                <span className="text-xs text-[var(--c-muted-fg)]">扫码赞赏</span>
              </div>
              <div className="flex w-full max-w-[200px] flex-1 items-center justify-center overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <picture className="block w-full">
                  <source srcSet={withBase('/images/sponsor-alipay.webp')} type="image/webp" />
                  <img
                    src={withBase('/images/sponsor-alipay.jpg')}
                    alt="支付宝收款码"
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full object-contain"
                  />
                </picture>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-md bg-[var(--c-bg)] px-3 py-2.5 text-xs leading-5 text-[var(--c-muted-fg)]">
            <p className="font-semibold text-[var(--c-danger)]">
              开源协议（CC BY-NC-SA 4.0 署名-非商业性使用-相同方式共享）：严禁商用、付费引流或二次贩卖；转载、引用及二开须保留署名并以相同协议开源。
            </p>
            <p>
              数据说明：全站数据整理自省教育厅及各招生高校公开渠道，仅供参考，如有偏差敬请见谅。
            </p>
            <p className="text-[var(--c-fg-sub)]">
              数据纠错或联系作者：
              <span className="font-mono font-medium text-[var(--c-accent)]">微信：{AUTHOR_WECHAT}</span>
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
