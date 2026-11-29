'use client';

import Link from 'next/link';
import { Progress } from 'antd';
import { buildGuidanceMetrics } from '@/lib/zsb/metrics';
import { useI18n } from '@/lib/i18n';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeSchoolBoard, type HomeSchoolItem } from '@/components/home/home-school-board';
import { HomeTrends, type HomeTrendPoint } from '@/components/home/home-trends';
import { ActionLink } from '@/components/ui/action-link';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { PageShell } from '@/components/ui/page-shell';
import { SponsorTrigger } from '@/components/sponsor-modal';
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
}: HomeContentProps) {
  const { t, fmt, locale, trMajor, trJuniorMajor, trTimelineNode, trGuidanceItem } = useI18n();
  const guidanceMetrics = buildGuidanceMetrics(latest, locale);

  return (
    <div>
      {/* 素净编辑式工具首屏：去渐变/点阵/柔光与装饰校徽墙，让检索入口与招考实录直达视口核心 */}
      <section className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
        <div className="w-wide px-4 py-6 sm:px-6 sm:py-9">
          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="soft-reveal space-y-4 lg:col-span-7">
              <Countdown />

              <div className="space-y-1.5">
                <h1 className="text-balance text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-3xl">
                  {t('2027 湖北专升本院校与专业查询', '2027 Hubei Transfer Exam Hub')}
                </h1>
                <p className="tnum text-xs leading-5 text-[var(--c-fg-sub)] sm:text-sm">
                  {t(
                    `收录 ${activeSchoolsCount} 所在招高校（公办 ${latest?.publicSchools ?? '—'} · 民办 ${latest?.privateSchools ?? '—'}）、${majorsCount} 个本科专业及 ${firstYear}—${latestYear} 招录与分数实录`,
                    `${activeSchoolsCount} active universities (${latest?.publicSchools ?? '—'} public · ${latest?.privateSchools ?? '—'} private), ${majorsCount} bachelor majors & ${firstYear}–${latestYear} admissions records`,
                  )}
                </p>
              </div>

              <HomeSearch />
            </div>

            {/* 右侧招考实录核心指标矩阵：直接承载权威数据，取代纯装饰校徽墙 */}
            <div className="lg:col-span-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--c-fg-sub)]">
                  {t(`${latestYear} 湖北招考实录`, `${latestYear} Hubei Admissions Snapshot`)}
                </span>
                <ActionLink href="/trends">{t(`${annualCount} 年总表`, `${annualCount}-Yr Table`)}</ActionLink>
              </div>
              <div className="tnum grid grid-cols-2 divide-x divide-y divide-[var(--c-border)] overflow-hidden rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]">
                <Link href="/schools" className="p-3.5 transition-colors hover:bg-[var(--c-card)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('在招院校', 'Active Schools')}</p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--c-fg)]">
                    {activeSchoolsCount}{' '}
                    <span className="text-xs font-normal text-[var(--c-muted-fg)]">{t('所', '')}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                    {t(
                      `公办 ${latest?.publicSchools ?? '—'} · 民办 ${latest?.privateSchools ?? '—'}`,
                      `Public ${latest?.publicSchools ?? '—'} · Private ${latest?.privateSchools ?? '—'}`,
                    )}
                  </p>
                </Link>
                <Link href="/eligible" className="p-3.5 transition-colors hover:bg-[var(--c-card)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('招生总计划', 'Total Quota')}</p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--c-fg)]">{fmt(latest?.planTotal)}</p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                    {t(`网报 ${fmt(latest?.applicantsTotal)} 人`, `${fmt(latest?.applicantsTotal)} applicants`)}
                  </p>
                </Link>
                <Link href="/analysis" className="p-3.5 transition-colors hover:bg-[var(--c-card)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('公办 / 民办率', 'Public / Private Rate')}</p>
                  <p className="mt-1 font-mono text-md font-bold leading-snug">
                    <span className="text-[var(--c-emerald)]">{latest?.admitRatePublic != null ? `${latest.admitRatePublic.toFixed(1)}%` : '—'}</span>
                    <span className="mx-1 text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                    <span className="text-[var(--c-fg)]">{latest?.admitRatePrivate != null ? `${latest.admitRatePrivate.toFixed(1)}%` : '—'}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                    {t(`公办普通占 ${latest?.publicSharePct ?? '—'}%`, `Public share ${latest?.publicSharePct ?? '—'}%`)}
                  </p>
                </Link>
                <Link href="/trends/?tab=scores2026" className="p-3.5 transition-colors hover:bg-[var(--c-card)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">{t('分数线与单科控线', 'Cutoffs & Floor')}</p>
                  <p className="mt-1 font-mono text-md font-bold leading-snug text-[var(--c-fg)]">
                    {t('双科 ≥ 30%', 'Dual ≥ 30%')}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                    {t(`${lineSchoolsCount} 校控线 + 湖师大录取线`, `${lineSchoolsCount} school floors + HBNU cutoffs`)}
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PageShell width="wide" className="py-6 sm:py-10">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* 左侧主区（8 栏）：数据面板与编辑式分区交替，打破同构卡片堆叠 */}
          <div className="min-w-0 space-y-8 lg:col-span-8">
            <HomeSchoolBoard schools={slimSchools} totalSchools={totalSchoolsCount} />

            <HomeTrends rows={slimAnnual} />

            {/* 编辑式 2027 备考日程：顶部细标尺 + 编号序列，不再套 Card 套小卡 */}
            <section aria-labelledby="home-timeline-title" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="home-timeline-title" className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                  {t('2027 备考日程节点', '2027 Exam Schedule Milestones')}
                </h2>
                <ActionLink href="/trends">{t('完整政策细则', 'Full Policy Guide')}</ActionLink>
              </div>

              <ol className="grid gap-x-5 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
                {timeline2027.map((node) => {
                  const localized = trTimelineNode(node);
                  return (
                    <li
                      key={node.step}
                      className="border-t-2 border-[var(--c-border-strong)] pt-3"
                    >
                      <div className="tnum flex items-baseline justify-between gap-2 font-mono text-xs">
                        <span className="font-semibold text-[var(--c-accent)]">{localized.window}</span>
                        <span className="text-[var(--c-muted-fg)]">0{Number(node.step)}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug text-[var(--c-fg)]">{localized.title}</p>
                      <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">{localized.detail}</p>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* 右侧侧边栏（4 栏）：冷静排版、无多色排名块、无多余卡片外壳 */}
          <aside className="min-w-0 space-y-8 lg:col-span-4">
            <section aria-labelledby="home-top-majors-title" className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="home-top-majors-title" className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                  {t(`${latestYear} 热门本科专业`, `${latestYear} Top Bachelor Majors`)}
                </h2>
                <ActionLink href="/majors">{t(`全部 ${majorsCount} 个`, `All ${majorsCount}`)}</ActionLink>
              </div>

              <ul className="divide-y divide-[var(--c-border)] overflow-hidden rounded-lg border border-[var(--c-border)] bg-[var(--c-card)]">
                {topMajors2026.slice(0, 8).map((m, i) => {
                  const total = Math.max(1, m.publicPlan + m.privatePlan);
                  const pubPct = Math.round((m.publicPlan / total) * 100);
                  const numStr = String(i + 1).padStart(2, '0');
                  return (
                    <li key={m.id}>
                      <Link
                        href={`/majors/${m.id}`}
                        className="group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--c-bg)]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className={cn(
                              'tnum w-5 shrink-0 font-mono text-xs',
                              i < 3 ? 'font-bold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]',
                            )}
                          >
                            {numStr}
                          </span>
                          <MajorCategoryBadge name={m.name} category={m.majorCategory} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                              {trMajor(m.name)}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <Progress
                                percent={pubPct}
                                showInfo={false}
                                size={[48, 3]}
                                strokeColor="var(--c-accent)"
                                railColor="var(--c-border-strong)"
                                className="!m-0 !w-12 shrink-0 !leading-none"
                              />
                              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                                {t(`公${m.publicSchools} · 民${m.privateSchools}校`, `${m.publicSchools} Pub · ${m.privateSchools} Pri`)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="tnum shrink-0 font-mono text-sm font-semibold text-[var(--c-fg)]">
                          {fmt(m.planRegular)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 无外框编辑式关键判断列表 */}
            <section aria-labelledby="home-guidance-title" className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="home-guidance-title" className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                  {t('2027 备考关键判断', 'Key 2027 Insights')}
                </h2>
                <ActionLink href="/trends">{t('详版解读', 'Read More')}</ActionLink>
              </div>

              <ul className="divide-y divide-[var(--c-border)] border-y border-[var(--c-border)]">
                {guidance2027.map((g) => {
                  const localized = trGuidanceItem(g);
                  return (
                    <li key={g.title} className="py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-sm font-semibold leading-snug text-[var(--c-fg)]">{localized.title}</h3>
                        <span className="tnum shrink-0 font-mono text-xs font-semibold text-[var(--c-accent)]">
                          {guidanceMetrics[g.tag]?.compact ?? g.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">{localized.body}</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 轻量高频专科直达与开源维护说明 */}
            <section aria-labelledby="home-quick-title" className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="home-quick-title" className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                  {t('高频专科直达', 'Popular Associate Majors')}
                </h2>
                <ActionLink href="/eligible">{t(`${vocCount} 个目录`, `${vocCount} Catalog`)}</ActionLink>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_JUNIORS.map((name) => (
                  <Link
                    key={name}
                    href={`/eligible/?major=${encodeURIComponent(name)}`}
                    className="rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)] px-2.5 py-1 text-xs text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                  >
                    {trJuniorMajor(name)}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-3 text-xs">
                <ActionLink href="/analysis">
                  {t('进入「择校分析」诊断同考科目', 'Open Strategy Analysis')}
                </ActionLink>
                <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
              </div>
            </section>
          </aside>
        </div>
      </PageShell>
    </div>
  );
}
