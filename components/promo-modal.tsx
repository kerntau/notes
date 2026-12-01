'use client';

// 27 专升本《C 语言讲义 + 285 题精解》零占位推广组件：
// 仅保留顶栏/抽屉/页脚轻入口、右下角零占位悬浮挂件及基于 Base UI Dialog 的高清试读弹窗（无任何页面内占位广告）。

import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Check, ChevronRight, Copy, MessageCircle, X, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { Modal } from '@/components/ui/dialog';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';

export const AUTHOR_WECHAT = 'ouoinaa';
export const SHOP_URL = 'https://wzyp.cn/shop/all';

export type PromoTab = 'preview' | 'cover' | 'wechat';

const WIDGET_DISMISSED_KEY = 'zsb_c_promo_widget_dismissed_v1';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_EVENT = 'zsb:open-promo-modal';

/** 精准识别考试科目是否涉及 C 语言 */
export function isCLanguageCourse(course?: string | null): boolean {
  if (!course) return false;
  const text = course.trim();
  if (!text) return false;
  if (/c\+\+|c#|python|java|javascript|vb/i.test(text)) return false;
  return /c\s*语言|(?<![a-z])c\s*程序设计|高级语言程序设计/i.test(text);
}

/** 从站内任意位置按需唤起高清试读与下单弹窗 */
export function openPromoModal(tab: PromoTab = 'preview') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PromoTab>(OPEN_EVENT, { detail: tab }));
  }
}

function PromoCoverThumb({
  className,
  alt,
}: {
  className?: string;
  alt: string;
}) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-sm border border-[var(--c-border-strong)] bg-white',
        className,
      )}
    >
      <picture className="block h-full w-full">
        <source srcSet={withBase('/images/promo-c-cover.webp')} type="image/webp" />
        <img
          src={withBase('/images/promo-c-cover.jpg')}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="block h-full w-full object-cover"
        />
      </picture>
    </div>
  );
}

/** 顶部政务实用条克制入口 */
export function PromoHeaderTrigger({ variant = 'utility' }: { variant?: 'utility' | 'pill' }) {
  const { t } = useI18n();
  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={() => openPromoModal('preview')}
        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--c-accent)] transition-colors hover:border-[var(--c-accent)] hover:bg-[var(--c-card)]"
      >
        <BookOpen size={13} strokeWidth={1.9} className="shrink-0" aria-hidden />
        <span>{t('C语言资料', 'C Notes PDF')}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => openPromoModal('preview')}
      className="inline-flex cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium text-[var(--c-navy)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)] dark:text-[var(--c-accent)]"
    >
      <BookOpen size={12} strokeWidth={2} className="shrink-0" aria-hidden />
      <span>{t('C语言资料', 'C Notes')}</span>
    </button>
  );
}

/** 移动端侧滑抽屉内的紧凑资料入口卡 */
export function PromoDrawerCard({ onOpen }: { onOpen?: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openPromoModal('preview');
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-bg)] p-2.5 text-left transition-colors hover:border-[var(--c-accent)]"
    >
      <PromoCoverThumb
        className="h-14 w-14"
        alt={t('C语言讲义与285题精解封面', 'C Programming Notes Cover')}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium text-[var(--c-muted-fg)]">
          {t('2027 站长自编 · PDF', '2027 Author Edition · PDF')}
        </p>
        <p className="truncate text-sm font-semibold text-[var(--c-fg)]">
          {t('C 语言讲义与 285 题', 'C Notes & 285 Solutions')}
        </p>
        <p className="tnum truncate text-xs text-[var(--c-fg-sub)]">
          {t('231 页 · 6 套无选择卷', '231p · 6 No-MCQ Mocks')}
        </p>
      </div>
      <ChevronRight size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
    </button>
  );
}

