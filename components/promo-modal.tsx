'use client';

// 27 专升本《C 语言讲义 + 285 题精解》原生 Ant Design v6 推广套件：
// 包含顶栏/抽屉/页脚轻入口、桌面右下角零占位悬浮挂件，以及高清 3 档试读弹窗与原图放大灯箱。

import { useCallback, useEffect, useState } from 'react';
import { Button, Modal, Segmented } from 'antd';
import { BookOpen, Check, ChevronRight, Copy, MessageCircle, X, ZoomIn } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { withBase } from '@/lib/zsb/base-path';

export const AUTHOR_WECHAT = 'ouoinaa';
export const SHOP_URL = 'https://wzyp.cn/item/wstzio';

export type PromoTab = 'preview' | 'cover' | 'wechat';

const WIDGET_DISMISSED_KEY = 'zsb_c_promo_widget_dismissed_v1';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_EVENT = 'zsb:open-promo-modal';

/** 从站内任意位置按需唤起高清试读与下单弹窗 */
export function openPromoModal(tab: PromoTab = 'preview') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PromoTab>(OPEN_EVENT, { detail: tab }));
  }
}

function PromoCoverThumb({ className, alt }: { className?: string; alt: string }) {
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

/** 顶栏克制资料入口 */
export function PromoHeaderTrigger() {
  return (
    <Button
      type="text"
      size="small"
      icon={<BookOpen size={14} strokeWidth={1.9} className="text-[var(--c-accent)]" />}
      onClick={() => openPromoModal('preview')}
      className="inline-flex items-center justify-center font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]"
    >
      C语言资料
    </Button>
  );
}

/** 移动端抽屉内的紧凑资料入口卡 */
export function PromoDrawerCard({ onOpen }: { onOpen?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openPromoModal('preview');
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-bg)] p-2.5 text-left transition-colors hover:border-[var(--c-accent)]"
    >
      <PromoCoverThumb className="h-14 w-14" alt="C语言讲义与285题精解封面" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium text-[var(--c-muted-fg)]">2027 站长自编 · PDF</p>
        <p className="truncate text-sm font-semibold text-[var(--c-fg)]">C 语言讲义与 285 题</p>
        <p className="tnum truncate text-xs text-[var(--c-fg-sub)]">231 页 · 6 套无选择卷</p>
      </div>
      <ChevronRight size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
    </button>
  );
}

/** 全站桌面右下角零占位悬浮挂件：悬停展开预览卡，点击直达高清试读弹窗，可关闭（7 天冷却） */
function PromoFloatingWidget() {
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
      className="fixed right-5 bottom-5 z-40 hidden flex-col items-end md:flex"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      {expanded && (
        <div className="pb-2">
          <aside
            aria-label="27 专升本 C 语言自编资料预览卡"
            className="soft-reveal w-[296px] rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] p-3.5 shadow-[var(--shadow-md)]"
          >
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="group relative shrink-0 cursor-pointer"
                aria-label="查看 4 页高清试读"
              >
                <PromoCoverThumb
                  className="h-[76px] w-[76px] transition-colors group-hover:border-[var(--c-accent)]"
                  alt="C 语言讲义与 285 题精解封面"
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-[var(--c-muted-fg)]">2027 站长自编 · PDF</span>
                  <button
                    type="button"
                    onClick={dismissWidget}
                    aria-label="关闭悬浮资料挂件"
                    className="-mr-1 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <X size={13} strokeWidth={2} aria-hidden />
                  </button>
                </div>

                <p className="mt-0.5 text-sm font-bold leading-snug text-[var(--c-fg)]">
                  C 语言讲义 + 285 题
                </p>
                <p className="tnum mt-1 text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  231 页 · 35 幅内存图 · 6 套无选择实战卷
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--c-border)] pt-2.5">
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="inline-flex cursor-pointer items-center rounded-sm bg-[var(--c-navy)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--c-accent)]"
              >
                免费试读 4 页
              </button>

              <a
                href={SHOP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                <span>自动小铺</span>
                <ChevronRight size={13} strokeWidth={2} aria-hidden />
              </a>
            </div>
          </aside>
        </div>
      )}

      <div className="flex items-stretch overflow-hidden rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)]/96 shadow-[var(--shadow-sm)] backdrop-blur-sm transition-colors hover:border-[var(--c-accent)]">
        <button
          type="button"
          onClick={() => openPromoModal('preview')}
          className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left"
        >
          <PromoCoverThumb className="h-9 w-9" alt="C语言讲义封面缩略图" />
          <span className="block">
            <span className="block text-xs font-semibold leading-tight text-[var(--c-fg)]">
              C 语言讲义 + 285 题
            </span>
            <span className="tnum mt-0.5 block text-xs leading-tight text-[var(--c-muted-fg)]">
              231 页 PDF · 试读 4 页
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={dismissWidget}
          aria-label="隐藏悬浮资料挂件"
          className="inline-flex w-8 shrink-0 cursor-pointer items-center justify-center border-l border-[var(--c-border)] text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
        >
          <X size={13} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}

const HIGHLIGHTS = [
  '95 页讲义：35 幅自绘内存/指针/链表图解 + 5 张速查表',
  '136 页题解：213 道同步题 + 6 套 150 分无选择题实战卷',
  '整册可点击书签版 + 40 份分章包，16 开黑白激光省墨',
  '一单一户进正版售后群，3 月群内免费领各大机构押题卷',
];

