'use client';

// 27 专升本《C 语言讲义 + 285 题精解》全站原生推广投放套件：
// 包含首页出版物级专刊卡、考 C 场景精准匹配推荐条、顶栏/抽屉/页脚轻入口，以及桌面双栏/移动紧凑零截断的高清试读弹窗。

import { useCallback, useEffect, useState } from 'react';
import { Button, Image as SemiImage, Modal } from '@douyinfe/semi-ui';
import { BookOpen, Check, ChevronRight, Copy, Eye, MessageCircle, ShoppingBag, Sparkles, X } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';

export const AUTHOR_WECHAT = 'ouoinaa';
export const SHOP_URL = 'https://wzyp.cn/shop/all';

export type PromoTab = 'preview' | 'cover' | 'wechat';

const CONTEXT_DISMISSED_KEY = 'zsb_c_promo_ctx_dismissed_v2';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_EVENT = 'zsb:open-promo-modal';
const DISMISS_EVENT = 'zsb:dismiss-promo-context';

/** 精准识别考试科目是否涉及 C 语言（用于查可报/择校/院校/专业详情页的高意向场景投放） */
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

function shouldShowContextBanner(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.localStorage.getItem(CONTEXT_DISMISSED_KEY) || '0');
    return !last || Date.now() - last > COOLDOWN_MS;
  } catch {
    return true;
  }
}

function dismissContextBanner() {
  try {
    window.localStorage.setItem(CONTEXT_DISMISSED_KEY, String(Date.now()));
  } catch {
    // 忽略存储异常
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(DISMISS_EVENT));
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

/** 桌面端顶栏右侧克制入口：与赞赏按钮严格同高（32px） */
export function PromoHeaderTrigger() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => openPromoModal('preview')}
      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--c-accent)]/45 bg-[var(--c-accent-soft)] px-2.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:border-[var(--c-accent)] hover:bg-[var(--c-card)]"
    >
      <BookOpen size={13} strokeWidth={1.9} className="shrink-0" aria-hidden />
      <span>{t('C语言资料', 'C Notes PDF')}</span>
    </button>
  );
}

/** 移动端汉堡抽屉内的紧凑资料入口卡 */
export function PromoDrawerCard({ onOpen }: { onOpen?: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openPromoModal('preview');
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-bg)] p-2.5 text-left transition-colors hover:border-[var(--c-accent)]"
    >
      <PromoCoverThumb
        className="h-14 w-14"
        alt={t('C语言讲义与285题精解封面', 'C Programming Notes Cover')}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--c-accent)]" aria-hidden />
          <span className="text-xs font-semibold text-[var(--c-accent)]">
            {t('27 自编资料 · PDF', '2027 Curated PDF')}
          </span>
        </div>
        <p className="truncate text-sm font-semibold text-[var(--c-fg)]">
          {t('C 语言讲义与 285 题', 'C Notes & 285 Solutions')}
        </p>
        <p className="tnum truncate text-xs text-[var(--c-muted-fg)]">
          {t('231 页 · 6 套无选择卷', '231p · 6 No-MCQ Mocks')}
        </p>
      </div>
      <ChevronRight size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
    </button>
  );
}

