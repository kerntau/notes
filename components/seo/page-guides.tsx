'use client';

// 全站底部工具页指南（EligibleGuide / AnalysisGuide）：
// 统一采用低对比画布区 + 原生 <details> 默认折叠形态，保留全部 SEO 语义文本与真实内链，不干扰上方工具主视线。

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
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
    <div className="mt-6 space-y-6 border-t border-[var(--c-border)] pt-6 sm:mt-8 sm:pt-8">
      {/* 默认折叠的低对比画布说明与索引入口（保留完整静态 HTML 供搜索收录） */}
      <details className="group border-b border-[var(--c-border)] pb-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-sm font-semibold text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)] [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span>{t('专科对照口径说明与热门专业索引', 'Matching Rules & Popular Major Directory')}</span>
            <span className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
              {t(
                `${stats.vocCount} 个高职专科 · ${stats.activeSchools} 校 · ${stats.majorsCount} 个本科专业`,
                `${stats.vocCount} vocational · ${stats.activeSchools} schools · ${stats.majorsCount} bachelor majors`,
              )}
            </span>
          </span>
          <ChevronDown
            size={16}
            strokeWidth={1.85}
            aria-hidden
            className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-open:rotate-180"
          />
        </summary>

        <div className="mt-5 space-y-6">
          {/* 三类报考口径说明（无白卡，极细竖线分隔） */}
          <section aria-labelledby="eligible-rules-title" className="space-y-3">
            <h2 id="eligible-rules-title" className="text-sm font-semibold text-[var(--c-fg)]">
              {t('三类匹配口径', 'Three Eligibility Match Tiers')}
            </h2>
            <div className="grid gap-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--c-border)]">
              <article className="space-y-1 md:pr-5">
                <p className="text-xs font-semibold text-[var(--c-emerald)]">01 / {t('专业明确可报', 'Direct Match')}</p>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    '招生高校在当年专业对照表中直接列出该专科名称或专业代码，审核通过确定性最高，优先作为首轮目标池。',
                    'Your associate major name or MOE code appears explicitly in the university catalog—highest certainty.',
                  )}
                </p>
              </article>
              <article className="space-y-1 md:px-5">
                <p className="text-xs font-semibold text-[var(--c-accent)]">02 / {t('所属大类覆盖', 'Category Coverage')}</p>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    '简章写明“电子信息大类”“计算机类”等大类范围时，系统按教育部 2021 高职目录自动展开，网报前仍建议核对简章原文。',
                    'Automatically expanded from MOE 2021 vocational classes when a guide permits an entire discipline—verify exact wording before applying.',
                  )}
                </p>
              </article>
              <article className="space-y-1 md:pl-5">
                <p className="text-xs font-semibold text-[var(--c-amber)]">03 / {t('不限专业计划', 'Open to All Majors')}</p>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    `2026 年全省 ${stats.activeSchools} 校（公办 ${stats.publicSchools} / 民办 ${stats.privateSchools}，总计划 ${fmt(stats.planTotal)} 人）中，部分文管经贸类专业对所有专科开放，适合跨考或兜底备选。`,
                    `Across ${stats.activeSchools} active 2026 schools (${fmt(stats.planTotal)} seats), selected open-major programs accept any associate background.`,
                  )}
                </p>
              </article>
            </div>
          </section>

          {/* 热门专科直达 */}
          <section aria-labelledby="eligible-popular-title" className="space-y-3 border-t border-[var(--c-border)] pt-5">
            <div className="section-head">
              <h2 id="eligible-popular-title" className="text-sm font-semibold text-[var(--c-fg)]">
                {t('热门高职专科一键查可报', 'Quick Lookup by Popular Associate Major')}
              </h2>
              <ActionLink href="/analysis" className="text-xs">{t('去择校分析对比梯度', 'Compare in Analysis')}</ActionLink>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {POPULAR_JUNIOR_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1.5">
                  <h3 className="text-xs font-medium text-[var(--c-muted-fg)]">{t(grp.group, grp.groupEn)}</h3>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {grp.items.map((name) => (
                      <a
                        key={name}
                        href={withBase(`/eligible/?major=${encodeURIComponent(name)}`)}
                        className="rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] px-2.5 py-1 text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)]/45 hover:text-[var(--c-accent)]"
                      >
                        {trJuniorMajor(name)}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 热门本科专业档案直达 */}
          {topMajors.length > 0 && (
            <section aria-labelledby="eligible-top-majors-title" className="space-y-2.5 border-t border-[var(--c-border)] pt-5">
              <div className="section-head">
                <h2 id="eligible-top-majors-title" className="text-sm font-semibold text-[var(--c-fg)]">
                  {t(`${stats.latestYear} 招生规模居前本科专业`, `Top Recruiting Bachelor Majors (${stats.latestYear})`)}
                </h2>
                <ActionLink href="/majors" className="text-xs">{t(`全部 ${stats.majorsCount} 个本科专业`, `All ${stats.majorsCount} Majors`)}</ActionLink>
              </div>
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                {topMajors.map((m) => (
                  <Link
                    key={m.id}
                    href={`/majors/${m.id}`}
                    className="group flex items-baseline justify-between gap-2 py-1 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--c-fg-sub)] transition-colors group-hover:text-[var(--c-accent)]">
                      {trMajor(m.name)}
                    </span>
                    <span className="tnum shrink-0 text-[var(--c-muted-fg)]">
                      {t(`${m.latestSchoolCount} 校 · ${fmt(m.latestPlan)} 人`, `${m.latestSchoolCount} · ${fmt(m.latestPlan)}`)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </details>

      {/* 可见折叠 FAQ（与 FAQPage JSON-LD 一致） */}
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
    <div className="mt-6 space-y-6 border-t border-[var(--c-border)] pt-6 sm:mt-8 sm:pt-8">
      <details className="group border-b border-[var(--c-border)] pb-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-sm font-semibold text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-fg)] [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span>{t('择校诊断方法论与高频专科直达', 'Selection Methodology & Quick Diagnostics')}</span>
            <span className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
              {t(
                `${latest?.year ?? 2026} 全省公办占比 ${latest?.publicSharePct ?? '—'}% · 补录 ${fmt(latest?.suppPlan)} 人`,
                `${latest?.year ?? 2026} Public share ${latest?.publicSharePct ?? '—'}% · Clearing ${fmt(latest?.suppPlan)}`,
              )}
            </span>
          </span>
          <ChevronDown
            size={16}
            strokeWidth={1.85}
            aria-hidden
            className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-open:rotate-180"
          />
        </summary>

        <div className="mt-5 space-y-6">
          {/* 四维诊断框架（无白卡，细分隔） */}
          <section aria-labelledby="analysis-framework-title" className="space-y-3">
            <div className="section-head">
              <h2 id="analysis-framework-title" className="text-sm font-semibold text-[var(--c-fg)]">
                {t(`${latest?.year ?? 2026} 湖北专升本四维择校框架`, `${latest?.year ?? 2026} 4-Dimension Selection Framework`)}
              </h2>
              <ActionLink href="/trends" className="text-xs">{t('查看 11 年完整趋势', '11-Yr Trends')}</ActionLink>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <article className="space-y-1">
                <h3 className="text-xs font-semibold text-[var(--c-accent)]">{t('01 / 公办供给评估', '01 / Public Supply')}</h3>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    `${latest?.year ?? 2026} 年全省 ${latest?.schoolsTotal ?? 48} 校计划 ${fmt(latest?.planTotal)} 人（网报 ${fmt(latest?.applicantsTotal)} 人），对照公办参考率 ${latest?.admitRatePublic ?? '—'}% 与民办 ${latest?.admitRatePrivate ?? '—'}% 评估赛道难易度。`,
                    `Benchmark your track against the province's ${latest?.admitRatePublic ?? '—'}% public vs ${latest?.admitRatePrivate ?? '—'}% private reference rates.`,
                  )}
                </p>
              </article>

              <article className="space-y-1">
                <h3 className="text-xs font-semibold text-[var(--c-emerald)]">{t('02 / 同考专业课聚类', '02 / Shared Exams')}</h3>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    '按高频专业课锁定 2—3 所同考冲稳保梯队，3 月网报公示实时人数后可低成本动态切换志愿。',
                    'Group schools by shared major exams to build a flexible reach/target/safety ladder before March registration.',
                  )}
                </p>
              </article>

              <article className="space-y-1">
                <h3 className="text-xs font-semibold text-[var(--c-amber)]">{t('03 / 英语权重与控线', '03 / English Weight')}</h3>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    `各校总分 200—400 分不等，英语统一 100 分且执行双单科 ≥ 30% 控线；补录（${fmt(latest?.suppPlan)} 人）仅按英语单科排序。`,
                    'Total scores vary from 200 to 400 with unified 100-pt English and dual 30% floors; clearing rounds rank strictly by English.',
                  )}
                </p>
              </article>

              <article className="space-y-1">
                <h3 className="text-xs font-semibold text-[var(--c-danger)]">{t('04 / 异动与避坑扫描', '04 / Volatility Radar')}</h3>
                <p className="text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)]">
                  {t(
                    '自动识别近两年大幅扩缩招、停招及专业课/参考教材变动记录，同时标出民办低竞争补录余量。',
                    'Flags YoY quota swings, discontinued programs, and exam or textbook changes alongside low-competition backup seats.',
                  )}
                </p>
              </article>
            </div>
          </section>

          {/* 高频专科直达 */}
          <section aria-labelledby="analysis-quick-title" className="space-y-2.5 border-t border-[var(--c-border)] pt-5">
            <div className="section-head">
              <h2 id="analysis-quick-title" className="text-sm font-semibold text-[var(--c-fg)]">
                {t('高频专科赛道诊断直达', 'Quick Track Diagnostics')}
              </h2>
              <ActionLink href="/eligible" className="text-xs">{t('按专科查全部可报清单', 'Open Eligibility')}</ActionLink>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {ANALYSIS_QUICK_JUNIORS.map((name) => (
                <a
                  key={name}
                  href={withBase(`/analysis/?major=${encodeURIComponent(name)}`)}
                  className="rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] px-2.5 py-1 text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)]/45 hover:text-[var(--c-accent)]"
                >
                  {trJuniorMajor(name)}
                </a>
              ))}
            </div>
          </section>
        </div>
      </details>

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
