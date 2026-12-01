'use client';

import Link from 'next/link';
import { Progress } from '@douyinfe/semi-ui';
import { buildGuidanceMetrics } from '@/lib/zsb/metrics';
import { useI18n } from '@/lib/i18n';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeSchoolBoard, type HomeSchoolItem } from '@/components/home/home-school-board';
import { HomeTrends, type HomeTrendPoint } from '@/components/home/home-trends';
import { HubeiSchoolMap } from '@/components/home/hubei-school-map';
import { ActionLink } from '@/components/ui/action-link';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { PageShell } from '@/components/ui/page-shell';
import { PromoEditorialCard } from '@/components/promo-modal';
import { SponsorTrigger } from '@/components/sponsor-modal';
import { EditorialFaq } from '@/components/seo/editorial-faq';
import type { FaqEntry } from '@/lib/seo';
import { cn } from '@/components/ui/cn';

const QUICK_JUNIORS = [
  '护理',
  '计算机应用技术',
  '学前教育',
  '大数据与会计',
  '电子商务',
  '机电一体化技术',
  '信息安全技术应用',
  '工程造价',
];

export type HomeContentProps = {
  latestYear: number;
  firstYear: number;
  annualCount: number;
  majorsCount: number;
  vocCount: number;
  activeSchoolsCount: number;
  totalSchoolsCount: number;
  lineSchoolsCount: number;
  latest: {
    year: number;
    publicSchools?: number | null;
    privateSchools?: number | null;
    planTotal?: number | null;
    applicantsTotal?: number | null;
    admitRatePublic?: number | null;
    admitRatePrivate?: number | null;
    publicSharePct?: number | null;
    suppPlan?: number | null;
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
  latest,
  slimSchools,
  slimAnnual,
  timeline2027,
  topMajors2026,
  guidance2027,
  faqs,
}: HomeContentProps) {
  const { t, fmt, locale, trMajor, trJuniorMajor, trTimelineNode, trGuidanceItem } = useI18n();
  const guidanceMetrics = buildGuidanceMetrics(latest, locale);

  return (
    <div>
      {/* Semi 现代清爽首屏：左聚合检索与大标题，右湖北省 17 地市高校分布，下接 4 张独立圆角 KPI 轻卡片 */}
      <section className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
        <div className="w-wide px-4 pt-5 pb-6 sm:px-6 sm:pt-9 sm:pb-8">
          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-9">
            <div className="soft-reveal min-w-0 space-y-4 sm:space-y-5 lg:col-span-6">
              <Countdown />

              <div className="space-y-2">
                <h1 className="text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-3xl">
                  {t('2027 湖北专升本招考实录', '2027 Hubei Transfer Exam Hub')}
                </h1>
                <p className="tnum max-w-[54ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">
                  {t(
                    `收录 ${activeSchoolsCount} 所在招高校（公办 ${latest?.publicSchools ?? '—'} 所、民办 ${latest?.privateSchools ?? '—'} 所）、${majorsCount} 个本科专业，以及 ${firstYear}—${latestYear} 年历年招录与分数实录。`,
                    `${activeSchoolsCount} active universities (${latest?.publicSchools ?? '—'} public, ${latest?.privateSchools ?? '—'} private), ${majorsCount} bachelor majors & ${firstYear}–${latestYear} admissions records.`,
                  )}
                </p>
              </div>

              <HomeSearch />
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]/60 p-2 sm:p-3">
                <HubeiSchoolMap schools={slimSchools} />
              </div>
            </div>
          </div>

          {/* 4 张独立圆角核心 KPI 轻卡片 */}
          <div className="mt-6 sm:mt-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t(`${latestYear} 湖北招考实录概览`, `${latestYear} Hubei Admissions Snapshot`)}
              </span>
              <ActionLink href="/trends">{t(`${annualCount} 年总表`, `${annualCount}-Yr Table`)}</ActionLink>
            </div>
            <div className="tnum grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <Link
                href="/schools"
                className="group min-w-0 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]/70 p-3.5 transition-all hover:border-[var(--c-border-strong)] hover:bg-[var(--c-card)] hover:shadow-[var(--shadow-card)] sm:p-4"
              >
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('在招本科高校', 'Active Schools')}</p>
                <p className="mt-1.5 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {activeSchoolsCount}
                  <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)] sm:text-sm">{t('所', '')}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--c-fg-sub)]">
                  {t(
                    `公办 ${latest?.publicSchools ?? '—'} 所 / 民办 ${latest?.privateSchools ?? '—'} 所`,
                    `Public ${latest?.publicSchools ?? '—'} / Private ${latest?.privateSchools ?? '—'}`,
                  )}
                </p>
              </Link>

              <Link
                href="/eligible"
                className="group min-w-0 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]/70 p-3.5 transition-all hover:border-[var(--c-border-strong)] hover:bg-[var(--c-card)] hover:shadow-[var(--shadow-card)] sm:p-4"
              >
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('年度招生总计划', 'Total Quota')}</p>
                <p className="mt-1.5 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {fmt(latest?.planTotal)}
                </p>
                <p className="mt-1 text-xs text-[var(--c-fg-sub)]">
                  {t(`网报总人数 ${fmt(latest?.applicantsTotal)}`, `${fmt(latest?.applicantsTotal)} applicants`)}
                </p>
              </Link>

              <Link
                href="/analysis"
                className="group min-w-0 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]/70 p-3.5 transition-all hover:border-[var(--c-border-strong)] hover:bg-[var(--c-card)] hover:shadow-[var(--shadow-card)] sm:p-4"
              >
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('公办 / 民办参考率', 'Public / Private Rate')}</p>
                <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1 text-lg font-bold leading-tight sm:text-xl">
                  <span className="text-[var(--c-emerald)]">
                    {latest?.admitRatePublic != null ? `${latest.admitRatePublic.toFixed(1)}%` : '—'}
                  </span>
                  <span className="text-xs font-normal text-[var(--c-muted-fg)] sm:text-sm">/</span>
                  <span className="text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                    {latest?.admitRatePrivate != null ? `${latest.admitRatePrivate.toFixed(1)}%` : '—'}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--c-fg-sub)]">
                  {t(`公办普通占比 ${latest?.publicSharePct ?? '—'}%`, `Public share ${latest?.publicSharePct ?? '—'}%`)}
                </p>
              </Link>

              <Link
                href="/trends/?tab=scores2026"
                className="group min-w-0 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]/70 p-3.5 transition-all hover:border-[var(--c-border-strong)] hover:bg-[var(--c-card)] hover:shadow-[var(--shadow-card)] sm:p-4"
              >
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('分数线与单科控线', 'Cutoffs & Floor')}</p>
                <p className="mt-1.5 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {t('双科 ≥ 30%', 'Dual ≥ 30%')}
                </p>
                <p className="mt-1 text-xs text-[var(--c-fg-sub)]">
                  {t(`${lineSchoolsCount} 校控线与湖师大录取线`, `${lineSchoolsCount} floors & HBNU cutoffs`)}
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PageShell width="wide" className="py-6 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* 左侧主区（8 栏） */}
          <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-8">
            <HomeSchoolBoard schools={slimSchools} totalSchools={totalSchoolsCount} />

            {/* 移动端与平板端穿插一次自编资料推荐卡 */}
            <PromoEditorialCard className="lg:hidden" />

            <HomeTrends rows={slimAnnual} />

            {/* 卡片化 2027 备考日程节点 */}
            <section aria-labelledby="home-timeline-title" className="semi-card space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-3">
                <h2 id="home-timeline-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('2027 备考日程节点', '2027 Exam Schedule Milestones')}
                </h2>
                <ActionLink href="/trends">{t('完整政策细则', 'Full Policy Guide')}</ActionLink>
              </div>

              <ol className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3">
                {timeline2027.map((node) => {
                  const localized = trTimelineNode(node);
                  return (
                    <li
                      key={node.step}
                      className="rounded-md bg-[var(--c-surface)]/70 p-3.5 transition-colors hover:bg-[var(--c-surface)]"
                    >
                      <div className="tnum flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 font-semibold text-[var(--c-accent)]">
                          {localized.window}
                        </span>
                        <span className="font-medium text-[var(--c-muted-fg)]">0{Number(node.step)}</span>
                      </div>
                      <h3 className="mt-2.5 text-base font-semibold leading-snug text-[var(--c-fg)]">{localized.title}</h3>
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">{localized.detail}</p>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* 右侧侧边栏（4 栏）：统一圆角模块化卡片 */}
          <aside className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-4">
            <PromoEditorialCard className="hidden lg:block" />

            <section aria-labelledby="home-top-majors-title" className="semi-card space-y-3 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-3">
                <h2 id="home-top-majors-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t(`${latestYear} 热门本科专业`, `${latestYear} Top Bachelor Majors`)}
                </h2>
                <ActionLink href="/majors">{t(`全部 ${majorsCount} 个`, `All ${majorsCount}`)}</ActionLink>
              </div>

              <ul className="divide-y divide-[var(--c-border)]">
                {topMajors2026.slice(0, 8).map((m, i) => {
                  const total = Math.max(1, m.publicPlan + m.privatePlan);
                  const pubPct = Math.round((m.publicPlan / total) * 100);
                  const numStr = String(i + 1).padStart(2, '0');
                  return (
                    <li key={m.id}>
                      <Link
                        href={`/majors/${m.id}`}
                        className="group -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-[var(--c-surface)]/80"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className={cn(
                              'tnum inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                              i < 3
                                ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                                : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]',
                            )}
                          >
                            {numStr}
                          </span>
                          <MajorCategoryBadge name={m.name} category={m.majorCategory} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                              {trMajor(m.name)}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="w-12 shrink-0">
                                <Progress
                                  percent={pubPct}
                                  showInfo={false}
                                  stroke="var(--c-accent)"
                                  orbitStroke="var(--c-surface)"
                                  style={{ height: 4 }}
                                  aria-label={t('公办计划占比', 'Public quota share')}
                                />
                              </div>
                              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                                {t(`公办 ${m.publicSchools} 校 / 民办 ${m.privateSchools} 校`, `${m.publicSchools} Pub / ${m.privateSchools} Pri`)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="tnum shrink-0 text-sm font-semibold text-[var(--c-fg)]">
                          {fmt(m.planRegular)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 备考关键判断卡 */}
            <section aria-labelledby="home-guidance-title" className="semi-card space-y-3 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-3">
                <h2 id="home-guidance-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('2027 备考关键判断', 'Key 2027 Insights')}
                </h2>
                <ActionLink href="/trends">{t('详版解读', 'Read More')}</ActionLink>
              </div>

              <ul className="divide-y divide-[var(--c-border)]">
                {guidance2027.map((g) => {
                  const localized = trGuidanceItem(g);
                  return (
                    <li key={g.title} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-base font-semibold leading-snug text-[var(--c-fg)]">{localized.title}</h3>
                        <span className="tnum shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-accent)]">
                          {guidanceMetrics[g.tag]?.compact ?? g.tag}
                        </span>
                      </div>
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">{localized.body}</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 高频专科直达 */}
            <section aria-labelledby="home-quick-title" className="semi-card space-y-3 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-3">
                <h2 id="home-quick-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('高频专科直达', 'Popular Associate Majors')}
                </h2>
                <ActionLink href="/eligible">{t(`${vocCount} 个目录`, `${vocCount} Catalog`)}</ActionLink>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_JUNIORS.map((name) => (
                  <Link
                    key={name}
                    href={`/eligible/?major=${encodeURIComponent(name)}`}
                    className="inline-flex min-h-[38px] items-center rounded-full bg-[var(--c-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)] sm:min-h-[34px]"
                  >
                    {trJuniorMajor(name)}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-3.5">
                <ActionLink href="/analysis">
                  {t('进入「择校分析」诊断同考科目', 'Open Strategy Analysis')}
                </ActionLink>
                <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
              </div>
            </section>
          </aside>
        </div>

        {/* 可见常见问题区块 */}
        <div className="mt-8 border-t border-[var(--c-border)] pt-8 sm:mt-10 sm:pt-10">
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
      </PageShell>
    </div>
  );
}
