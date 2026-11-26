import Link from 'next/link';
import {
  Building2, Compass, GitCompareArrows, GraduationCap, LayoutDashboard, ShieldCheck,
} from 'lucide-react';
import meta from '@/content/data/meta.json';
import annual from '@/content/data/annual.json';
import { Countdown } from '@/components/countdown';
import { HomeSearch } from '@/components/home/home-search';
import { HomeTrends } from '@/components/home/home-trends';

const latest = annual.find((r) => r.year === 2026) ?? annual[annual.length - 1];

const kpis = [
  { value: '11 年', label: '2016—2026' },
  { value: `${latest?.schoolsTotal ?? 48} 所`, label: '2026 招生院校' },
  { value: meta.counts.majors.toLocaleString('zh-CN'), label: '分专业计划记录' },
  { value: meta.counts.exams.toLocaleString('zh-CN'), label: '考试科目记录' },
  { value: meta.counts.sources.toLocaleString('zh-CN'), label: '来源清单' },
];

const entries = [
  { href: '/explore', title: '数据探索', desc: '数据集、指标、维度、筛选自由组合；图表点击下钻，明细同步。', icon: Compass },
  { href: '/dashboard', title: '自定义看板', desc: '多图组合、拖动排序、全局筛选；布局保存在本机。', icon: LayoutDashboard },
  { href: '/schools', title: '院校查询', desc: '历年计划、招生专业、学费、考试科目与来源。', icon: Building2 },
  { href: '/majors', title: '专业查询', desc: '开设院校、历年计划、学费与年度变化；专科专业原文反查。', icon: GraduationCap },
  { href: '/compare', title: '院校 / 专业对比', desc: '2—5 所院校或专业横向比较，按年份看差异。', icon: GitCompareArrows },
  { href: '/quality', title: '数据质量', desc: '覆盖率、口径差额、第三方依赖与逐校计划校验。', icon: ShieldCheck },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-8">
      <section className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--c-muted-fg)]">
            HUBEI ZHUANSHENGBEN · DATA PLATFORM
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">湖北专升本数据站</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--c-muted-fg)]">
            2016—2026 年政策、招生、院校、专业与考试数据。自由查询、动态聚合、交叉筛选、图表下钻，
            所有计算在浏览器本地完成。
          </p>
          <div className="mt-5 max-w-xl">
            <HomeSearch />
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
            <Link
              href="/explore"
              className="rounded-md px-3 py-1.5 font-medium text-white"
              style={{ background: 'var(--c-accent)' }}
            >
              打开数据探索
            </Link>
            <Link href="/dashboard" className="rounded-md border px-3 py-1.5 hover:border-[var(--c-accent)]">
              自定义看板
            </Link>
            <Link href="/compare" className="rounded-md border px-3 py-1.5 hover:border-[var(--c-accent)]">
              院校对比
            </Link>
          </div>
        </div>

        <div className="rounded-xl border bg-[var(--c-card)] p-4">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold">下一考试节点</h2>
            <span className="text-[11px] text-[var(--c-muted-fg)]">按历史规律预估</span>
          </div>
          <Countdown />
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border bg-[var(--c-card)] px-3 py-3">
            <div className="text-xl font-bold tabular-nums">{k.value}</div>
            <div className="mt-0.5 text-[11px] text-[var(--c-muted-fg)]">{k.label}</div>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <div className="mb-2 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold">规模与结构</h2>
            <p className="text-[11px] text-[var(--c-muted-fg)]">图表由统一查询引擎生成，缺失值断线，不按 0 计。</p>
          </div>
          <Link href="/trends" className="text-[12px]" style={{ color: 'var(--c-accent)' }}>看完整趋势 →</Link>
        </div>
        <HomeTrends />
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-[15px] font-semibold">快速开始</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className="rounded-xl border bg-[var(--c-card)] p-3.5 transition-colors hover:border-[var(--c-accent)]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-md"
                  style={{ background: 'var(--c-muted)', color: 'var(--c-accent)' }}
                >
                  <e.icon size={15} />
                </span>
                <h3 className="text-[14px] font-semibold">{e.title}</h3>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--c-muted-fg)]">{e.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border bg-[var(--c-card)] p-4">
        <h2 className="text-[14px] font-semibold">口径说明</h2>
        <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-[var(--c-muted-fg)]">
          <li>计划数不等于录取人数；2023—2026 年录取总人数官方未公布。</li>
          <li>报名人数不等于审核通过人数；2020—2026 年报名数据多为第三方统计。</li>
          <li>2022—2026 年年度总表、院校表、分专业表的计划合计存在差额，已在图表与质量页分别标注。</li>
          <li>专科专业反查只依据招生计划公布的报考范围原文，不构成报考资格判定。详见 <Link href="/quality" style={{ color: 'var(--c-accent)' }}>数据质量</Link>。</li>
        </ul>
      </section>
    </main>
  );
}
