'use client';

// 首页主视图（现代产品质感 · 深浅交替分段通栏 + 零空洞 Bento 网格）：
// Band 1：深海藏青沉浸首屏 Hero（反白大标题 + 纯白悬浮查可报台 + 磨砂玻璃 4 格基准指标条）
// Band 2：浅纸灰 12 栏 Bento 核心区（左在招高校速览 7 栏 | 右湖北分布图 + 热门前 6 本科专业 5 栏，严丝合缝等高）
// Band 3：纯白通栏趋势与动态区（左十年招生趋势 7 栏 | 右省厅文件与招考动态 5 栏，严格等高）
// Band 4：浅纸灰 2027 备考路线图 Bento 卡片网格 + 底部极简折叠 FAQ

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeSchoolBoard, type HomeSchoolItem } from '@/components/home/home-school-board';
import { HomeTrends, type HomeTrendPoint } from '@/components/home/home-trends';
import { HubeiSchoolMap } from '@/components/home/hubei-school-map';
import { ActionLink } from '@/components/ui/action-link';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EditorialFaq } from '@/components/seo/editorial-faq';
import { cn } from '@/components/ui/cn';
import type { FaqEntry } from '@/lib/seo';

export type HomeContentProps = {
  latestYear: number;
  firstYear: number;
  annualCount: number;
  majorsCount: number;
  vocCount: number;
  activeSchoolsCount: number;
  totalSchoolsCount: number;
  lineSchoolsCount: number;
  publishedMinScoreCount: number;
  latest: {
    year: number;
    publicSchools?: number | null;
    privateSchools?: number | null;
    planTotal?: number | null;
    planRegularPublic?: number | null;
    applicantsTotal?: number | null;
    admitRatePublic?: number | null;
    admitRatePrivate?: number | null;
    publicSharePct?: number | null;
    suppPlan?: number | null;
    docNumber?: string | null;
    docTitle?: string | null;
    docDate?: string | null;
  } | null;
  slimSchools: HomeSchoolItem[];
  slimAnnual: HomeTrendPoint[];
  timeline2027: { step: number | string; window: string; title: string; detail: string }[];
  topMajors2026: {
    id: string;
    name: string;
    majorCategory: string | null;
    publicPlan: number;
    privatePlan: number;
    publicSchools: number;
    privateSchools: number;
    planRegular: number;
  }[];
  guidance2027: { tag: string; title: string; body: string }[];
  faqs: FaqEntry[];
};