/** 首页出版物级编辑推荐卡：现代数据编辑 2px 顶部标尺 + 真实封面 + 3 联参数 + 双转化 CTA */
export function PromoEditorialCard({ className }: { className?: string }) {
  const { t } = useI18n();

  const specs = [
    { val: t('231 页', '231p'), sub: t('95讲义+136题', '95 notes + 136 sol.') },
    { val: t('285 题', '285 Qs'), sub: t('35图解 · 6套卷', '35 figs · 6 mocks') },
    { val: t('43 份', '43 PDFs'), sub: t('整册+40分章', 'Full + chapters') },
  ];

  return (
    <section
      aria-labelledby="promo-editorial-title"
      className={cn(
        'semi-card overflow-hidden',
        className,
      )}
    >
      {/* 顶眉栏 */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--c-border)] bg-[var(--c-surface)]/70 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--c-fg)]">
          <BookOpen size={13} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
          <span>{t('站长自编 · 27 专升本资料', 'Curated 2027 Study Pack')}</span>
        </span>
        <span className="rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-4 text-[var(--c-accent)]">
          {t('16 开纯黑白 PDF', 'Monochrome PDF')}
        </span>
      </div>

      <div className="space-y-4 p-4">
        {/* 封面图 + 标题卖点 */}
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() => openPromoModal('preview')}
            aria-label={t('点击试读 C 语言讲义 4 页高清内页', 'Preview 4 interior pages')}
            className="group relative shrink-0 cursor-pointer text-left"
          >
            <PromoCoverThumb
              className="h-[88px] w-[88px] transition-colors group-hover:border-[var(--c-accent)]"
              alt={t('27 专升本 C 语言讲义与题解 PDF 版封面', '2027 C Programming Notes & Solutions Cover')}
            />
            <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded-sm bg-[var(--c-fg)]/85 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-card)]">
              <Eye size={11} strokeWidth={2} aria-hidden />
              {t('试读', 'Look')}
            </span>
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            <h2
              id="promo-editorial-title"
              className="text-base font-semibold leading-snug text-[var(--c-fg)]"
            >
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="cursor-pointer text-left transition-colors hover:text-[var(--c-accent)]"
              >
                {t('《C 语言讲义 + 285 题精解》', 'C Notes & 285 Solutions')}
              </button>
            </h2>
            <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '谭浩强第五版主线自排，35 幅指针/链表手绘内存图 + 6 套无选择题 150 分实战卷。',
                'Tan Haoqiang 5th ed. line with 35 hand-drawn memory diagrams & 6 no-MCQ 150-pt mock exams.',
              )}
            </p>
            <p className="text-xs font-medium text-[var(--c-emerald)]">
              {t('一单一户进售后群 · 3 月免费领各大机构押题卷', 'Includes after-sales group & March mock packs')}
            </p>
          </div>
        </div>

        {/* 3 联核心数据条 */}
        <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-surface)]/75 py-2 text-center">
          {specs.map((item) => (
            <div key={item.val} className="min-w-0 px-1.5">
              <p className="text-sm font-semibold text-[var(--c-fg)]">{item.val}</p>
              <p className="truncate text-xs text-[var(--c-muted-fg)]">{item.sub}</p>
            </div>
          ))}
        </div>

        {/* 双转化按钮：等高齐平不折行 */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            theme="solid"
            type="primary"
            onClick={() => openPromoModal('preview')}
            icon={<Eye size={14} strokeWidth={1.9} aria-hidden />}
            className="inline-flex min-h-[40px] w-full items-center justify-center font-medium"
          >
            {t('4 页高清试读', '4-Page Preview')}
          </Button>
          <a href={SHOP_URL} target="_blank" rel="noopener noreferrer" className="block w-full">
            <Button
              theme="light"
              type="tertiary"
              icon={<ShoppingBag size={14} strokeWidth={1.9} aria-hidden />}
              className="inline-flex min-h-[40px] w-full items-center justify-center font-medium"
            >
              {t('24h 自动小铺', '24h Auto Shop')}
            </Button>
          </a>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
          <span>{t('纯 PDF 电子版 · 激光省墨排版', 'PDF-only · Print-ready monochrome')}</span>
          <button
            type="button"
            onClick={() => openPromoModal('wechat')}
            className="shrink-0 cursor-pointer font-medium text-[var(--c-fg-sub)] underline decoration-[var(--c-border-strong)] underline-offset-4 transition-colors hover:text-[var(--c-accent)]"
          >
            {t(`微信 ${AUTHOR_WECHAT}`, `WeChat ${AUTHOR_WECHAT}`)}
          </button>
        </div>
      </div>
    </section>
  );
}

