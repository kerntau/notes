'use client';

// 开源免费声明与作者赞赏弹窗：基于 Base UI Dialog 的现代政务清爽排版。

import { useState } from 'react';
import { Coffee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { AUTHOR_WECHAT } from './promo-modal';

type PayChannel = 'wechat' | 'alipay';

export function SponsorTrigger({
  label,
  size = 'small',
  block = false,
  variant = 'default',
}: {
  label?: string;
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  variant?: 'default' | 'header' | 'utility';
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<PayChannel>('wechat');
  const displayLabel = label ?? t('请作者喝杯咖啡', 'Buy the author a coffee');

  return (
    <>
      {variant === 'utility' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[24px] cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs leading-none text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
        >
          <Coffee size={12} strokeWidth={1.9} className="shrink-0" aria-hidden />
          <span>{displayLabel}</span>
        </button>
      ) : variant === 'header' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-surface)] px-2.5 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-border-strong)] hover:text-[var(--c-fg)]"
        >
          <Coffee size={13} strokeWidth={1.85} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
          <span>{displayLabel}</span>
        </button>
      ) : (
        <Button
          variant="secondary"
          size={size}
          block={block}
          icon={<Coffee size={14} strokeWidth={1.85} aria-hidden />}
          onClick={() => setOpen(true)}
          className="min-h-[38px]"
        >
          {displayLabel}
        </Button>
      )}

      <Modal
        open={open}
        onOpenChange={setOpen}
        width={420}
        title={
          <div className="flex items-center gap-2">
            <Coffee size={16} strokeWidth={1.85} className="text-[var(--c-navy)] dark:text-[var(--c-accent)]" aria-hidden />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('支持项目持续维护', 'Support Ongoing Maintenance')}
            </span>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {t(
              '面向 2027 届湖北专升本考生公益开源、免费使用。若这份招考数据整理帮到了你，欢迎随心赞赏支持后续简章校对与维护。',
              'Open-source and free for 2027 Hubei transfer exam candidates. If this dataset helps your preparation, consider supporting ongoing charter updates.',
            )}
          </p>

          <Segmented<PayChannel>
            block
            value={channel}
            onChange={setChannel}
            options={[
              { value: 'wechat', label: t('微信支付', 'WeChat Pay') },
              { value: 'alipay', label: t('支付宝', 'Alipay') },
            ]}
          />

          <div className="flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-5">
            <div className="w-[196px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white p-1.5">
              {channel === 'wechat' ? (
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
              ) : (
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
              )}
            </div>
            <p className="mt-3 text-sm text-[var(--c-muted-fg)]">
              {channel === 'wechat'
                ? t('使用微信扫一扫赞赏', 'Scan with WeChat to support')
                : t('使用支付宝扫一扫赞赏', 'Scan with Alipay to support')}
            </p>
          </div>

          <div className="space-y-1 border-t border-[var(--c-border)] pt-3 text-xs leading-relaxed text-[var(--c-muted-fg)]">
            <p>
              {t(
                'CC BY-NC-SA 4.0：非商业公益开源，禁止第三方搬运或二次贩卖。',
                'CC BY-NC-SA 4.0: Non-commercial open source; no unauthorized resale.',
              )}
            </p>
            <p className="text-[var(--c-fg-sub)]">
              {t('数据纠错与反馈：', 'Corrections & feedback: ')}
              <span className="font-medium text-[var(--c-fg)]">{t(`微信 ${AUTHOR_WECHAT}`, `WeChat ${AUTHOR_WECHAT}`)}</span>
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
