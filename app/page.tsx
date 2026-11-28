import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  FileCheck2,
  Landmark,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { readAnnual, readInsights, readSchools } from '@/lib/zsb/server';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeTrends } from '@/components/home/home-trends';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PageShell } from '@/components/ui/page-shell';

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

export default function HomePage() {
  const annual = readAnnual();
  const schools = readSchools();
  const insights = readInsights();
  const latest = annual[annual.length - 1];

  const activeSchools = schools.filter((s) => s.isActive2026);
  const publicActive = activeSchools
    .filter((s) => s.type === '公办')
    .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0));
  const privateShowcase = activeSchools
    .filter((s) => s.type !== '公办')
    .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0))
    .slice(0, 12);

  return (
    <div>
      {/* 第一屏：全视口 2027 湖北专升本倒计时 + 统一检索 */}
      <section className="hero-canvas relative flex min-h-[calc(100vh-var(--header-h))] flex-col items-center justify-center border-b border-[var(--c-border)] px-5 py-12 sm:px-8">
        <div className="w-content flex flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--c-accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--c-accent)]" aria-hidden />
            湖北省普通全日制专升本 · 招考数据与政策查询
          </p>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--c-fg)] sm:text-3xl">
            2027 湖北专升本
          </h1>

          <div className="mt-7 w-full">
            <Countdown />
          </div>

          <div className="mt-9 flex w-full justify-center">
            <HomeSearch />
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--c-muted-fg)]">
            <Link href="/eligible" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--c-accent)]">
              <FileCheck2 size={13} strokeWidth={1.8} className="text-[var(--c-emerald)]" aria-hidden />
              <span>按专科专业查明确可报</span>
            </Link>
            <Link href="/schools" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--c-accent)]">
              <Building2 size={13} strokeWidth={1.8} className="text-[var(--c-accent)]" aria-hidden />
              <span>48 所 2026 在招高校档案</span>
            </Link>
            <Link href="/trends" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--c-accent)]">
              <TrendingUp size={13} strokeWidth={1.8} className="text-[var(--c-amber)]" aria-hidden />
              <span>公办 32.4% vs 民办 86.1% 深度数据</span>
            </Link>
          </div>
        </div>

        <a
          href="#benchmark"
          aria-label="向下查看 2026 基准数据"
          className="absolute bottom-5 inline-flex items-center gap-1 text-xs text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]"
        >
          <span>2026 基准数据与 2027 备考指南</span>
          <ChevronDown size={14} aria-hidden />
        </a>
      </section>

      {/* 下半屏：高信息密度数据看板 + 时间轴 + 真实校徽墙 + 2027 研判 */}
      <PageShell width="wide" className="space-y-10 py-10">
        {/* 1. 2026 最新基准 KPI */}
        <section id="benchmark" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-[var(--c-fg)]">2026 招考核心基准</h2>
            <span className="text-xs text-[var(--c-muted-fg)]">2027 省教育厅通知发布前，以 2026 年实录数据为直接参照</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/schools" className="ui-surface group block rounded-lg p-5 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-border-strong)] hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--c-muted-fg)]">2026 招生院校</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--c-accent-soft)] text-[var(--c-accent)]">
                  <Landmark size={15} strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className="tnum mt-2 text-2xl font-bold tracking-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                {latest?.schoolsTotal ?? 48} <span className="text-sm font-normal text-[var(--c-muted-fg)]">所</span>
              </p>
              <p className="tnum mt-1.5 text-xs text-[var(--c-muted-fg)]">
                公办 <strong className="text-[var(--c-emerald)]">{latest?.publicSchools ?? 17}</strong> · 民办 <strong className="text-[var(--c-violet)]">{latest?.privateSchools ?? 31}</strong>（较上届减 1 所）
              </p>
            </Link>

            <Link href="/eligible" className="ui-surface group block rounded-lg p-5 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-border-strong)] hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--c-muted-fg)]">2026 招生总计划</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]">
                  <Users size={15} strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className="tnum mt-2 text-2xl font-bold tracking-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                {fmt(latest?.planTotal)} <span className="text-sm font-normal text-[var(--c-muted-fg)]">人</span>
              </p>
              <p className="tnum mt-1.5 text-xs text-[var(--c-muted-fg)]">
                普通 {fmt(latest?.planRegular)} · 专项 {fmt(latest?.planSpecial)} · 退役 {fmt(latest?.planVeteran)} · 技能 {fmt(latest?.planSkill)}
              </p>
            </Link>

            <Link href="/trends" className="ui-surface group block rounded-lg p-5 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-border-strong)] hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--c-muted-fg)]">公办 vs 民办计划报名比</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--c-violet-soft)] text-[var(--c-violet)]">
                  <TrendingUp size={15} strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className="tnum mt-2 text-2xl font-bold tracking-tight text-[var(--c-fg)]">
                <span className="text-[var(--c-emerald)]">{latest?.admitRatePublic ?? 32.4}%</span>
                <span className="mx-1.5 text-sm font-normal text-[var(--c-muted-fg)]">/</span>
                <span className="text-[var(--c-violet)]">{latest?.admitRatePrivate ?? 86.1}%</span>
              </p>
              <p className="tnum mt-1.5 text-xs text-[var(--c-muted-fg)]">
                公办普通计划仅占 {latest?.publicSharePct ?? 19.3}% · 全口径计划/报名 {latest?.planApplicantRatio ?? 69.4}%
              </p>
            </Link>

            <Link href="/trends" className="ui-surface group block rounded-lg p-5 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-border-strong)] hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--c-muted-fg)]">2026 新政硬约束</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--c-amber-soft)] text-[var(--c-amber)]">
                  <ShieldAlert size={15} strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className="tnum mt-2 text-2xl font-bold tracking-tight text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                双单科 ≥ 30%
              </p>
              <p className="mt-1.5 text-xs text-[var(--c-muted-fg)]">
                英语 ≥ 30 分 + 专业课 ≥ 卷面 30%，全科无选择/判断题
              </p>
            </Link>
          </div>
        </section>

        {/* 2. 2027 全年备考时间轴 */}
        <section className="ui-surface rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-3.5">
            <div>
              <h2 className="text-md font-bold tracking-tight text-[var(--c-fg)]">2027 备考关键节点参照</h2>
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">依据 2025—2026 年湖北省教育厅官方工作节奏整理，单志愿填报（限 1 校 1 专业）</p>
            </div>
            <Link href="/trends" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--c-accent)] hover:underline">
              查看 2026 完整政策细则 <ArrowRight size={13} aria-hidden />
            </Link>
          </div>

          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {insights.timeline2027.map((node) => (
              <li key={node.step} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="tnum rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 font-mono text-xs font-bold text-[var(--c-accent)]">
                    {node.window}
                  </span>
                  <span className="font-mono text-xs text-[var(--c-muted-fg)]">{node.step}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[var(--c-fg)]">{node.title}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--c-muted-fg)]">{node.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. 双栏：十年演变趋势 + 2026 热门本科专业 Top 8 */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <HomeTrends rows={annual} />
          </div>

          <div className="ui-surface flex flex-col justify-between rounded-lg p-5 lg:col-span-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-md font-bold tracking-tight text-[var(--c-fg)]">2026 热门专业计划榜</h2>
                  <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">按普通考生计划排序，色条展示公办 / 民办占比</p>
                </div>
                <Link href="/majors" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--c-accent)] hover:underline">
                  全部专业 <ArrowRight size={12} aria-hidden />
                </Link>
              </div>

              <ul className="mt-4 divide-y divide-[var(--c-border)]">
                {insights.topMajors2026.slice(0, 8).map((m, i) => {
                  const total = Math.max(1, m.publicPlan + m.privatePlan);
                  const pubPct = Math.round((m.publicPlan / total) * 100);
                  return (
                    <li key={m.id} className="py-2.5">
                      <Link href={`/majors/${m.id}`} className="group flex items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className="tnum w-4 shrink-0 text-center font-mono text-xs font-semibold text-[var(--c-muted-fg)]">
                            {i + 1}
                          </span>
                          <MajorCategoryBadge name={m.name} category={m.majorCategory} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                              {m.name}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="flex h-1.5 w-20 overflow-hidden rounded-full bg-[var(--c-surface)]">
                                <div className="bg-[var(--c-emerald)]" style={{ width: `${pubPct}%` }} />
                                <div className="bg-[var(--c-violet)]" style={{ width: `${100 - pubPct}%` }} />
                              </div>
                              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                                公办 {m.publicSchools} 校 · 民办 {m.privateSchools} 校
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="tnum shrink-0 text-right">
                          <p className="text-sm font-bold text-[var(--c-fg)]">{fmt(m.planRegular)}</p>
                          <p className="text-xs text-[var(--c-muted-fg)]">普通计划</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* 4. 2026 在招高校真实校徽墙 */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[var(--c-fg)]">2026 在招高校一览</h2>
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                全部 17 所公办本科与代表性民办院校，点击直达历年计划、报名人数与分专业历年明细
              </p>
            </div>
            <Link
              href="/schools"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] px-3 py-1.5 text-xs font-medium text-[var(--c-fg)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
            >
              <span>查看全部 53 所院校（含停招档案）</span>
              <ArrowRight size={13} aria-hidden />
            </Link>
          </div>

          <div className="space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--c-fg)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--c-emerald)]" aria-hidden />
                  <span>公办本科院校（2026 在招全部 {publicActive.length} 所）</span>
                </h3>
                <span className="text-xs text-[var(--c-muted-fg)]">学费约 4,000—5,850 元/年</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {publicActive.map((s) => (
                  <Link
                    key={s.id}
                    href={`/schools/${s.id}`}
                    className="ui-surface group flex items-center gap-3 rounded-lg p-3 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-emerald)]/45 hover:shadow-sm"
                  >
                    <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                        {s.name}
                      </p>
                      <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                        {s.location ?? '湖北'} · {fmt(s.latestPlan)} 人
                        {s.latestPlanRate != null ? ` · ${s.latestPlanRate}%` : ''}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--c-fg)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--c-violet)]" aria-hidden />
                  <span>民办本科院校（招生规模前 12 所，共 31 所）</span>
                </h3>
                <Link href="/schools?type=%E6%B0%91%E5%8A%9E" className="text-xs font-medium text-[var(--c-accent)] hover:underline">
                  查看全部 31 所民办 →
                </Link>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {privateShowcase.map((s) => (
                  <Link
                    key={s.id}
                    href={`/schools/${s.id}`}
                    className="ui-surface group flex items-center gap-3 rounded-lg p-3 transition-[border-color,box-shadow] duration-150 hover:border-[var(--c-violet)]/45 hover:shadow-sm"
                  >
                    <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                        {s.name}
                      </p>
                      <p className="tnum mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                        {s.location ?? '湖北'} · {fmt(s.latestPlan)} 人
                        {s.latestPlanRate != null ? ` · ${s.latestPlanRate}%` : ''}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. 对 2027 届考生的 6 条实证研判 */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-[var(--c-fg)]">2027 备考关键判断</h2>
            <span className="text-xs text-[var(--c-muted-fg)]">提炼自 2016—2026 年湖北省普通专升本政策与招录实证数据</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {insights.guidance2027.map((g) => (
              <article key={g.title} className="ui-surface rounded-lg p-5">
                <span className="inline-block rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-accent)]">
                  {g.tag}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-[var(--c-fg)]">{g.title}</h3>
                <p className="mt-1.5 text-xs leading-6 text-[var(--c-fg-sub)]">{g.body}</p>
              </article>
            ))}
          </div>
        </section>
      </PageShell>
    </div>
  );
}
