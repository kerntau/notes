'use client';

// 27 专升本 C 语言搜集整理合集：右下角克制悬浮推荐卡片 + 按需点击展开详情弹窗（进入页面不自动弹窗）。
// 现代数据编辑材质：实底无模糊、1px 清晰边框、单层克制中性柔影、44px 触控友好关闭热区，可随时关闭（7 天冷却）。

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
const DISMISS_EVENT = 'zsb:dismiss-promo-float';

/** 从站内任意位置按需打开推广/联系弹窗 */
export function openPromoModal(tab: PromoTab = 'preview') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PromoTab>(OPEN_EVENT, { detail: tab }));
  }
}

function shouldShowPromoBanner(): boolean {
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
  try {
    const last = Number(window.localStorage.getItem(FLOAT_DISMISSED_KEY) || '0');
    return !last || Date.now() - last > COOLDOWN_MS;
  } catch {
    return true;
  }
}

function persistPromoDismiss() {
  try {
    window.localStorage.setItem(FLOAT_DISMISSED_KEY, String(Date.now()));
  } catch {
    // 忽略存储异常
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }
}

/** 移动端文档流内单行轻量推荐条：位于顶栏下方，随页面滚动、绝不遮挡正文与操作条 */
export function MobilePromoBar() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (shouldShowPromoBanner()) {
      setVisible(true);
    }
    const onDismiss = () => setVisible(false);
    window.addEventListener(DISMISS_EVENT, onDismiss);
    return () => window.removeEventListener(DISMISS_EVENT, onDismiss);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label={t('C 语言备考资料推荐', 'C language study pack')}
      className="border-b border-[var(--c-border)] bg-[var(--c-surface)] md:hidden"
    >
      <div className="w-wide flex min-h-[44px] items-center justify-between gap-2 pl-4 pr-1">
        <button
          type="button"
          onClick={() => openPromoModal('preview')}
          className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        >
          <BookOpen size={14} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
          <span className="truncate text-xs font-medium text-[var(--c-fg)]">
            {t('27 专升本 C 语言 231 页讲义与题解 PDF', '2027 C Notes & 285 Solutions (231p PDF)')}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[var(--c-accent)]">
            {t('预览', 'View')}
            <ChevronRight size={13} strokeWidth={2} aria-hidden />
          </span>
        </button>
        <button
          type="button"
          onClick={persistPromoDismiss}
          aria-label={t('关闭推荐条', 'Dismiss banner')}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]"
        >
          <X size={15} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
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
    const onDismiss = () => setFloatVisible(false);
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener(DISMISS_EVENT, onDismiss);

    if (shouldShowPromoBanner()) {
      setFloatVisible(true);
    }

    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener(DISMISS_EVENT, onDismiss);
    };
  }, []);

  const handleCloseModal = useCallback(() => {
    setOpen(false);
  }, []);

  const handleDismissFloat = useCallback(() => {
    setFloatVisible(false);
    persistPromoDismiss();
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
          className="fixed right-5 bottom-5 z-40 hidden w-[312px] rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] shadow-[0_8px_24px_rgba(14,15,17,0.12)] transition-colors hover:border-[var(--c-accent)] md:block"
        >
          <button
            type="button"
            onClick={handleDismissFloat}
            aria-label={t('关闭悬浮提示', 'Dismiss')}
            className="absolute top-0 right-0 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-tr-lg text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]"
          >
            <X size={15} strokeWidth={2} aria-hidden />
          </button>

          <button
            type="button"
            onClick={handleOpenFromFloat}
            className="flex w-full cursor-pointer items-center gap-3 p-3 pr-10 text-left"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-[var(--c-border)] bg-white">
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
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--c-accent)]">
                <BookOpen size={12} strokeWidth={2} className="shrink-0" aria-hidden />
                <span className="truncate">{t('搜集整理合集 / PDF', 'Curated PDF Pack')}</span>
              </div>
              <p className="truncate text-sm font-semibold text-[var(--c-fg)]">
                {t('27 专升本 C 语言讲义与题解', '2027 C Notes & 285 Solutions')}
              </p>
              <p className="flex items-center gap-0.5 text-xs text-[var(--c-muted-fg)]">
                <span className="truncate">{t('231 页 285 题，点击查看预览', '231p, click to preview')}</span>
                <ChevronRight size={13} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
              </p>
            </div>
          </button>
        </aside>
      )}

      <Modal
        open={open}
        onCancel={handleCloseModal}
        footer={null}
        width={540}
        centered
        destroyOnHidden
        title={
          <div className="flex items-center gap-2 pr-8">
            <BookOpen size={16} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('27 专升本《C 语言讲义 + 285 题精解》', '2027 C Programming Notes & 285 Solutions')}
            </span>
          </div>
        }
      >
        <div className="space-y-4 pt-2">
          <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {t(
              '按谭浩强第五版主线整理排版，231 页 16 开纯黑白高清 PDF：95 页讲义含 35 张内存/指针/链表图解与 5 张速查表；136 页题解含 213 道一题一考点同步题与 6 套无选择题 150 分实战卷（编程 90 分）。整册与分章双版本到手。',
              'Curated C programming study compilation following Tan Haoqiang 5th ed. (231-page monochrome PDF: 95p lectures with 35 diagrams + 136p with 285 solutions & 6 coding-focused mock exams).',
            )}
          </p>

          <Segmented<PromoTab>
            block
            value={tab}
            onChange={setTab}
            options={[
              { value: 'preview', label: t('实拍内页预览', 'Interior Preview') },
              { value: 'cover', label: t('全套封面与规格', 'Cover & Specs') },
              { value: 'wechat', label: t('联系微信 ouoinaa', 'WeChat ouoinaa') },
            ]}
          />

          {tab === 'preview' && (
            <div className="space-y-2 rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="overflow-hidden rounded-sm border border-[var(--c-border)] bg-white">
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
                {t('16 开纯黑白激光省墨排版，点击图片可放大查看细节', 'Click image to zoom in on diagrams, code, and notes')}
              </p>
            </div>
          )}

          {tab === 'cover' && (
            <div className="flex flex-col items-center rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="w-full max-w-[340px] overflow-hidden rounded-sm border border-[var(--c-border)] bg-white">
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
            <div className="flex flex-col items-center rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-4">
              <div className="w-[184px] overflow-hidden rounded-sm border border-[var(--c-border)] bg-white p-1.5">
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
              <p className="mt-3 text-sm font-medium text-[var(--c-fg)]">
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
              size="large"
              href={SHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1"
            >
              <span>{t('去自动小铺下单（24h 发货）', 'Get PDF Pack (24h Auto Delivery)')}</span>
              <ChevronRight size={15} strokeWidth={2} aria-hidden />
            </Button>
            <Button
              type="default"
              size="large"
              icon={copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
              onClick={handleCopyWechat}
              className="inline-flex min-h-[44px] items-center justify-center"
            >
              {copied ? t('已复制 ouoinaa', 'Copied ouoinaa') : t('复制微信', 'Copy WeChat')}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
            <span>{t('纯 PDF 电子资料（不含视频课）', 'PDF-only study pack')}</span>
            <button
              type="button"
              onClick={handleCloseModal}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center px-2 text-sm text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)]"
            >
              {t('关闭', 'Close')}
            </button>
          </div>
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
      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 font-medium text-[var(--c-fg)] underline decoration-[var(--c-border-strong)] underline-offset-4 transition-colors hover:text-[var(--c-accent)] hover:decoration-[var(--c-accent)] ${className}`}
    >
      {showIcon && <MessageCircle size={14} strokeWidth={1.85} className="shrink-0" aria-hidden />}
      <span>{t(`微信 ${AUTHOR_WECHAT}`, `WeChat ${AUTHOR_WECHAT}`)}</span>
    </button>
  );
}
