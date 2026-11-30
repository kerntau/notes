'use client';

// 27 专升本 C 语言搜集整理合集：右下角克制悬浮卡片 + 按需点击展开详情弹窗（进入页面不自动弹窗）。
// 1) 右下角悬浮卡片展示封面缩略图与简介，点击打开高清内页预览/封面/微信弹窗，可随时关闭（7 天冷却）；
// 2) 页脚点击「微信 ouoinaa」或「C 语言资料预览」亦可随时唤起详情弹窗。

import { useCallback, useEffect, useState } from 'react';
import { Button, Image as AntImage, Modal, Segmented } from 'antd';
import { BookOpen, Check, ChevronRight, Copy, MessageCircle, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';

export const AUTHOR_WECHAT = 'ouoinaa';
export const SHOP_URL = 'https://wzyp.cn/shop/all';

type PromoTab = 'preview' | 'cover' | 'wechat';

const FLOAT_DISMISSED_KEY = 'zsb_c_promo_float_dismissed_v1';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_EVENT = 'zsb:open-promo-modal';

/** 从站内任意位置按需打开推广/联系弹窗 */
export function openPromoModal(tab: PromoTab = 'preview') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PromoTab>(OPEN_EVENT, { detail: tab }));
  }
}

export function PromoModalHost() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [floatVisible, setFloatVisible] = useState(false);
  const [tab, setTab] = useState<PromoTab>('preview');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const nextTab = (e as CustomEvent<PromoTab>).detail;
      if (nextTab === 'preview' || nextTab === 'cover' || nextTab === 'wechat') {
        setTab(nextTab);
      }
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);

    // 自动化无头测试环境不展示悬浮卡片，避免遮挡自动化断言
    if (typeof navigator !== 'undefined' && navigator.webdriver) {
      return () => window.removeEventListener(OPEN_EVENT, onOpen);
    }

    try {
      const last = Number(window.localStorage.getItem(FLOAT_DISMISSED_KEY) || '0');
      if (!last || Date.now() - last > COOLDOWN_MS) {
        setFloatVisible(true);
      }
    } catch {
      // 无痕模式或禁用存储时仍允许展示悬浮卡片
      setFloatVisible(true);
    }

    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const handleCloseModal = useCallback(() => {
    setOpen(false);
  }, []);

  const handleDismissFloat = useCallback(() => {
    setFloatVisible(false);
    try {
      window.localStorage.setItem(FLOAT_DISMISSED_KEY, String(Date.now()));
    } catch {
      // 忽略存储异常
    }
  }, []);

  const handleOpenFromFloat = useCallback(() => {
    setTab('preview');
    setOpen(true);
  }, []);

  const handleCopyWechat = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(AUTHOR_WECHAT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // 降级忽略
    }
  }, []);

  return (
    <>
      {floatVisible && !open && (
        <aside
          aria-label={t('C 语言备考资料悬浮推荐', 'C language study pack floating card')}
          className="fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 w-[272px] max-w-[calc(100vw-1.5rem)] rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)]/95 shadow-lg backdrop-blur-md transition-colors hover:border-[var(--c-accent)]/50 md:right-5 md:bottom-5 md:w-[292px]"
        >
          <button
            type="button"
            onClick={handleDismissFloat}
            aria-label={t('关闭悬浮提示', 'Dismiss')}
            className="absolute top-1.5 right-1.5 z-10 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-bg)] hover:text-[var(--c-fg)]"
          >
            <X size={13} strokeWidth={2} aria-hidden />
          </button>

          <button
            type="button"
            onClick={handleOpenFromFloat}
            className="flex w-full cursor-pointer items-center gap-2.5 p-2.5 pr-7 text-left"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
              <picture className="block h-full w-full">
                <source srcSet={withBase('/images/promo-c-cover.webp')} type="image/webp" />
                <img
                  src={withBase('/images/promo-c-cover.jpg')}
                  alt={t('C 语言讲义与题解封面', 'C Programming Notes & Solutions Cover')}
                  loading="lazy"
                  decoding="async"
                  className="block h-full w-full object-cover"
                />
              </picture>
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1 text-xs font-medium text-[var(--c-accent)]">
                <BookOpen size={12} strokeWidth={2} className="shrink-0" aria-hidden />
                <span className="truncate">{t('搜集整理合集 · PDF', 'Curated PDF Pack')}</span>
              </div>
              <p className="truncate text-xs font-semibold text-[var(--c-fg)]">
                {t('27 专升本 C 语言讲义与题解', '2027 C Notes & 285 Solutions')}
              </p>
              <p className="flex items-center gap-0.5 text-xs text-[var(--c-muted-fg)]">
                <span className="truncate">{t('231 页 285 题 · 点击查看预览', '231p · Click to preview')}</span>
                <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
              </p>
            </div>
          </button>
        </aside>
      )}

      <Modal
        open={open}
        onCancel={handleCloseModal}
        footer={null}
        width={520}
        centered
        destroyOnHidden
        title={
          <div className="flex items-center gap-2 pr-6">
            <BookOpen size={15} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('搜集整理 · 27 专升本《C 语言讲义 + 285 题精解》', 'Curated Pack · 2027 C Programming Notes & 285 Solutions')}
            </span>
          </div>
        }
      >
        <div className="space-y-3.5 pt-1.5">
          <p className="text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">
            {t(
              '搜集整理的专升本 C 语言备考合集（按谭浩强第五版主线整理排版，231 页 16 开纯黑白高清 PDF）：95 页讲义含 35 张内存/指针/链表图解 + 5 张速查表；136 页题解含 213 道一题一考点同步题 + 6 套无选择题 150 分实战卷（编程 90 分）。整册与分章双版本到手，3 月群内免费领各大机构押题卷。',
              'Curated C programming study compilation following Tan Haoqiang 5th ed. (231-page monochrome PDF: 95p lectures with 35 diagrams + 136p with 285 solutions & 6 coding-focused mock exams). Full-book and chapter-split packs included.',
            )}
          </p>

          <Segmented<PromoTab>
            block
            value={tab}
            onChange={setTab}
            options={[
              { value: 'preview', label: t('实拍内页预览（点击放大）', 'Interior Preview') },
              { value: 'cover', label: t('全套封面与规格', 'Cover & Specs') },
              { value: 'wechat', label: t('联系微信 ouoinaa', 'WeChat ouoinaa') },
            ]}
          />

          {tab === 'preview' && (
            <div className="space-y-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5">
              <div className="overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <AntImage
                  src={withBase('/images/promo-c-preview.webp')}
                  fallback={withBase('/images/promo-c-preview.jpg')}
                  alt={t('C语言讲义与285题精解 4页高清内页试读预览', '4-page interior preview of C Programming Notes & Solutions')}
                  className="block h-auto w-full"
                  preview={{
                    mask: t('点击查看大图细节', 'Click to zoom'),
                  }}
                />
              </div>
              <p className="text-center text-xs text-[var(--c-muted-fg)]">
                {t('16 开纯黑白激光省墨排版 · 点击图片可放大查看代码、图解与易错点细节', 'Click image to zoom in on diagrams, code, and notes')}
              </p>
            </div>
          )}

          {tab === 'cover' && (
            <div className="flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="w-full max-w-[340px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <AntImage
                  src={withBase('/images/promo-c-cover.webp')}
                  fallback={withBase('/images/promo-c-cover.jpg')}
                  alt={t('C语言讲义与题解 PDF版封面', 'C Programming Notes & Solutions PDF Cover')}
                  className="block h-auto w-full"
                  preview={{
                    mask: t('点击查看大图', 'Click to zoom'),
                  }}
                />
              </div>
            </div>
          )}

          {tab === 'wechat' && (
            <div className="flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-4">
              <div className="w-[184px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white p-1.5">
                <picture className="block w-full">
                  <source srcSet={withBase('/images/promo-wx-qr.webp')} type="image/webp" />
                  <img
                    src={withBase('/images/promo-wx-qr.png')}
                    alt={t('微信 ouoinaa 二维码', 'WeChat QR code ouoinaa')}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full object-contain"
                  />
                </picture>
              </div>
              <p className="mt-2.5 text-xs font-medium text-[var(--c-fg)]">
                {t('微信：ouoinaa（数据纠错 / 领试读 / 购后进售后群）', 'WeChat: ouoinaa (feedback / sample preview / after-sales)')}
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                {t('人工客服与售后时间：每天 10:00 — 15:00', 'Support hours: 10:00 – 15:00 daily')}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--c-border)] pt-3">
            <Button
              type="primary"
              href={SHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1"
            >
              <span>{t('去自动小铺下单（24h 发货）', 'Get PDF Pack (24h Auto Delivery)')}</span>
              <ChevronRight size={14} strokeWidth={2} aria-hidden />
            </Button>
            <Button
              type="default"
              icon={copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
              onClick={handleCopyWechat}
              className="inline-flex items-center justify-center"
            >
              {copied ? t('已复制 ouoinaa', 'Copied ouoinaa') : t('复制微信', 'Copy WeChat')}
            </Button>
          </div>

          <p className="flex items-center justify-between text-xs text-[var(--c-muted-fg)]">
            <span>{t('纯 PDF 电子资料（不含视频课） · 搜集整理合集', 'PDF-only study pack · Curated compilation')}</span>
            <button
              type="button"
              onClick={handleCloseModal}
              className="cursor-pointer text-[var(--c-fg-sub)] underline-offset-2 transition-colors hover:text-[var(--c-fg)] hover:underline"
            >
              {t('关闭', 'Close')}
            </button>
          </p>
        </div>
      </Modal>
    </>
  );
}

/** 轻量可点击微信联系按钮：点击后直接唤起推广与微信弹窗 */
export function WechatContactButton({
  className = '',
  showIcon = false,
  defaultTab = 'wechat',
}: {
  className?: string;
  showIcon?: boolean;
  defaultTab?: PromoTab;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => openPromoModal(defaultTab)}
      className={`inline-flex cursor-pointer items-center gap-1 font-mono font-medium text-[var(--c-fg)] underline decoration-[var(--c-border-strong)] underline-offset-2 transition-colors hover:text-[var(--c-accent)] hover:decoration-[var(--c-accent)] ${className}`}
    >
      {showIcon && <MessageCircle size={13} strokeWidth={1.85} className="shrink-0" aria-hidden />}
      <span>{t(`微信 ${AUTHOR_WECHAT}`, `WeChat ${AUTHOR_WECHAT}`)}</span>
    </button>
  );
}
