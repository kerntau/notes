'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import type { FaqEntry } from '@/lib/seo';
import { ActionLink } from '@/components/ui/action-link';
import { EditorialFaq } from '@/components/seo/editorial-faq';

const POPULAR_JUNIOR_GROUPS: Array<{
  group: string;
  groupEn: string;
  items: string[];
}> = [
  {
    group: '电子信息与计算机',
    groupEn: 'IT & Computing',
    items: ['计算机应用技术', '软件技术', '大数据技术', '信息安全技术应用', '数字媒体技术'],
  },
  {
    group: '医药卫生与护理',
    groupEn: 'Medicine & Nursing',
    items: ['护理', '临床医学', '药学', '康复治疗技术', '医学检验技术'],
  },
  {
    group: '财经商贸与管理',
    groupEn: 'Finance & Business',
    items: ['大数据与会计', '电子商务', '市场营销', '现代物流管理', '大数据与财务管理'],
  },
  {
    group: '教育、制造与土建',
    groupEn: 'Education, Engineering & Civil',
    items: ['学前教育', '小学教育', '机电一体化技术', '工程造价', '电气自动化技术'],
  },
];

const ANALYSIS_QUICK_JUNIORS = [
  '计算机应用技术',
  '护理',
  '大数据与会计',
  '学前教育',
  '电子商务',
  '机电一体化技术',
  '工程造价',
  '软件技术',
];

