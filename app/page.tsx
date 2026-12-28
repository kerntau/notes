import Link from 'next/link';
import { readAnnual, readInsights, readMajors, readSchools } from '@/lib/zsb/server';
import { preparation } from '@/lib/zsb/preparation';
import { formatNumber } from '@/lib/zsb/metrics';
import { mediaUrl, withBase } from '@/lib/zsb/base-path';
import { Countdown } from '@/components/countdown';
import { AdmissionSearch } from '@/components/ui/admission-search';
import { HomeData } from '@/components/home/home-data';
import { HomeTools } from '@/components/home/home-tools';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { ArrowUpRight, ChevronRight } from '@/components/ui/icons';
import { Details } from '@/components/ui/details';
import { PageShell } from '@/components/ui/page-shell';
import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { VocationalLinks } from '@/components/zsb/guide-links';
import './home.css';

export const metadata = pageMetadata({
  path: '/',
  title: '湖北专升本报考查询 · 院校、专业与分数线',
  description: '按专科专业查湖北专升本能报哪些学校与本科专业，比较招生计划、报名人数、考试科目和分数线。收录 2016—2026 年数据与教育厅政策，提供 2027 年备考参考。',
});

/** 首页只传递查询和数据预览所需的字段。 */
export default function HomePage() {
  const annual = readAnnual();
  const schools = readSchools();
  const majors = readMajors();
  const insights = readInsights();
  const latest = annual.at(-1);
  const latestYear = latest?.year ?? 2026;
  const activeCount = latest?.schoolsTotal ?? schools.filter((s) => s.isActive2026).length;
  const activeMajors = majors.filter((item) => item.isActive2026).length;
  const slimSchools = schools.map((s) => ({
    id: s.id, name: s.name, badge: s.badge, type: s.type, location: s.location,
    isActive2026: s.isActive2026, latestMajorCount: s.latestMajorCount,
    latestPlan: s.latestPlan, latestPlanRegular: s.latestPlanRegular,
    latestApplicantsRegular: s.latestApplicantsRegular, latestPlanRate: s.latestPlanRate,
    tuitionRange: s.tuitionRange,
  }));
  const slimAnnual = annual.map((r) => ({
    year: r.year, planTotal: r.planTotal, applicantsTotal: r.applicantsTotal,
    planRegularPublic: r.planRegularPublic, planRegularPrivate: r.planRegularPrivate, publicSharePct: r.publicSharePct,
  }));
  const topMajors = insights.topMajors2026.slice(0, 8);

  return (
    <PageShell width="wide" className="home-page">
      <StructuredData path="/" name="湖北专升本报考查询" />
      <section className="home-hero" aria-labelledby="home-title">
        <img className="home-skyline" src={withBase('/images/riverside.webp')}
          srcSet={`${mediaUrl('riverside-small')} 400w, ${mediaUrl('riverside-medium')} 820w, ${withBase('/images/riverside.webp')} 1360w`}
          sizes="(max-width: 639px) 38vw, (max-width: 1248px) 42vw, 530px"
          alt="" width={1360} height={619} fetchPriority="high" />
        <div className="home-query">
          <h1 id="home-title"><span className="max-[720px]:sr-only">湖北</span>专升本报考查询</h1>
          <p className="home-coverage tnum">
            <span>{annual[0]?.year}–{latestYear} 年招生数据</span>
            <span>{activeCount} 所在招院校</span>
            <span>{activeMajors} 个招生专业</span>
          </p>
          <AdmissionSearch home />
        </div>
      </section>
      <HomeTools year={latestYear} />
      <nav className="home-summary tnum" aria-label={latestYear + ' 年全省招生概览'}>
        <Link prefetch={false} href="/trends/"><strong>{latestYear} 年</strong><span>全省招生<ArrowUpRight size={13} /></span></Link>
        <Link prefetch={false} href="/schools/"><strong>{activeCount}</strong><span>院校（所）</span></Link>
        <Link prefetch={false} href="/majors/"><strong>{activeMajors}</strong><span>专业（个）</span></Link>
        <Link prefetch={false} href="/eligible/quotas/"><strong>{formatNumber(latest?.planTotal)}</strong><span>总计划（人）</span></Link>
      </nav>

      <div className="home-sections">
        <HomeData schools={slimSchools} annual={slimAnnual} />
        <section className="home-majors">
          <div className="home-heading">
            <h2>本科专业招生规模</h2>
            <Link prefetch={false} href="/majors/" className="home-more">全部专业<ChevronRight /></Link>
          </div>
          <div className="flex justify-between py-2 text-caption text-muted-foreground">
            <span>{latestYear} 年本科专业</span><span>普通计划（人）</span>
          </div>
          <ol className="home-major-list">
            {topMajors.map((major) => (
              <li key={major.id}>
                <Link prefetch={false} href={`/majors/${major.id}/`}>
                  <MajorCategoryBadge majorId={major.id} name={major.name} category={major.majorCategory} size="sm" />
                  <span>{major.name}</span>
                  <span className="major-bar" aria-hidden><i style={{ width: (major.planRegular ?? 0) / Math.max(1, topMajors[0].planRegular ?? 0) * 100 + '%' }} /></span>
                  <strong className="tnum">{formatNumber(major.planRegular)}</strong>
                </Link>
              </li>
            ))}
          </ol>
        </section>
        <section className="home-calendar" id="exam-calendar">
          <div className="home-heading">
            <h2>备考日历<span className="ml-2 text-caption font-normal text-muted-foreground">2027 年预估</span></h2>
            <Link prefetch={false} href={`/trends/${latestYear}/`} className="home-more">报考政策<ChevronRight /></Link>
          </div>
          <Countdown />
          <ol className="exam-timeline">
            {insights.timeline2027.map((node) => (
              <li key={node.step}>
                <Details inline trigger={
                  <span className="flex items-baseline gap-2.5 text-left">
                    <span className="tnum w-19 shrink-0 text-caption text-muted-foreground">{node.window}</span>
                    <span className="text-sm font-medium text-foreground">{node.title}</span>
                  </span>
                }>
                  <p className="text-sm leading-6 text-muted-foreground">{node.detail}</p>
                </Details>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-caption text-muted-foreground">参照 2026 年安排推算，具体时间以湖北省教育厅当年通知为准。</p>
        </section>
      </div>

      <VocationalLinks home />
      <section className="home-guide">
        <div className="home-heading">
          <h2>2027 报考提示</h2>
          <Link prefetch={false} href="/trends/?tab=policy2026" className="home-more">政策解读<ArrowUpRight /></Link>
        </div>
        <div className="grid gap-x-12 sm:grid-cols-2">
          {insights.guidance2027.map(({ tag, ...original }) => {
            const item = preparation[tag] ?? original;
            return (
              <Details inline key={tag} trigger={<span className="text-left text-base font-medium">{item.title}</span>}>
                <p className="pb-3 text-base leading-7 text-[var(--c-fg-sub)]">{item.body}</p>
              </Details>
            );
          })}
        </div>
      </section>
    </PageShell>
  );
}