/** 全站右下角零占位悬浮挂件：默认轻巧胶囊，桌面端悬停弹出精简详情卡，点击直达高清试读弹窗，可随时关闭 */
export function PromoFloatingWidget() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      const last = Number(window.localStorage.getItem(WIDGET_DISMISSED_KEY) || '0');
      if (!last || Date.now() - last > COOLDOWN_MS) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismissWidget = (e: React.MouseEvent) => {
    e.stopPropagation();
    setVisible(false);
    setExpanded(false);
    try {
      window.localStorage.setItem(WIDGET_DISMISSED_KEY, String(Date.now()));
    } catch {
      // 忽略存储异常
    }
  };

  return (
    <div
      className="fixed right-3.5 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end md:right-5 md:bottom-5"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      {/* 桌面端悬停书签折页卡（无气泡/无星星/无三格模板，移入无缝衔接） */}
      {expanded && (
        <div className="hidden pb-2 md:block">
          <aside
            aria-label={t('27 专升本 C 语言自编资料预览卡', '2027 C Study Pack Quick Preview')}
            className="soft-reveal w-[296px] rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] p-3.5 shadow-[var(--shadow-md)]"
          >
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="group relative shrink-0 cursor-pointer"
                aria-label={t('查看 4 页高清试读', 'Open 4-page preview')}
              >
                <PromoCoverThumb
                  className="h-[76px] w-[76px] transition-colors group-hover:border-[var(--c-accent)]"
                  alt={t('C 语言讲义与 285 题精解封面', 'C Notes & 285 Solutions Cover')}
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-[var(--c-muted-fg)]">
                    {t('2027 站长自编 · PDF', '2027 Author PDF')}
                  </span>
                  <button
                    type="button"
                    onClick={dismissWidget}
                    aria-label={t('关闭悬浮资料挂件', 'Close promo widget')}
                    className="-mr-1 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <X size={13} strokeWidth={2} aria-hidden />
                  </button>
                </div>

                <p className="mt-0.5 text-sm font-bold leading-snug text-[var(--c-fg)]">
                  {t('C 语言讲义 + 285 题', 'C Notes & 285 Solutions')}
                </p>
                <p className="tnum mt-1 text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t('231 页 · 35 幅内存图 · 6 套无选择实战卷', '231p · 35 memory diagrams · 6 no-MCQ mocks')}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--c-border)] pt-2.5">
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="inline-flex cursor-pointer items-center rounded-sm bg-[var(--c-navy)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--c-accent)] dark:bg-[var(--c-accent)] dark:hover:bg-[var(--c-accent-hover)]"
              >
                {t('免费试读 4 页', 'Read 4-page sample')}
              </button>

              <a
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                <span>{t('自动小铺', 'Order PDF')}</span>
                <ChevronRight size={13} strokeWidth={2} aria-hidden />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* 右下角克制书签条（方正纸感，无圆形头像与橙色红点） */}
      <div className="flex items-stretch overflow-hidden rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)]/96 shadow-[var(--shadow-sm)] backdrop-blur-sm transition-colors hover:border-[var(--c-navy)] dark:hover:border-[var(--c-accent)]">
        <button
          type="button"
          onClick={() => openPromoModal('preview')}
          className="flex cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-left"
          aria-label={t('打开 27 专升本 C 语言讲义与 285 题试读', 'Open 2027 C study pack preview')}
        >
          <PromoCoverThumb
            className="hidden h-8 w-8 md:block"
            alt={t('C 语言讲义封面', 'C Notes Cover')}
          />
          <BookOpen
            size={14}
            strokeWidth={1.9}
            className="shrink-0 text-[var(--c-navy)] dark:text-[var(--c-accent)] md:hidden"
            aria-hidden
          />
          <span className="hidden md:block">
            <span className="block text-xs font-semibold leading-tight text-[var(--c-fg)]">
              {t('C 语言讲义 + 285 题', 'C Notes & 285 Qs')}
            </span>
            <span className="tnum mt-0.5 block text-xs leading-tight text-[var(--c-muted-fg)]">
              {t('231 页 PDF · 试读 4 页', '231p PDF · 4p sample')}
            </span>
          </span>
          <span className="text-xs font-medium text-[var(--c-fg)] md:hidden">
            {t('C语言资料', 'C Notes')}
          </span>
        </button>

        <button
          type="button"
          onClick={dismissWidget}
          aria-label={t('隐藏悬浮资料挂件', 'Hide floating promo widget')}
          className="inline-flex w-8 shrink-0 cursor-pointer items-center justify-center border-l border-[var(--c-border)] text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
        >
          <X size={13} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** 高清试读与下单弹窗（Base UI Dialog）+ 300 DPI 图片放大灯箱 + 挂载右下角悬浮挂件 */
export function PromoModalHost() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PromoTab>('preview');
  const [copied, setCopied] = useState(false);
  const [zoomImg, setZoomImg] = useState<{ src: string; fallback: string; alt: string } | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const nextTab = (e as CustomEvent<PromoTab>).detail;
      if (nextTab === 'preview' || nextTab === 'cover' || nextTab === 'wechat') {
        setTab(nextTab);
      }
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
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

  const highlights = [
    t('95 页讲义：35 幅自绘内存/指针/链表图解 + 5 张速查表', '95p notes: 35 memory/pointer diagrams + 5 cheat sheets'),
    t('136 页题解：213 道同步题 + 6 套 150 分无选择题实战卷', '136p solutions: 213 drills + 6 coding-focused 150-pt mocks'),
    t('整册可点击书签版 + 40 份分章包，16 开黑白激光省墨', 'Bookmarked full PDF + 40 chapter packs, laser print-ready'),
    t('一单一户进正版售后群，3 月群内免费领各大机构押题卷', 'After-sales group access + free March exam-prep mocks'),
  ];

  return (
    <>
      <PromoFloatingWidget />

      <Modal
        open={open}
        onOpenChange={setOpen}
        width={780}
        title={
          <div className="flex items-center gap-2 pr-4">
            <BookOpen size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-navy)] dark:text-[var(--c-accent)]" aria-hidden />
            <span className="truncate text-base font-semibold text-[var(--c-fg)]">
              {t('《C 语言讲义 + 285 题精解》PDF', 'C Notes & 285 Solutions PDF')}
            </span>
            <span className="hidden shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-snug text-[var(--c-accent)] sm:inline-flex">
              {t('27 专升本 · 谭浩强第五版主线', '2027 · Tan 5th Ed.')}
            </span>
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] md:gap-5">
          {/* 左侧：零截断 3 档画廊 */}
          <div className="flex min-w-0 flex-col gap-3">
            <Segmented<PromoTab>
              block
              value={tab}
              onChange={setTab}
              options={[
                { value: 'preview', label: t('内页试读', 'Preview') },
                { value: 'cover', label: t('全套封面', 'Cover') },
                { value: 'wechat', label: t('微信客服', 'WeChat') },
              ]}
            />

            {tab === 'preview' && (
              <div className="space-y-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 sm:p-3">
                <button
                  type="button"
                  onClick={() =>
                    setZoomImg({
                      src: withBase('/images/promo-c-preview.webp'),
                      fallback: withBase('/images/promo-c-preview.jpg'),
                      alt: t('C语言讲义与285题精解 4页高清内页试读预览', '4-page interior preview'),
                    })
                  }
                  className="group relative block w-full cursor-zoom-in overflow-hidden rounded-md border border-[var(--c-border)] bg-white"
                >
                  <picture className="block w-full">
                    <source srcSet={withBase('/images/promo-c-preview.webp')} type="image/webp" />
                    <img
                      src={withBase('/images/promo-c-preview.jpg')}
                      alt={t('C语言讲义与285题精解 4页高清内页试读预览', '4-page interior preview of C Programming Notes & Solutions')}
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full"
                    />
                  </picture>
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-[var(--c-navy-deep)]/85 px-2 py-1 text-xs font-medium text-white opacity-90 transition-opacity group-hover:opacity-100">
                    <ZoomIn size={12} aria-hidden />
                    {t('放大试读', 'Zoom')}
                  </span>
                </button>
                <p className="text-center text-xs text-[var(--c-muted-fg)]">
                  {t('点击放大查看 300 DPI 代码与内存图', 'Click image to inspect 300 DPI pages')}
                </p>
              </div>
            )}

            {tab === 'cover' && (
              <div className="flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
                <button
                  type="button"
                  onClick={() =>
                    setZoomImg({
                      src: withBase('/images/promo-c-cover.webp'),
                      fallback: withBase('/images/promo-c-cover.jpg'),
                      alt: t('C语言讲义与题解 PDF版封面', 'C Programming Notes Cover'),
                    })
                  }
                  className="group relative w-full max-w-[260px] cursor-zoom-in overflow-hidden rounded-md border border-[var(--c-border)] bg-white sm:max-w-[300px]"
                >
                  <picture className="block w-full">
                    <source srcSet={withBase('/images/promo-c-cover.webp')} type="image/webp" />
                    <img
                      src={withBase('/images/promo-c-cover.jpg')}
                      alt={t('C语言讲义与题解 PDF版封面', 'C Programming Notes & Solutions PDF Cover')}
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full"
                    />
                  </picture>
                </button>
                <p className="mt-2 text-center text-xs text-[var(--c-muted-fg)]">
                  {t('整册 2 册书签版 + 40 份分章包 + 5 张速查表', '2 bookmarked volumes + 40 chapter packs + 5 cheat sheets')}
                </p>
              </div>
            )}

            {tab === 'wechat' && (
              <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-4">
                <div className="w-[164px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white p-1.5 sm:w-[180px]">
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
                <p className="mt-2.5 text-sm font-semibold text-[var(--c-fg)]">
                  {t(`微信：${AUTHOR_WECHAT}`, `WeChat: ${AUTHOR_WECHAT}`)}
                </p>
                <p className="mt-0.5 text-center text-xs text-[var(--c-fg-sub)]">
                  {t('领试读 / 数据纠错 / 购后进正版售后群', 'Sample preview / feedback / after-sales group')}
                </p>
                <p className="mt-1 text-xs text-[var(--c-muted-fg)]">
                  {t('人工客服：每天 10:00 — 15:00', 'Support: 10:00 – 15:00 daily')}
                </p>
              </div>
            )}
          </div>

          {/* 右侧：规格参数 + 亮点清单 + 操作栏 */}
          <div className="flex min-w-0 flex-col justify-between gap-3.5">
            <div className="space-y-3">
              <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-lg bg-[var(--c-surface)]/75 py-2.5 text-center">
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-fg)]">{t('231 页', '231p')}</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('讲义+题解', 'Notes+Sol.')}</p>
                </div>
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-accent)]">{t('285 题', '285 Qs')}</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('含 6 套卷', '6 Mock Sets')}</p>
                </div>
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-fg)]">{t('43 份', '43 PDFs')}</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('整册+分章', 'Full+Split')}</p>
                </div>
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check
                      size={15}
                      strokeWidth={2.2}
                      className="mt-0.5 shrink-0 text-[var(--c-emerald)]"
                      aria-hidden
                    />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 border-t border-[var(--c-border)] pt-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <a href={SHOP_URL} target="_blank" rel="noopener noreferrer" className="block w-full">
                  <Button
                    variant="navy"
                    size="large"
                    block
                    icon={<ChevronRight size={15} strokeWidth={2} aria-hidden />}
                    iconPosition="right"
                    className="min-h-[42px] font-semibold"
                  >
                    {t('去自动小铺下单', 'Order PDF Pack')}
                  </Button>
                </a>
                <Button
                  variant="secondary"
                  size="large"
                  icon={copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                  onClick={handleCopyWechat}
                  className="min-h-[42px] px-3"
                >
                  {copied ? t('已复制', 'Copied') : t('复制微信', 'WeChat')}
                </Button>
              </div>
              <p className="text-center text-xs text-[var(--c-muted-fg)]">
                {t('24h 自动发货 · 纯 PDF 电子版 · 客服 10:00–15:00', '24h auto delivery · PDF-only · Support 10:00–15:00')}
              </p>
            </div>
          </div>
        </div>
      </Modal>

      {/* 高清原图放大查看灯箱 */}
      <Modal
        open={Boolean(zoomImg)}
        onOpenChange={(next) => {
          if (!next) setZoomImg(null);
        }}
        width={960}
        title={zoomImg?.alt ?? t('高清原图预览', 'High-Res Preview')}
        bodyClassName="bg-[var(--c-bg)] p-3"
      >
        {zoomImg && (
          <div className="overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
            <picture className="block w-full">
              <source srcSet={zoomImg.src} type="image/webp" />
              <img src={zoomImg.fallback} alt={zoomImg.alt} className="block h-auto w-full" />
            </picture>
          </div>
        )}
      </Modal>
    </>
  );
}

/** 轻量可点击微信联系按钮：点击后直接唤起微信客服页签 */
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
      className={cn(
        'inline-flex min-h-[36px] cursor-pointer items-center gap-1 font-medium text-[var(--c-fg)] underline decoration-[var(--c-border-strong)] underline-offset-4 transition-colors hover:text-[var(--c-accent)] hover:decoration-[var(--c-accent)]',
        className,
      )}
    >
      {showIcon && <MessageCircle size={14} strokeWidth={1.85} className="shrink-0" aria-hidden />}
      <span>{t(`微信 ${AUTHOR_WECHAT}`, `WeChat ${AUTHOR_WECHAT}`)}</span>
    </button>
  );
}
