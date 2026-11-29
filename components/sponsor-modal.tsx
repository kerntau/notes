'use client';

// 开源免费声明与作者赞赏弹窗（点击后按需展示微信/支付宝收款码，不占用首屏流量）。

import { useState } from 'react';
import { Button, Modal, Tag } from 'antd';
import { Coffee } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';

export function SponsorTrigger({
  label,
  size = 'small',
  block = false,
  variant = 'default',
}: {
  label?: string;
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  variant?: 'default' | 'header';
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const displayLabel = label ?? t('请作者喝杯咖啡', 'Buy the author a coffee');

  return (
    <>
      <Button
        type={variant === 'header' ? 'text' : 'default'}
        size={size}
        block={block}
        icon={<Coffee size={14} strokeWidth={1.85} className={variant === 'header' ? 'text-[var(--c-amber)]' : undefined} aria-hidden />}
        onClick={() => setOpen(true)}
        className={
          variant === 'header'
            ? 'inline-flex items-center justify-center text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]'
            : 'inline-flex items-center justify-center'
        }
      >
        {displayLabel}
      </Button>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={500}
        centered
        destroyOnHidden
        title={
          <div className="flex items-center gap-2">
            <Coffee size={16} strokeWidth={1.85} className="text-[var(--c-amber)]" aria-hidden />
            <span>{t('支持项目持续维护', 'Support Ongoing Maintenance')}</span>
            <Tag color="blue" className="m-0 text-xs font-normal">{t('开源免费', 'Free & Open')}</Tag>
          </div>
        }
      >
        <div className="space-y-3.5 pt-2">
          <p className="text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">
            {t(
              '面向 2027 届湖北专升本考生公益开源。如果这份招考数据整理帮到了你，欢迎随心赞赏支持维护。',
              'Open-source and free for 2027 Hubei transfer exam candidates. If this dataset helps your preparation, consider supporting its upkeep.',
            )}
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 sm:p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Tag color="green" className="m-0 text-xs font-semibold">{t('微信支付', 'WeChat Pay')}</Tag>
                <span className="hidden text-xs text-[var(--c-muted-fg)] sm:inline">{t('扫码赞赏', 'Scan QR')}</span>
              </div>
              <div className="flex w-full max-w-[180px] flex-1 items-center justify-center overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <picture className="block w-full">
                  <source srcSet={withBase('/images/sponsor-wechat.webp')} type="image/webp" />
                  <img
                    src={withBase('/images/sponsor-wechat.png')}
                    alt={t('微信收款码', 'WeChat Pay QR code')}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full object-contain"
                  />
                </picture>
              </div>
            </div>

            <div className="flex flex-col items-center justify-between rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 sm:p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Tag color="blue" className="m-0 text-xs font-semibold">{t('支付宝', 'Alipay')}</Tag>
                <span className="hidden text-xs text-[var(--c-muted-fg)] sm:inline">{t('扫码赞赏', 'Scan QR')}</span>
              </div>
              <div className="flex w-full max-w-[180px] flex-1 items-center justify-center overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <picture className="block w-full">
                  <source srcSet={withBase('/images/sponsor-alipay.webp')} type="image/webp" />
                  <img
                    src={withBase('/images/sponsor-alipay.jpg')}
                    alt={t('支付宝收款码', 'Alipay QR code')}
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
              {t(
                'CC BY-NC-SA 4.0：严禁商用、付费引流或二次贩卖；转载及二开须保留署名并同协议开源。',
                'CC BY-NC-SA 4.0: No commercial use, paid promotion, or resale; derivatives must retain attribution and share alike.',
              )}
            </p>
            <p className="text-[var(--c-fg-sub)]">
              {t('数据纠错与反馈：', 'Corrections & feedback: ')}
              <span className="font-mono font-medium text-[var(--c-accent)]">{t('微信 COTWIKI', 'WeChat COTWIKI')}</span>
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