export function EligibleGuide({
  stats,
  topMajors,
  faqs,
}: {
  stats: {
    latestYear: number;
    activeSchools: number;
    publicSchools: number;
    privateSchools: number;
    majorsCount: number;
    vocCount: number;
    planTotal: number | null;
  };
  topMajors: Array<{ id: string; name: string; latestPlan: number | null; latestSchoolCount: number }>;
  faqs: FaqEntry[];
}) {
  const { t, fmt, trMajor, trJuniorMajor } = useI18n();

  return (
    <div className="space-y-8 border-t border-[var(--c-border)] pt-7 sm:space-y-10 sm:pt-10">
      {/* 1. 三类报考口径与 2026 基准说明 */}
      <section aria-labelledby="eligible-rules-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
          <h2 id="eligible-rules-title" className="text-lg font-semibold text-[var(--c-fg)]">
            {t('湖北专升本专科对照与匹配口径说明', 'How Associate-to-Bachelor Matching Works')}
          </h2>
          <span className="tnum text-xs text-[var(--c-muted-fg)]">
            {t(
              `收录 ${stats.vocCount} 个高职专科 · ${stats.activeSchools} 所高校 · ${stats.majorsCount} 个本科专业`,
              `${stats.vocCount} vocational majors · ${stats.activeSchools} schools · ${stats.majorsCount} bachelor majors`,
            )}
          </span>
        </div>

        <div className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] md:grid-cols-3">
          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-emerald)]">01 / {t('专业明确可报', 'Direct Match')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('高校简章直接点名对应专科', 'Explicitly Listed in Admissions Guide')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '招生高校在当年专业对照表中明确列出该专科专业名称或专业代码，审核通过确定性最高，优先作为首轮目标池。',
                'Your associate major name or MOE code appears explicitly in the university catalog—highest verification certainty.',
              )}
            </p>
          </article>

          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-accent)]">02 / {t('所属大类覆盖', 'Category Coverage')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('按教育部高职专业大类或专业类覆盖', 'Covered by MOE Vocational Class')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '简章写明“电子信息大类”“计算机类”等大类范围时，系统依据教育部 2021 高职目录自动展开对应子专业，网报前仍建议核对简章原文。',
                'When a guide allows an entire MOE discipline or class, this tool expands all member majors automatically—verify exact wording before applying.',
              )}
            </p>
          </article>

          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-amber)]">03 / {t('不限专业计划', 'Open to All Majors')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('跨专业备选与民办兜底通道', 'Cross-Major & Backup Channels')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                `2026 年全省 ${stats.activeSchools} 所高校（公办 ${stats.publicSchools} 所、民办 ${stats.privateSchools} 所，总计划 ${fmt(stats.planTotal)} 人）中，部分文管、经贸类专业面向所有专科开放，适合跨考或作为同考备选。`,
                `Across ${stats.activeSchools} active 2026 schools (${stats.publicSchools} public, ${stats.privateSchools} private; ${fmt(stats.planTotal)} seats), selected open-major programs accept any associate background.`,
              )}
            </p>
          </article>
        </div>
      </section>

      {/* 2. 热门专科快捷直达（静态 HTML 真实内链，便于爬虫发现与考生一键定位） */}
      <section aria-labelledby="eligible-popular-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
          <h2 id="eligible-popular-title" className="text-lg font-semibold text-[var(--c-fg)]">
            {t('热门高职专科一键查可报', 'Quick Lookup by Popular Associate Major')}
          </h2>
          <ActionLink href="/analysis">{t('去择校分析对比梯度', 'Compare in Strategy Analysis')}</ActionLink>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {POPULAR_JUNIOR_GROUPS.map((grp) => (
            <div
              key={grp.group}
              className="space-y-2.5 border border-[var(--c-border)] bg-[var(--c-card)] p-4"
            >
              <h3 className="text-sm font-semibold text-[var(--c-fg)]">{t(grp.group, grp.groupEn)}</h3>
              <div className="flex flex-wrap gap-2">
                {grp.items.map((name) => (
                  <a
                    key={name}
                    href={withBase(`/eligible/?major=${encodeURIComponent(name)}`)}
                    className="inline-flex min-h-[34px] items-center rounded-sm border border-[var(--c-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                  >
                    {trJuniorMajor(name)}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. 热门本科专业档案直达（传递内链权重到核心规范详情页） */}
      {topMajors.length > 0 && (
        <section aria-labelledby="eligible-top-majors-title" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
            <h2 id="eligible-top-majors-title" className="text-lg font-semibold text-[var(--c-fg)]">
              {t(`${stats.latestYear} 招生规模居前本科专业档案`, `Top Recruiting Bachelor Majors (${stats.latestYear})`)}
            </h2>
            <ActionLink href="/majors">{t(`全部 ${stats.majorsCount} 个本科专业`, `All ${stats.majorsCount} Majors`)}</ActionLink>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {topMajors.map((m) => (
              <Link
                key={m.id}
                href={`/majors/${m.id}`}
                className="group flex items-center justify-between gap-2 border border-[var(--c-border)] bg-[var(--c-card)] px-3.5 py-2.5 text-sm transition-colors hover:border-[var(--c-accent)]"
              >
                <span className="truncate font-medium text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                  {trMajor(m.name)}
                </span>
                <span className="tnum shrink-0 text-xs text-[var(--c-muted-fg)]">
                  {t(`${m.latestSchoolCount} 校 · ${fmt(m.latestPlan)} 人`, `${m.latestSchoolCount} sch · ${fmt(m.latestPlan)}`)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. 可见 FAQ（与 FAQPage JSON-LD 一致） */}
      <EditorialFaq
        id="eligible-faq-title"
        title="查可报常见问题"
        titleEn="Eligibility Lookup FAQ"
        actionHref="/trends"
        actionLabel="查看完整招考政策"
        actionLabelEn="Full Policy Guide"
        items={faqs}
      />
    </div>
  );
}

export function AnalysisGuide({
  latest,
  faqs,
}: {
  latest: {
    year: number;
    schoolsTotal?: number | null;
    publicSchools?: number | null;
    privateSchools?: number | null;
    planTotal?: number | null;
    applicantsTotal?: number | null;
    publicSharePct?: number | null;
    admitRatePublic?: number | null;
    admitRatePrivate?: number | null;
    suppPlan?: number | null;
  } | null;
  faqs: FaqEntry[];
}) {
  const { t, fmt, trJuniorMajor } = useI18n();

  return (
    <div className="space-y-8 border-t border-[var(--c-border)] pt-7 sm:space-y-10 sm:pt-10">
      {/* 1. 全省基准与四维诊断框架 */}
      <section aria-labelledby="analysis-framework-title" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
          <h2 id="analysis-framework-title" className="text-lg font-semibold text-[var(--c-fg)]">
            {t(
              `${latest?.year ?? 2026} 湖北专升本全省基准与择校诊断维度`,
              `${latest?.year ?? 2026} Hubei Benchmarks & Selection Framework`,
            )}
          </h2>
          <ActionLink href="/trends">{t('查看 11 年完整趋势', '11-Yr Trends')}</ActionLink>
        </div>

        <div className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] md:grid-cols-2 lg:grid-cols-4">
          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="tnum text-xs font-semibold text-[var(--c-accent)]">
              {t(`公办占比 ${latest?.publicSharePct ?? '—'}%`, `Public Share ${latest?.publicSharePct ?? '—'}%`)}
            </p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('赛道公办供给评估', 'Public Seat Supply')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                `${latest?.year ?? 2026} 年全省 ${latest?.schoolsTotal ?? 48} 所高校共计划招生 ${fmt(latest?.planTotal)} 人（网报 ${fmt(latest?.applicantsTotal)} 人），对照公办参考率 ${latest?.admitRatePublic ?? '—'}% 与民办 ${latest?.admitRatePrivate ?? '—'}% 评估赛道难易度。`,
                `Benchmark your major's public share against the province's ${latest?.admitRatePublic ?? '—'}% public vs ${latest?.admitRatePrivate ?? '—'}% private rates.`,
              )}
            </p>
          </article>

          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-emerald)]">{t('1 校 1 专业应对', 'Single-Choice Strategy')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('同考专业课最大公约数', 'Shared-Exam Backup Clusters')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '按高频专业课聚类全部可报高校，在备考期锁定 2—3 所同考科目冲稳保梯队；待 3 月网报公示实时报名人数后低成本切换志愿。',
                'Group eligible schools by shared major exams to build a 2–3 school reach/target/safety ladder before March registration data drops.',
              )}
            </p>
          </article>

          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-amber)]">{t('总分结构杠杆', 'Score Weighting')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('英语权重与高数门槛', 'English Weight & Math Filter')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '各校总分 200—400 分不等，公共英语统一 100 分且执行双单科 ≥ 30% 控制线；补录阶段（2026 补录计划 ' +
                  `${fmt(latest?.suppPlan)}` +
                  ' 人）仅按英语单科排序录取。',
                'Total scores range from 200 to 400 with unified 100-pt English and dual 30% subject floors; clearing rounds rank strictly by English.',
              )}
            </p>
          </article>

          <article className="space-y-1.5 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--c-danger)]">{t('风险预警扫描', 'Volatility Radar')}</p>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">{t('缩招、停招与改纲识别', 'Quota Cut & Syllabus Alerts')}</h3>
            <p className="text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
              {t(
                '自动比对近两年计划增减幅与专业课、参考教材变动记录，避开大幅缩招或刚改纲的高风险院校，同时标出民办低竞争补录余量。',
                'Automatically flags YoY quota cuts, discontinued programs, and recent textbook or exam-subject changes before you commit.',
              )}
            </p>
          </article>
        </div>
      </section>

      {/* 2. 高频专科择校分析快捷入口 */}
      <section aria-labelledby="analysis-quick-title" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
          <h2 id="analysis-quick-title" className="text-lg font-semibold text-[var(--c-fg)]">
            {t('高频专科赛道诊断直达', 'Quick Track Diagnostics')}
          </h2>
          <ActionLink href="/eligible">{t('按专科查全部可报清单', 'Open Eligibility Lookup')}</ActionLink>
        </div>

        <div className="flex flex-wrap gap-2">
          {ANALYSIS_QUICK_JUNIORS.map((name) => (
            <a
              key={name}
              href={withBase(`/analysis/?major=${encodeURIComponent(name)}`)}
              className="inline-flex min-h-[36px] items-center rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)] px-3 py-1.5 text-sm text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
            >
              {trJuniorMajor(name)}
            </a>
          ))}
        </div>
      </section>

      {/* 3. 择校常见问题（与 FAQPage JSON-LD 一致） */}
      <EditorialFaq
        id="analysis-faq-title"
        title="湖北专升本择校常见问题"
        titleEn="School Selection FAQ"
        actionHref="/schools"
        actionLabel="浏览全部 53 所院校档案"
        actionLabelEn="Browse All 53 Universities"
        items={faqs}
      />
    </div>
  );
}