/** 高清试读与下单弹窗 + 放大查看灯箱 + 右下角悬浮挂件 */
export function PromoModalHost() {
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
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const handleCopyWechat = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(AUTHOR_WECHAT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // 忽略剪贴板权限异常
    }
  }, []);

  return (
    <>
      <PromoFloatingWidget />

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={780}
        centered
        destroyOnHidden
        title={
          <div className="flex items-center gap-2 pr-4">
            <BookOpen size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span className="truncate text-base font-semibold text-[var(--c-fg)]">
              《C 语言讲义 + 285 题精解》PDF
            </span>
            <span className="hidden shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-snug text-[var(--c-accent)] sm:inline-flex">
              27 专升本 · 谭浩强第五版主线
            </span>
          </div>
        }
      >
        <div className="grid gap-4 pt-2 md:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] md:gap-5">
          {/* 左侧：3 档画廊 */}
          <div className="flex min-w-0 flex-col gap-3">
            <Segmented<PromoTab>
              block
              value={tab}
              onChange={setTab}
              options={[
                { value: 'preview', label: '内页试读' },
                { value: 'cover', label: '全套封面' },
                { value: 'wechat', label: '微信客服' },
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
                      alt: 'C语言讲义与285题精解 4页高清内页试读预览',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in overflow-hidden rounded-md border border-[var(--c-border)] bg-white"
                >
                  <picture className="block w-full">
                    <source srcSet={withBase('/images/promo-c-preview.webp')} type="image/webp" />
                    <img
                      src={withBase('/images/promo-c-preview.jpg')}
                      alt="C语言讲义与285题精解 4页高清内页试读预览"
                      className="block h-auto w-full object-contain"
                    />
                  </picture>
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-slate-900/75 px-2 py-1 text-xs font-medium text-white transition-opacity group-hover:bg-slate-900/90">
                    <ZoomIn size={12} aria-hidden />
                    点击放大原图
                  </span>
                </button>
                <p className="text-center text-xs text-[var(--c-muted-fg)]">
                  实拍 4 页内页排版 · 讲义图解 + 同步习题解析
                </p>
              </div>
            )}

            {tab === 'cover' && (
              <div className="space-y-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 sm:p-3">
                <button
                  type="button"
                  onClick={() =>
                    setZoomImg({
                      src: withBase('/images/promo-c-cover.webp'),
                      fallback: withBase('/images/promo-c-cover.jpg'),
                      alt: '27 专升本 C语言讲义与285题精解全套封面',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in overflow-hidden rounded-md border border-[var(--c-border)] bg-white"
                >
                  <picture className="block w-full">
                    <source srcSet={withBase('/images/promo-c-cover.webp')} type="image/webp" />
                    <img
                      src={withBase('/images/promo-c-cover.jpg')}
                      alt="27 专升本 C语言讲义与285题精解全套封面"
                      className="block h-auto w-full object-contain"
                    />
                  </picture>
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-slate-900/75 px-2 py-1 text-xs font-medium text-white transition-opacity group-hover:bg-slate-900/90">
                    <ZoomIn size={12} aria-hidden />
                    点击放大原图
                  </span>
                </button>
                <p className="text-center text-xs text-[var(--c-muted-fg)]">
                  纯 PDF 电子版 · 整册 + 40 份分章讲义与题解
                </p>
              </div>
            )}

            {tab === 'wechat' && (
              <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-5 text-center">
                <div className="w-[184px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white p-1.5">
                  <picture className="block w-full">
                    <source srcSet={withBase('/images/promo-wx-qr.webp')} type="image/webp" />
                    <img
                      src={withBase('/images/promo-wx-qr.png')}
                      alt={`站长微信二维码 ${AUTHOR_WECHAT}`}
                      className="block h-auto w-full object-contain"
                    />
                  </picture>
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--c-fg)]">
                  微信号：<span className="font-mono text-[var(--c-accent)]">{AUTHOR_WECHAT}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--c-muted-fg)]">
                  扫码添加咨询资料、数据纠错或进入正版售后群 · 客服 10:00–15:00
                </p>
              </div>
            )}
          </div>

          {/* 右侧：规格参数 + 亮点 + 操作 */}
          <div className="flex min-w-0 flex-col justify-between gap-3.5">
            <div className="space-y-3">
              <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-lg bg-[var(--c-surface)]/75 py-2.5 text-center">
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-fg)]">231 页</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">讲义+题解</p>
                </div>
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-accent)]">285 题</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">含 6 套卷</p>
                </div>
                <div className="px-1.5">
                  <p className="text-base font-bold text-[var(--c-fg)]">43 份</p>
                  <p className="text-xs text-[var(--c-muted-fg)]">整册+分章</p>
                </div>
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
                {HIGHLIGHTS.map((item) => (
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
                    type="primary"
                    size="large"
                    block
                    icon={<ChevronRight size={15} strokeWidth={2} aria-hidden />}
                    iconPlacement="end"
                    className="font-semibold"
                  >
                    去自动小铺下单
                  </Button>
                </a>
                <Button
                  size="large"
                  icon={copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                  onClick={handleCopyWechat}
                >
                  {copied ? '已复制' : '复制微信'}
                </Button>
              </div>
              <p className="text-center text-xs text-[var(--c-muted-fg)]">
                24h 自动发货 · 纯 PDF 电子版 · 客服 10:00–15:00
              </p>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(zoomImg)}
        onCancel={() => setZoomImg(null)}
        footer={null}
        width={960}
        centered
        destroyOnHidden
        title={zoomImg?.alt ?? '高清原图预览'}
      >
        {zoomImg && (
          <div className="mt-2 overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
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
  return (
    <button
      type="button"
      onClick={() => openPromoModal(defaultTab)}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1 py-0.5 font-mono font-medium leading-normal text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]',
        className,
      )}
    >
      {showIcon && <MessageCircle size={14} strokeWidth={1.85} className="shrink-0" aria-hidden />}
      <span>微信：{AUTHOR_WECHAT}</span>
    </button>
  );
}
