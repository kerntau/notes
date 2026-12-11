import Link from 'next/link';
import { Card, Progress, Tag } from 'antd';
import { ChevronRight } from 'lucide-react';
import { readAnnual, readInsights, readMajors, readSchools, readVocationalCatalog } from '@/lib/zsb/server';
import { buildGuidanceMetrics } from '@/lib/zsb/metrics';
import { withBase } from '@/lib/zsb/base-path';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeSchoolBoard } from '@/components/home/home-school-board';
import { HomeTrends } from '@/components/home/home-trends';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { PageShell } from '@/components/ui/page-shell';
import { WechatContactButton } from '@/components/promo-modal';
import { SponsorTrigger } from '@/components/sponsor-modal';
import { cn } from '@/components/ui/cn';

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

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

export default function HomePage() {
  const annual = readAnnual();
  const schools = readSchools();
  const majors = readMajors();
  const insights = readInsights();
  const vocCatalog = readVocationalCatalog();

  const latest = annual[annual.length - 1];
  const latestYear = latest?.year ?? 2026;
  const firstYear = annual[0]?.year ?? 2016;
  const majorsCount = majors.length;
  const vocCount = vocCatalog.count || vocCatalog.items.length;
  const activeSchoolsCount = latest?.schoolsTotal ?? schools.filter((s) => s.isActive2026).length;
  const lineSchoolsCount = insights.scores2026?.schoolLines.length ?? activeSchoolsCount;
  const guidanceMetrics = buildGuidanceMetrics(latest);

  const slimSchools = schools.map((s) => ({
    id: s.id,
    name: s.name,
    badge: s.badge,
    type: s.type,
    schoolCategory: s.schoolCategory ?? (s.type === '公办' ? '公办' : '民办'),
    location: s.location,
    isActive2026: s.isActive2026,
    latestMajorCount: s.latestMajorCount,
    latestPlan: s.latestPlan,
    latestApplicants: s.latestApplicants,
    latestPlanRate: s.latestPlanRate,
    tuitionRange: s.tuitionRange,
    scoreMinRange2026: s.scoreMinRange2026 ?? null,
  }));

  const slimAnnual = annual.map((r) => ({
    year: r.year,
    planTotal: r.planTotal,
    applicantsTotal: r.applicantsTotal,
    planRegularPublic: r.planRegularPublic,
    planRegularPrivate: r.planRegularPrivate,
    publicSharePct: r.publicSharePct,
  }));

  return (
    <div>
      {/* 紧凑实景门户横幅：真实校园风光 + 考期条 + AntD 三合一查询盒 */}
      <section
        className="portal-banner overflow-visible"
        style={{ backgroundImage: `url(${withBase('/images/hero-hubei-campus.jpg')})` }}
      >
        <div className="w-wide relative z-10 px-3.5 py-5 sm:px-6 sm:py-10">
          <div className="soft-reveal space-y-3 sm:space-y-5">
            <Countdown />

            <div className="space-y-1 sm:space-y-2">
              <h1 className="text-balance text-xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
                2027 湖北专升本招考实录
              </h1>
              <p className="tnum text-xs leading-5 text-white/85 sm:text-sm">
                收录湖北省 {activeSchoolsCount} 所在招本科高校（公办 {latest?.publicSchools ?? '—'} · 民办 {latest?.privateSchools ?? '—'}）、{majorsCount} 个本科专业及 {firstYear}—{latestYear} 历年招录与分数实录
              </p>
            </div>

            <HomeSearch />
          </div>
        </div>
      </section>

      <PageShell width="wide" className="py-5 sm:py-8">
        <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-12">
          {/* 左侧主区（8 栏） */}
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-8">
            <HomeSchoolBoard schools={slimSchools} totalSchools={schools.length} />

            <HomeTrends rows={slimAnnual} />

            <Card
              title="2027 备考日程节点"
              extra={
                <Link href="/trends" className="group inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                  完整政策细则 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              }
            >
              <ol className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {insights.timeline2027.map((node) => (
                  <li key={node.step} className="rounded-md bg-[var(--c-bg)] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Tag color="blue" className="tnum m-0 font-mono text-xs font-semibold">
                        {node.window}
                      </Tag>
                      <span className="tnum font-mono text-xs text-[var(--c-muted-fg)]">
                        0{Number(node.step)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[var(--c-fg)]">{node.title}</p>
                    <p className="mt-1 text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">{node.detail}</p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {/* 右侧侧边栏（4 栏） */}
          <aside className="min-w-0 space-y-5 lg:col-span-4">
            <Card
              title={`${latestYear} 湖北招考实录`}
              styles={{ body: { padding: 0 } }}
              extra={
                <Link href="/trends" className="group inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                  {annual.length} 年总表 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              }
            >
              <div className="tnum grid grid-cols-2 divide-x divide-y divide-[var(--c-border)]">
                <Link href="/schools" className="p-3.5 transition-colors hover:bg-[var(--c-bg)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">在招院校</p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--c-fg)]">
                    {activeSchoolsCount} <span className="text-xs font-normal text-[var(--c-muted-fg)]">所</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">公办 {latest?.publicSchools ?? '—'} · 民办 {latest?.privateSchools ?? '—'}</p>
                </Link>
                <Link href="/eligible" className="p-3.5 transition-colors hover:bg-[var(--c-bg)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">招生总计划</p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--c-fg)]">{fmt(latest?.planTotal)}</p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">网报 {fmt(latest?.applicantsTotal)} 人</p>
                </Link>
                <Link href="/analysis" className="p-3.5 transition-colors hover:bg-[var(--c-bg)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">公办 / 民办率</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    <span className="text-[var(--c-emerald)]">{latest?.admitRatePublic != null ? `${latest.admitRatePublic.toFixed(1)}%` : '—'}</span>
                    <span className="mx-1 text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                    <span className="text-[var(--c-fg)]">{latest?.admitRatePrivate != null ? `${latest.admitRatePrivate.toFixed(1)}%` : '—'}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">公办普通占 {latest?.publicSharePct ?? '—'}%</p>
                </Link>
                <Link href="/trends/?tab=scores2026" className="p-3.5 transition-colors hover:bg-[var(--c-bg)]">
                  <p className="text-xs text-[var(--c-muted-fg)]">分数线与单科控线</p>
                  <p className="mt-1 font-mono text-base font-bold text-[var(--c-amber)]">双科 ≥ 30%</p>
                  <p className="mt-0.5 text-xs text-[var(--c-fg-sub)]">{lineSchoolsCount} 校控线 + 湖师大录取线</p>
                </Link>
              </div>
            </Card>

            <Card
              title={`${latestYear} 热门本科专业榜`}
              styles={{ body: { padding: 0 } }}
              extra={
                <Link href="/majors" className="group inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                  全部 {majorsCount} 个 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              }
            >
              <ul className="divide-y divide-[var(--c-border)]">
                {insights.topMajors2026.slice(0, 8).map((m, i) => {
                  const total = Math.max(1, m.publicPlan + m.privatePlan);
                  const pubPct = Math.round((m.publicPlan / total) * 100);
                  const rankCls =
                    i === 0 ? 'bg-[var(--c-amber)] text-white'
                      : i === 1 ? 'bg-[var(--c-accent)] text-white'
                        : i === 2 ? 'bg-[var(--c-emerald)] text-white'
                          : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]';
                  return (
                    <li key={m.id}>
                      <Link
                        href={`/majors/${m.id}`}
                        className="group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--c-accent-soft)]/50"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className={cn('tnum flex size-5 shrink-0 items-center justify-center rounded-sm font-mono text-xs font-bold', rankCls)}>
                            {i + 1}
                          </span>
                          <MajorCategoryBadge name={m.name} category={m.majorCategory} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                              {m.name}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <Progress
                                percent={pubPct}
                                showInfo={false}
                                size={[56, 4]}
                                strokeColor="var(--c-emerald)"
                                railColor="var(--c-border-strong)"
                                className="!m-0 !w-14 shrink-0 !leading-none"
                              />
                              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                                公{m.publicSchools} · 民{m.privateSchools}校
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="tnum shrink-0 font-mono text-sm font-bold text-[var(--c-fg)]">
                          {fmt(m.planRegular)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card
              title="2027 备考关键判断"
              styles={{ body: { padding: 0 } }}
              extra={
                <Link href="/trends" className="group inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                  详版解读 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              }
            >
              <ul className="divide-y divide-[var(--c-border)]">
                {insights.guidance2027.map((g) => (
                  <li key={g.title} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-bold text-[var(--c-fg)]">{g.title}</h3>
                      <Tag color="blue" className="tnum m-0 shrink-0 font-mono text-xs font-semibold">
                        {guidanceMetrics[g.tag]?.compact ?? g.tag}
                      </Tag>
                    </div>
                    <p className="mt-1 text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">{g.body}</p>
                  </li>
                ))}
              </ul>
            </Card>

            <Card
              title="高频专科直达可报与择校分析"
              extra={
                <Link href="/eligible" className="group inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                  {vocCount} 个目录 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {QUICK_JUNIORS.map((name) => (
                  <Link
                    key={name}
                    href={`/eligible/?major=${encodeURIComponent(name)}`}
                    className="inline-flex h-6 items-center rounded-sm bg-[var(--c-bg)] px-2 text-xs text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
                  >
                    {name}
                  </Link>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-2.5 text-xs">
                <Link href="/eligible/?tab=unrestricted" className="inline-flex items-center gap-0.5 font-medium text-[var(--c-emerald)] hover:opacity-80">
                  不限专业（跨考） <ChevronRight size={13} aria-hidden />
                </Link>
                <Link href="/analysis" className="inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                  择校分析 <ChevronRight size={13} aria-hidden />
                </Link>
              </div>
            </Card>

            <Card
              size="small"
              title="开源免费 · 关于本站"
              extra={<Tag color="red" className="m-0 font-mono text-xs font-semibold">CC BY-NC-SA 4.0</Tag>}
            >
              <div className="space-y-2.5 text-xs leading-5 text-[var(--c-fg-sub)]">
                <p className="text-pretty font-semibold text-[var(--c-danger)]">
                  遵循 CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）开源协议：免费共享，严禁商用与二次贩卖，二开或转载须保留署名并同协议开源。
                </p>
                <p className="text-pretty text-[var(--c-muted-fg)]">
                  信息整理自全网公开招考渠道，如有偏差敬请见谅。纠错联系：
                  <WechatContactButton defaultTab="wechat" />
                </p>
                <SponsorTrigger label="赞赏支持 · 请作者喝杯咖啡" size="middle" block />
              </div>
            </Card>
          </aside>
        </div>
      </PageShell>
    </div>
  );
}