/** 高相关性场景精准投放条：仅在查可报/择校/院校/专业详情页检测到考 C 语言科目时出现，可随时 7 天关闭 */
export function PromoContextBanner({
  matchHint,
  className,
}: {
  matchHint: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (shouldShowContextBanner()) {
      setVisible(true);
    }
    const onDismiss = () => setVisible(false);
    window.addEventListener(DISMISS_EVENT, onDismiss);
    return () => window.removeEventListener(DISMISS_EVENT, onDismiss);
  }, []);

  if (!visible) return null;

  return (
    <aside
      aria-label={t('C 语言备考资料推荐', 'C language study pack recommendation')}
      className={cn(
        'relative border border-[var(--c-border-strong)] border-l-2 border-l-[var(--c-accent)] bg-[var(--c-card)] p-3.5 sm:px-4 sm:py-3.5',
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3 pr-7 sm:pr-0">
          <button
            type="button"
            onClick={() => openPromoModal('preview')}
            aria-label={t('试读 C 语言讲义内页', 'Preview C Programming Notes')}
            className="shrink-0 cursor-pointer"
          >
            <PromoCoverThumb
              className="h-14 w-14 sm:h-16 sm:w-16"
              alt={t('C 语言讲义与 285 题精解封面', 'C Programming Notes Cover')}
            />
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-sm border border-[var(--c-accent)]/45 bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-xs font-semibold leading-4 text-[var(--c-accent)]">
                <Sparkles size={11} strokeWidth={2} aria-hidden />
                {matchHint}
              </span>
              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                {t('231 页 · 285 题 · 43 份 PDF', '231p · 285 Qs · 43 PDFs')}
              </span>
            </div>

            <p className="text-sm font-semibold leading-snug text-[var(--c-fg)]">
              <button
                type="button"
                onClick={() => openPromoModal('preview')}
                className="cursor-pointer text-left transition-colors hover:text-[var(--c-accent)]"
              >
                {t('27 专升本《C 语言讲义 + 285 题精解》16 开纯黑白高清版', '2027 C Programming Notes & 285 Solutions (Monochrome PDF)')}
              </button>
            </p>

            <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '含 35 幅指针/链表自绘内存图、6 套无选择题 150 分实战卷（编程 90 分），购后进群免费领 3 月押题卷。',
                'Includes 35 memory/pointer diagrams, 6 no-MCQ 150-pt mock exams, and after-sales study group.',
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            theme="solid"
            type="primary"
            onClick={() => openPromoModal('preview')}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center px-3.5 sm:flex-none"
          >
            {t('试读 4 页', 'Preview')}
          </Button>
          <a href={SHOP_URL} target="_blank" rel="noopener noreferrer" className="flex flex-1 sm:flex-none">
            <Button
              theme="light"
              type="tertiary"
              className="inline-flex min-h-[38px] w-full items-center justify-center px-3.5"
            >
              {t('去自动小铺', 'Auto Shop')}
            </Button>
          </a>
          <button
            type="button"
            onClick={dismissContextBanner}
            aria-label={t('7 天内不再提示', 'Dismiss for 7 days')}
            title={t('7 天内不再提示', 'Dismiss for 7 days')}
            className="absolute top-2 right-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)] sm:static sm:h-9 sm:w-9"
          >
            <X size={15} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  );
}

/** 页脚专属紧凑资源横条：全站兜底入口，不占首屏 */
export function PromoFooterStrip() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => openPromoModal('preview')}
          aria-label={t('预览 C 语言备考资料', 'Preview C language study pack')}
          className="shrink-0 cursor-pointer"
        >
          <PromoCoverThumb
            className="h-12 w-12"
            alt={t('C 语言讲义与 285 题精解封面', 'C Notes Cover')}
          />
        </button>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPromoModal('preview')}
              className="cursor-pointer text-left text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
            >
              {t('27 专升本《C 语言讲义 + 285 题精解》', '2027 C Programming Notes & 285 Solutions')}
            </button>
            <span className="tnum hidden rounded-sm border border-[var(--c-border-strong)] px-1.5 py-0.5 text-xs text-[var(--c-fg-sub)] sm:inline-flex">
              {t('231 页 · 6 套无选择实战卷', '231p · 6 No-MCQ Mocks')}
            </span>
          </div>
          <p className="tnum text-xs text-[var(--c-muted-fg)]">
            {t(
              '谭浩强第五版主线 · 35 幅内存图解 · 整册 + 40 份分章 PDF · 24h 自动发货',
              'Tan Haoqiang 5th ed. · 35 memory diagrams · Full + 40 chapter PDFs · 24h auto delivery',
            )}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          theme="solid"
          type="primary"
          size="small"
          onClick={() => openPromoModal('preview')}
          className="inline-flex min-h-[36px] flex-1 items-center justify-center px-3 sm:flex-none"
        >
          {t('查看 4 页试读', 'Preview')}
        </Button>
        <a href={SHOP_URL} target="_blank" rel="noopener noreferrer" className="flex flex-1 sm:flex-none">
          <Button
            theme="light"
            type="tertiary"
            size="small"
            className="inline-flex min-h-[36px] w-full items-center justify-center px-3"
          >
            {t('去小铺下单', 'Shop')}
          </Button>
        </a>
      </div>
    </div>
  );
}