export function HomeContent({
  latestYear,
  firstYear,
  annualCount,
  majorsCount,
  vocCount,
  activeSchoolsCount,
  totalSchoolsCount,
  lineSchoolsCount,
  publishedMinScoreCount,
  latest,
  slimSchools,
  slimAnnual,
  timeline2027,
  topMajors2026,
  faqs,
}: HomeContentProps) {
  const { t, fmt, trMajor, trTimelineNode } = useI18n();

  const maxMajorPlan = Math.max(1, ...topMajors2026.slice(0, 6).map((m) => m.planRegular || 0));

  const bulletins = [
    {
      href: '/trends/?tab=policy2026',
      tag: t('政策通知', 'Policy'),
      tagClass: 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]',
      title: latest?.docTitle ?? t(`关于做好 ${latestYear} 年湖北省普通高等学校专升本工作的通知`, `${latestYear} Hubei Transfer Exam Official Policy Notice`),
      meta: latest?.docNumber ?? '鄂教高〔2026〕2号',
      date: latest?.docDate?.slice(0, 7) ?? `${latestYear}-03`,
    },
    {
      href: '/trends/?tab=scores2026',
      tag: t('单科控线', 'Floor'),
      tagClass: 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]',
      title: t(
        `${latestYear} 年全省 ${lineSchoolsCount} 校单科最低控制线汇总（双科 ≥ 30%）`,
        `${latestYear} Single-Subject Minimum Floors Across ${lineSchoolsCount} Schools`,
      ),
      meta: t(`${lineSchoolsCount} 校全覆盖`, `${lineSchoolsCount} Schools`),
      date: `${latestYear}-05`,
    },
    {
      href: '/trends/?tab=scores2026',
      tag: t('实录分数', 'Cutoffs'),
      tagClass: 'bg-[var(--c-gold-soft)] text-[var(--c-gold)]',
      title: t(
        `湖北师范大学 ${latestYear} 年普通专升本分专业总分录取线公告`,
        `Hubei Normal University ${latestYear} Program Total-Score Cutoffs`,
      ),
      meta: t(`${publishedMinScoreCount} 专业实录`, `${publishedMinScoreCount} Majors`),
      date: `${latestYear}-05`,
    },
    {
      href: '/trends/?tab=charts',
      tag: t('统一补录', 'Clearing'),
      tagClass: 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
      title: t(
        `${latestYear} 年首轮未完成计划统一补录（按英语单科排序）`,
        `${latestYear} Clearing Admissions (Ranked by English Score)`,
      ),
      meta: t(`补录 ${fmt(latest?.suppPlan)} 人`, `${fmt(latest?.suppPlan)} Clearing`),
      date: `${latestYear}-06`,
    },
  ];

  return (
    <div>
      {/* Band 1：经典左文右景实景风景图 Hero（左侧收束标题与主查询台，右侧完整透出晨光湖畔红墙校园） */}
      <section aria-labelledby="home-hero-title" className="hero-dark-band">
        <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
          <picture className="block h-full w-full">
            <source srcSet={withBase('/images/hero-hubei-campus.webp')} type="image/webp" />
            <img
              src={withBase('/images/hero-hubei-campus.jpg')}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-[center_42%]"
            />
          </picture>
          <div className="hero-scenic-scrim" />
        </div>

        <div className="w-wide px-page relative z-10 py-7 sm:py-10 lg:py-12">
          <div className="max-w-[660px] space-y-4 sm:space-y-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <Countdown variant="hero" />
                <span className="hidden h-3 w-px bg-white/25 sm:inline-block" aria-hidden />
                <span className="tnum hidden text-xs text-white/65 sm:inline">
                  {t(`${firstYear}–${latestYear} 公开实录`, `${firstYear}–${latestYear} Archive`)}
                </span>
              </div>

              <h1
                id="home-hero-title"
                className="text-balance text-xl font-bold leading-tight tracking-tight text-white sm:text-3xl"
              >
                {t('2027 湖北专升本院校与专业查询', '2027 Hubei Transfer Exam Hub')}
              </h1>

              <p className="tnum text-pretty text-sm leading-relaxed text-white/85">
                {t(
                  `收录 ${activeSchoolsCount} 所在招高校（公办 ${latest?.publicSchools ?? '—'} · 民办 ${latest?.privateSchools ?? '—'}）、${majorsCount} 个本科专业及 ${vocCount} 个高职专科对照目录`,
                  `${activeSchoolsCount} active universities (${latest?.publicSchools ?? '—'} public · ${latest?.privateSchools ?? '—'} private), ${majorsCount} bachelor majors & ${vocCount} vocational entries`,
                )}
              </p>
            </div>

            {/* 靠左收束的高质感查询台，右侧完整留出实景湖畔校园风光 */}
            <div className="[&_>div]:border-white/25 [&_>div]:shadow-[var(--shadow-md)]">
              <HomeSearch vocCount={vocCount} latestYear={latestYear} />
            </div>
          </div>
        </div>
      </section>

      {/* 纯白通栏 4 格全省基准指标带（移出风景图，彻底告别脏灰玻璃压在湖面上） */}
      <section aria-label={t('全省招考基准指标', 'Provincial Benchmark Metrics')} className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
        <div className="w-wide px-page">
          <div className="tnum grid grid-cols-2 divide-x divide-y divide-[var(--c-border)] lg:grid-cols-4 lg:divide-y-0">
            <Link href="/schools" className="group block py-3.5 pr-3 transition-colors hover:bg-[var(--c-surface)]/45 sm:py-4 sm:pr-4 lg:px-5 lg:first:pl-0">
              <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t(`${latestYear} 在招本科高校`, `${latestYear} Active Schools`)}</p>
              <p className="mt-1 text-xl font-bold leading-tight text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)] sm:text-2xl">
                {activeSchoolsCount}
                <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)]">{t('所', '')}</span>
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                {t(
                  `公办 ${latest?.publicSchools ?? '—'} 所 · 民办 ${latest?.privateSchools ?? '—'} 所`,
                  `Pub ${latest?.publicSchools ?? '—'} · Pri ${latest?.privateSchools ?? '—'}`,
                )}
              </p>
            </Link>

            <Link href="/eligible" className="group block py-3.5 pl-3 transition-colors hover:bg-[var(--c-surface)]/45 sm:py-4 sm:pl-4 lg:px-5">
              <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('年度招生总计划', 'Annual Total Quota')}</p>
              <p className="mt-1 text-xl font-bold leading-tight text-[var(--c-accent)] sm:text-2xl">
                {fmt(latest?.planTotal)}
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                {t(`全省网报 ${fmt(latest?.applicantsTotal)} 人`, `${fmt(latest?.applicantsTotal)} applicants`)}
              </p>
            </Link>

            <Link href="/analysis" className="group block py-3.5 pr-3 transition-colors hover:bg-[var(--c-surface)]/45 sm:py-4 sm:pr-4 lg:px-5">
              <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('公办 / 民办参考率', 'Public / Private Rate')}</p>
              <p className="mt-1 flex items-baseline gap-x-1 whitespace-nowrap text-lg font-bold leading-tight sm:text-xl xl:text-2xl">
                <span className="text-[var(--c-emerald)]">
                  {latest?.admitRatePublic != null ? `${latest.admitRatePublic.toFixed(1)}%` : '—'}
                </span>
                <span className="text-sm font-normal text-[var(--c-muted-fg)]">/</span>
                <span className="text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                  {latest?.admitRatePrivate != null ? `${latest.admitRatePrivate.toFixed(1)}%` : '—'}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                {t(`公办普通占比 ${latest?.publicSharePct ?? '—'}%`, `Public share ${latest?.publicSharePct ?? '—'}%`)}
              </p>
            </Link>

            <Link href="/trends/?tab=scores2026" className="group block py-3.5 pl-3 transition-colors hover:bg-[var(--c-surface)]/45 sm:py-4 sm:pl-4 lg:px-5 lg:last:pr-0">
              <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('分数线与单科控线', 'Cutoffs & Floors')}</p>
              <p className="mt-1 whitespace-nowrap text-xl font-bold leading-tight text-[var(--c-gold)] sm:text-2xl">
                {t('双科 ≥ 30%', 'Dual ≥ 30%')}
              </p>
              <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                {t(`${lineSchoolsCount} 校控线 · 湖师大实录线`, `${lineSchoolsCount} floors & HBNU cutoffs`)}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Band 2：浅纸灰 12 栏 Bento 核心区（左在招高校速览 7 栏 | 右湖北分布图 + 热门前 6 本科专业 5 栏，等高配平） */}
      <section className="w-wide px-page py-7 sm:py-9">
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-7">
          <div className="min-w-0 lg:col-span-7">
            <HomeSchoolBoard schools={slimSchools} totalSchools={totalSchoolsCount} />
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-5">
            <HubeiSchoolMap schools={slimSchools} />

            {/* 热门本科专业 Bento 卡（带 16 套双色实面专业 SVG 图标 + 相对规模微进度条） */}
            <div className="space-y-3">
              <div className="section-head">
                <h2 className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
                  {t(`${latestYear} 招生规模前 6 本科专业`, `Top 6 Bachelor Majors (${latestYear})`)}
                </h2>
                <ActionLink href="/majors" className="text-xs sm:text-sm">
                  {t(`全部 ${majorsCount} 个`, `All ${majorsCount}`)}
                </ActionLink>
              </div>

              <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
                {topMajors2026.slice(0, 6).map((m) => {
                  const barPct = Math.max(12, Math.round(((m.planRegular || 0) / maxMajorPlan) * 100));
                  return (
                    <li key={m.id}>
                      <Link
                        href={`/majors/${m.id}`}
                        className="group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--c-surface)]/45"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <MajorCategoryBadge name={m.name} category={m.majorCategory} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                                {trMajor(m.name)}
                              </span>
                              <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">
                                {t(`公 ${m.publicSchools} / 民 ${m.privateSchools}`, `${m.publicSchools}P / ${m.privateSchools}V`)}
                              </span>
                            </div>
                            <div className="mt-1 h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-[var(--c-surface)]">
                              <div
                                className="h-full rounded-full bg-[var(--c-accent)]/75 transition-all"
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <span className="tnum shrink-0 text-sm font-semibold text-[var(--c-fg)]">
                          {fmt(m.planRegular)}
                          <span className="ml-0.5 text-xs font-normal text-[var(--c-muted-fg)]">{t('人', '')}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3：纯白通栏趋势与招考动态区（深浅交替节奏，左右严格等高） */}
      <section className="surface-band-white">
        <div className="w-wide px-page py-7 sm:py-9">
          <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-7">
            <div className="min-w-0 lg:col-span-7">
              <HomeTrends rows={slimAnnual} />
            </div>

            <div className="flex min-w-0 flex-col space-y-3 lg:col-span-5">
              <div className="section-head">
                <h2 className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
                  {t('省厅文件与招考动态', 'Official Notices')}
                </h2>
                <ActionLink href="/trends/?tab=archive" className="text-xs sm:text-sm">
                  {t(`${annualCount} 年档案`, `${annualCount}-Yr Archive`)}
                </ActionLink>
              </div>

              <ul className="civic-card flex flex-1 flex-col divide-y divide-[var(--c-border)] overflow-hidden">
                {bulletins.map((doc) => (
                  <li key={doc.title} className="flex flex-1 items-center">
                    <Link
                      href={doc.href}
                      className="group flex w-full items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--c-surface)]/45 sm:px-5"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className={cn('inline-flex shrink-0 items-center rounded-sm px-1.5 py-0.5 font-medium leading-4', doc.tagClass)}>
                            {doc.tag}
                          </span>
                          <span className="tnum truncate font-mono text-[var(--c-muted-fg)]">{doc.meta}</span>
                          <span className="tnum ml-auto shrink-0 text-[var(--c-muted-fg)]">{doc.date}</span>
                        </div>
                        <p className="text-sm font-medium leading-snug text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                          {doc.title}
                        </p>
                      </div>
                      <ChevronRight
                        size={15}
                        strokeWidth={1.9}
                        aria-hidden
                        className="shrink-0 text-[var(--c-muted-fg)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Band 4：浅纸灰 2027 备考路线图 Bento 卡片 + 底部极简可折叠 FAQ */}
      <div className="w-wide px-page space-y-8 pt-7 pb-4 sm:space-y-10 sm:pt-9">
        <section aria-labelledby="home-timeline-title" className="space-y-4">
          <div className="section-head">
            <h2 id="home-timeline-title" className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
              {t('2027 备考关键节点', '2027 Exam Milestones')}
            </h2>
            <ActionLink href="/trends/?tab=policy2026" className="text-xs sm:text-sm">
              {t('完整政策与研判', 'Full Policy & Insights')}
            </ActionLink>
          </div>

          <ol className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {timeline2027.map((node, idx) => {
              const localized = trTimelineNode(node);
              const isCurrent = idx === 0;
              return (
                <li
                  key={node.step}
                  className={cn(
                    'civic-card p-4 transition-colors',
                    isCurrent && 'border-[var(--c-accent)]/45',
                  )}
                >
                  <div className="tnum flex items-center justify-between gap-2 text-xs">
                    <span
                      className={cn(
                        'inline-flex h-5 items-center rounded-sm px-1.5 font-mono font-semibold',
                        isCurrent
                          ? 'bg-[var(--c-accent)] text-white'
                          : 'bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
                      )}
                    >
                      {String(node.step).padStart(2, '0')}
                    </span>
                    <span className="font-medium text-[var(--c-muted-fg)]">{localized.window}</span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--c-fg)]">{localized.title}</h3>
                  <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">{localized.detail}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <EditorialFaq
          id="home-faq-title"
          title="2027 湖北专升本常见问题"
          titleEn="2027 Hubei Transfer Exam FAQ"
          actionHref="/trends/?tab=policy2026"
          actionLabel="查看官方政策细则"
          actionLabelEn="Official Policy Rules"
          items={faqs}
        />
      </div>
    </div>
  );
}
