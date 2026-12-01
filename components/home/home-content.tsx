'use client';

// 首页主视图（现代湖北教育政务风 × Base UI）：
// 1. 顶部居中政务公报头条卡（2px 深藏青顶边 + 2027 招考核心摘要 + 3 条 2026 核心事实分栏链接）
// 2. 功能双栏（左「按专科查可报」快捷台 + 4 格基准指标；右湖北省 17 地市高校分布地图）
// 3. 主双栏（左高校排序速览表 + 十年走势图 + 2027 备考日程；右省厅文件/热门本科专业/关键研判/高频专科直达）
// 4. 底部常见问题 FAQ

import Link from 'next/link';
import { buildGuidanceMetrics } from '@/lib/zsb/metrics';
import { useI18n } from '@/lib/i18n';
import { HomeSearch } from '@/components/home/home-search';
import { HomeSchoolBoard, type HomeSchoolItem } from '@/components/home/home-school-board';
import { HomeTrends, type HomeTrendPoint } from '@/components/home/home-trends';
import { HubeiSchoolMap } from '@/components/home/hubei-school-map';
import { ActionLink } from '@/components/ui/action-link';
import { cn } from '@/components/ui/cn';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { PageShell } from '@/components/ui/page-shell';
import { SponsorTrigger } from '@/components/sponsor-modal';
import { EditorialFaq } from '@/components/seo/editorial-faq';
import type { FaqEntry } from '@/lib/seo';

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
  guidance2027,
  faqs,
}: HomeContentProps) {
  const { t, fmt, locale, trMajor, trJuniorMajor, trTimelineNode, trGuidanceItem } = useI18n();
  const guidanceMetrics = buildGuidanceMetrics(latest, locale);

  const bulletins = [
    {
      href: '/trends/?tab=policy2026',
      title: latest?.docTitle ?? t(`关于做好 ${latestYear} 年湖北省普通高等学校专升本工作的通知`, `${latestYear} Hubei Transfer Exam Official Policy Notice`),
      tag: latest?.docNumber ?? '鄂教高〔2026〕2号',
      date: latest?.docDate?.slice(0, 7) ?? `${latestYear}-03`,
    },
    {
      href: '/trends/?tab=scores2026',
      title: t(
        `${latestYear} 年全省 ${lineSchoolsCount} 所招生高校单科最低控制线汇总（双科 ≥ 30%）`,
        `${latestYear} Single-Subject Minimum Floors Across All ${lineSchoolsCount} Schools (Dual ≥ 30%)`,
      ),
      tag: t(`${lineSchoolsCount} 校全覆盖`, `${lineSchoolsCount} Schools`),
      date: `${latestYear}-05`,
    },
    {
      href: '/trends/?tab=scores2026',
      title: t(
        `湖北师范大学 ${latestYear} 年普通专升本分专业总分录取分数线公告`,
        `Hubei Normal University ${latestYear} Program Total-Score Cutoffs`,
      ),
      tag: t(`${publishedMinScoreCount} 个专业实录`, `${publishedMinScoreCount} Majors`),
      date: `${latestYear}-05`,
    },
    {
      href: '/trends/?tab=charts',
      title: t(
        `${latestYear} 年普通专升本首轮未完成计划统一补录（按英语单科排序）`,
        `${latestYear} First-Round Clearing Admissions (Ranked by English Score)`,
      ),
      tag: t(`补录 ${fmt(latest?.suppPlan)} 人`, `${fmt(latest?.suppPlan)} Clearing`),
      date: `${latestYear}-06`,
    },
  ];

  return (
    <PageShell width="wide" className="space-y-5 pt-4 pb-8 sm:space-y-6 sm:pt-6 sm:pb-12">
      {/* 1. 顶部居中政务公报头条卡（干净 1px 秩序框 + 2027 实录核心摘要 + 3 条 2026 事实快捷链接） */}
      <section
        aria-labelledby="civic-headline-title"
        className="civic-card px-4 py-4 text-center sm:px-6 sm:py-5"
      >
        <h1
          id="civic-headline-title"
          className="text-lg font-bold leading-snug text-[var(--c-navy-deep)] dark:text-[var(--c-fg)] sm:text-xl"
        >
          <Link href="/trends" className="transition-colors hover:text-[var(--c-accent)]">
            {t(
              `2027 湖北专升本招考实录：${activeSchoolsCount} 所在招高校、${fmt(latest?.planTotal)} 人计划与双单科 30% 控制线基准`,
              `2027 Hubei Transfer Exam Hub: ${activeSchoolsCount} Active Schools, ${fmt(latest?.planTotal)} Seats & Dual 30% Floor`,
            )}
          </Link>
        </h1>

        <div className="tnum mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-[var(--c-fg-sub)] sm:text-sm">
          <Link href="/trends/?tab=charts" className="transition-colors hover:text-[var(--c-accent)] hover:underline">
            {t(
              `${latestYear} 公办普通计划 ${fmt(latest?.planRegularPublic)} 人（占比 ${latest?.publicSharePct ?? '—'}%）`,
              `${latestYear} Public Regular ${fmt(latest?.planRegularPublic)} (${latest?.publicSharePct ?? '—'}% Share)`,
            )}
          </Link>
          <span className="hidden text-[var(--c-border-strong)] sm:inline" aria-hidden>|</span>
          <Link href="/trends/?tab=scores2026" className="transition-colors hover:text-[var(--c-accent)] hover:underline">
            {t(
              `湖北师范大学 ${latestYear} 年 ${publishedMinScoreCount} 个专业总分录取线公布`,
              `Hubei Normal Univ. ${publishedMinScoreCount} Program Cutoffs Published`,
            )}
          </Link>
          <span className="hidden text-[var(--c-border-strong)] sm:inline" aria-hidden>|</span>
          <Link href="/trends/?tab=policy2026" className="transition-colors hover:text-[var(--c-accent)] hover:underline">
            {t(
              `${latestYear} 年首轮补录计划 ${fmt(latest?.suppPlan)} 人（民办占九成）`,
              `${latestYear} Clearing Quota ${fmt(latest?.suppPlan)} (~90% Private)`,
            )}
          </Link>
        </div>
      </section>

      {/* 2. 首屏功能双栏：左「按专科查可报快捷台 + 4 格基准指标」 + 右「湖北省 17 地市高校分布地图」 */}
      <section className="grid items-stretch gap-5 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-6">
          <HomeSearch vocCount={vocCount} latestYear={latestYear} />

          {/* 4 格基准指标（与右侧地市地图齐平对齐） */}
          <div className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <span className="text-sm font-bold text-[var(--c-fg)]">
                {t(`${latestYear} 全省招考核心基准`, `${latestYear} Provincial Benchmarks`)}
              </span>
              <ActionLink href="/trends" className="text-xs">
                {t(`${firstYear}—${latestYear}（${annualCount} 年总表）`, `${annualCount}-Yr Table`)}
              </ActionLink>
            </div>

            <div className="tnum grid grid-cols-2 divide-x divide-y divide-[var(--c-border)]">
              <Link href="/schools" className="group block min-w-0 p-3.5 transition-colors hover:bg-[var(--c-surface)]/45 sm:p-4">
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('在招本科高校', 'Active Schools')}</p>
                <p className="mt-1 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {activeSchoolsCount}
                  <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)]">{t('所', '')}</span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                  {t(
                    `公办 ${latest?.publicSchools ?? '—'} 所 / 民办 ${latest?.privateSchools ?? '—'} 所`,
                    `Pub ${latest?.publicSchools ?? '—'} / Pri ${latest?.privateSchools ?? '—'}`,
                  )}
                </p>
              </Link>

              <Link href="/eligible" className="group block min-w-0 p-3.5 transition-colors hover:bg-[var(--c-surface)]/45 sm:p-4">
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('年度招生总计划', 'Total Quota')}</p>
                <p className="mt-1 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {fmt(latest?.planTotal)}
                </p>
                <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                  {t(`网报总人数 ${fmt(latest?.applicantsTotal)}`, `${fmt(latest?.applicantsTotal)} applicants`)}
                </p>
              </Link>

              <Link href="/analysis" className="group block min-w-0 p-3.5 transition-colors hover:bg-[var(--c-surface)]/45 sm:p-4">
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('公办 / 民办参考率', 'Public / Private Rate')}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-1 text-lg font-bold leading-tight sm:text-xl">
                  <span className="text-[var(--c-emerald)]">
                    {latest?.admitRatePublic != null ? `${latest.admitRatePublic.toFixed(1)}%` : '—'}
                  </span>
                  <span className="text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                  <span className="text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                    {latest?.admitRatePrivate != null ? `${latest.admitRatePrivate.toFixed(1)}%` : '—'}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                  {t(`公办普通占比 ${latest?.publicSharePct ?? '—'}%`, `Public share ${latest?.publicSharePct ?? '—'}%`)}
                </p>
              </Link>

              <Link href="/trends/?tab=scores2026" className="group block min-w-0 p-3.5 transition-colors hover:bg-[var(--c-surface)]/45 sm:p-4">
                <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('分数线与单科控线', 'Cutoffs & Floor')}</p>
                <p className="mt-1 text-lg font-bold leading-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)] sm:text-xl">
                  {t('双科 ≥ 30%', 'Dual ≥ 30%')}
                </p>
                <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">
                  {t(`${lineSchoolsCount} 校控线与湖师大录取线`, `${lineSchoolsCount} floors & HBNU cutoffs`)}
                </p>
              </Link>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <HubeiSchoolMap schools={slimSchools} />
        </div>
      </section>

      {/* 3. 主双栏：左 8 栏数据主舞台 + 右 4 栏政务文件与高频目录 */}
      <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-8">
          <HomeSchoolBoard schools={slimSchools} totalSchools={totalSchoolsCount} />

          <HomeTrends rows={slimAnnual} />

          {/* 2027 备考日程节点 */}
          <section aria-labelledby="home-timeline-title" className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <h2 id="home-timeline-title" className="text-base font-bold text-[var(--c-fg)]">
                {t('2027 备考日程节点', '2027 Exam Schedule Milestones')}
              </h2>
              <ActionLink href="/trends">{t('完整政策细则', 'Full Policy Guide')}</ActionLink>
            </div>

            <ol className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 md:grid-cols-3">
              {timeline2027.map((node) => {
                const localized = trTimelineNode(node);
                return (
                  <li
                    key={node.step}
                    className="rounded-md bg-[var(--c-bg)] p-3.5 transition-colors hover:bg-[var(--c-surface)]/75"
                  >
                    <div className="tnum flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 font-semibold text-[var(--c-accent)]">
                        {localized.window}
                      </span>
                      <span className="font-mono font-medium text-[var(--c-muted-fg)]">0{Number(node.step)}</span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold leading-snug text-[var(--c-fg)] sm:text-base">{localized.title}</h3>
                    <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">{localized.detail}</p>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* 右侧政务侧栏（4 栏） */}
        <aside className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-4">
          {/* 省厅文件与招考动态 */}
          <section aria-labelledby="home-bulletins-title" className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <h2 id="home-bulletins-title" className="text-base font-bold text-[var(--c-fg)]">
                {t('省厅文件与招考动态', 'Official Notices & Bulletins')}
              </h2>
              <ActionLink href="/trends/?tab=archive">{t(`${annualCount} 年档案`, `${annualCount}-Yr Archive`)}</ActionLink>
            </div>

            <ul className="divide-y divide-[var(--c-border)]">
              {bulletins.map((doc) => (
                <li key={doc.title}>
                  <Link
                    href={doc.href}
                    className="group flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-[var(--c-surface)]/55 sm:px-5"
                  >
                    <span className="text-sm font-semibold leading-snug text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                      {doc.title}
                    </span>
                    <span className="tnum flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                      <span className="font-mono">{doc.tag}</span>
                      <span>{doc.date}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* 2026 热门本科专业 */}
          <section aria-labelledby="home-top-majors-title" className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <h2 id="home-top-majors-title" className="text-base font-bold text-[var(--c-fg)]">
                {t(`${latestYear} 热门本科专业`, `${latestYear} Top Bachelor Majors`)}
              </h2>
              <ActionLink href="/majors">{t(`全部 ${majorsCount} 个`, `All ${majorsCount}`)}</ActionLink>
            </div>

            <ul className="divide-y divide-[var(--c-border)] px-4 py-1 sm:px-5">
              {topMajors2026.slice(0, 8).map((m, i) => {
                const numStr = String(i + 1).padStart(2, '0');
                return (
                  <li key={m.id}>
                    <Link
                      href={`/majors/${m.id}`}
                      className="group -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-[var(--c-surface)]/70"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          className={cn(
                            'tnum inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-xs font-semibold',
                            i < 3
                              ? 'bg-[var(--c-navy)] text-white dark:bg-[var(--c-accent)]'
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
                          <p className="tnum mt-0.5 text-xs text-[var(--c-muted-fg)]">
                            {t(`公办 ${m.publicSchools} 校 / 民办 ${m.privateSchools} 校`, `${m.publicSchools} Pub / ${m.privateSchools} Pri`)}
                          </p>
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

          {/* 2027 备考关键判断 */}
          <section aria-labelledby="home-guidance-title" className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <h2 id="home-guidance-title" className="text-base font-bold text-[var(--c-fg)]">
                {t('2027 备考关键研判', 'Key 2027 Insights')}
              </h2>
              <ActionLink href="/trends/?tab=policy2026">{t('详版解读', 'Read More')}</ActionLink>
            </div>

            <ul className="divide-y divide-[var(--c-border)] px-4 py-1 sm:px-5">
              {guidance2027.map((g) => {
                const localized = trGuidanceItem(g);
                return (
                  <li key={g.title} className="py-3">
                    <div className="flex items-baseline justify-between gap-2.5">
                      <h3 className="text-sm font-semibold leading-snug text-[var(--c-fg)] sm:text-base">{localized.title}</h3>
                      <span className="tnum shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-accent)]">
                        {guidanceMetrics[g.tag]?.compact ?? g.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">{localized.body}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 高频专科直达 */}
          <section aria-labelledby="home-quick-title" className="civic-card overflow-hidden">
            <div className="civic-panel-head">
              <h2 id="home-quick-title" className="text-base font-bold text-[var(--c-fg)]">
                {t('高频专科直达', 'Popular Associate Majors')}
              </h2>
              <ActionLink href="/eligible">{t(`${vocCount} 个目录`, `${vocCount} Catalog`)}</ActionLink>
            </div>

            <div className="space-y-3.5 p-4 sm:p-5">
              <div className="flex flex-wrap gap-2">
                {QUICK_JUNIORS.map((name) => (
                  <Link
                    key={name}
                    href={`/eligible/?major=${encodeURIComponent(name)}`}
                    className="inline-flex min-h-[34px] items-center rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-navy)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-navy)] dark:hover:border-[var(--c-accent)] dark:hover:text-[var(--c-accent)] sm:text-sm"
                  >
                    {trJuniorMajor(name)}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-3">
                <ActionLink href="/analysis">
                  {t('进入「择校分析」诊断同考科目', 'Open Strategy Analysis')}
                </ActionLink>
                <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* 4. 底部常见问题 FAQ */}
      <div className="border-t border-[var(--c-border)] pt-6 sm:pt-8">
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
  );
}