/** 全新重做的出版物级预览与下单弹窗：桌面双栏画廊 / 移动紧凑零截断 */
export function PromoModalHost() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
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
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const handleCloseModal = useCallback(() => {
    setOpen(false);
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
    <Modal
      visible={open}
      onCancel={handleCloseModal}
      footer={null}
      width={780}
      centered
      keepDOM={false}
      bodyStyle={{ paddingTop: 8, paddingBottom: 16 }}
      title={
        <div className="flex items-center gap-2 pr-8">
          <BookOpen size={16} strokeWidth={1.9} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
          <span className="truncate text-base font-semibold text-[var(--c-fg)]">
            {t('《C 语言讲义 + 285 题精解》PDF', 'C Notes & 285 Solutions PDF')}
          </span>
          <span className="hidden shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-4 text-[var(--c-accent)] sm:inline-flex">
            {t('27 专升本 · 谭浩强第五版主线', '2027 · Tan 5th Ed.')}
          </span>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] md:gap-5">
        {/* 左侧（移动端顶部）：零截断 3 档画廊 */}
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
              <div className="overflow-hidden rounded-md border border-[var(--c-border)] bg-white">
                <SemiImage
                  src={withBase('/images/promo-c-preview.webp')}
                  fallback={withBase('/images/promo-c-preview.jpg')}
                  alt={t('C语言讲义与285题精解 4页高清内页试读预览', '4-page interior preview of C Programming Notes & Solutions')}
                  width="100%"
                  imgCls="block h-auto w-full"
                  preview={{
                    src: withBase('/images/promo-c-preview.webp'),
                  }}
                />
              </div>
              <p className="text-center text-xs text-[var(--c-muted-fg)]">
                {t('点击放大查看 300 DPI 代码与内存图', 'Click image to inspect 300 DPI pages')}
              </p>
            </div>
          )}

          {tab === 'cover' && (
            <div className="flex flex-col items-center rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <div className="w-full max-w-[260px] overflow-hidden rounded-md border border-[var(--c-border)] bg-white sm:max-w-[300px]">
                <SemiImage
                  src={withBase('/images/promo-c-cover.webp')}
                  fallback={withBase('/images/promo-c-cover.jpg')}
                  alt={t('C语言讲义与题解 PDF版封面', 'C Programming Notes & Solutions PDF Cover')}
                  width="100%"
                  imgCls="block h-auto w-full"
                  preview={{
                    src: withBase('/images/promo-c-cover.webp'),
                  }}
                />
              </div>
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

        {/* 右侧（移动端下方）：规格参数 + 亮点清单 + 齐平操作栏 */}
        <div className="flex min-w-0 flex-col justify-between gap-3.5">
          <div className="space-y-3">
            {/* 3 格核心规格 */}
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

            {/* 4 条精炼卖点 */}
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

          {/* 底部同排齐平按钮，绝不折行断层 */}
          <div className="space-y-2 border-t border-[var(--c-border)] pt-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <a href={SHOP_URL} target="_blank" rel="noopener noreferrer" className="block w-full">
                <Button
                  theme="solid"
                  type="primary"
                  size="large"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1 px-3 font-semibold"
                >
                  <span className="whitespace-nowrap">{t('去自动小铺下单', 'Order PDF Pack')}</span>
                  <ChevronRight size={15} strokeWidth={2} className="shrink-0" aria-hidden />
                </Button>
              </a>
              <Button
                theme="light"
                type="tertiary"
                size="large"
                icon={copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                onClick={handleCopyWechat}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center px-3"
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
