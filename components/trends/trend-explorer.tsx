'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { ActionLink, ExternalActionLink } from '@/components/ui/action-link';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { CollapsibleGroup, CollapsibleItem } from '@/components/ui/collapsible';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { EditorialTabs } from '@/components/ui/editorial-tabs';
import { Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { SchoolTypeTag } from '@/components/zsb/plan-badges';
import {
  loadPlans,
  loadVocationalIndex,
  type AnnualRow,
  type PublishedMinScoreRow,
  type SchoolLineRow,
  type SiteInsights,
  type TransitionRow,
} from '@/lib/zsb/data';
import { buildTrackHistorySeries } from '@/lib/zsb/analysis';
import { POLICY_2026_EN, useI18n } from '@/lib/i18n';
import { useUrlParams } from '@/lib/use-url-params';
import { getPolicyMarkLines, buildGuidanceMetrics, getRateTextClass } from '@/lib/zsb/metrics';
import { buildItems, type PlanRow } from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import type { VocationalIndex } from '@/lib/zsb/vocational';
import { SimpleChart } from '@/components/ui/simple-chart';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';

export function TrendExplorer({
  rows,
  transitions,
  insights,
}: {
  rows: AnnualRow[];
  transitions: TransitionRow[];
  insights: SiteInsights;
}) {
  const {
    t,
    fmt,
    locale,
    isEn,
    trCategory,
    trGuidanceItem,
    trSchool,
    trRawSchool,
    trMajor,
    trJuniorMajor,
    trTotalScore,
    trSingleCourseLine,
    trEvent,
    trPolicyNode,
  } = useI18n();
  const { ready: prefsReady, prefs } = useZsbPrefs();
  const { params: urlParams, update: updateUrl } = useUrlParams({ tab: 'charts' });
  const VALID_TABS = ['charts', 'scores2026', 'policy2026', 'transitions', 'archive'] as const;
  const sectionTab = VALID_TABS.includes(urlParams.tab as (typeof VALID_TABS)[number]) ? urlParams.tab : 'charts';
  const setSectionTab = (next: string) => {
    updateUrl({ tab: next === 'charts' ? '' : next });
  };
  const [chartTab, setChartTab] = useState('scale');
  const [trackTrendMode, setTrackTrendMode] = useState<'cs' | 'mine'>('cs');
  const [eventFilter, setEventFilter] = useState('all');
  const [lineTypeFilter, setLineTypeFilter] = useState('all');
  const [lineQuery, setLineQuery] = useState('');

  const [plans26, setPlans26] = useState<PlanRow[] | null>(null);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [loadingMine, setLoadingMine] = useState(false);

  const juniorMajor = prefs.juniorMajor.trim();

  useEffect(() => {
    if (prefsReady && juniorMajor.length >= 2) {
      setTrackTrendMode('mine');
    }
  }, [prefsReady, juniorMajor]);

  useEffect(() => {
    if (trackTrendMode !== 'mine' || juniorMajor.length < 2 || plans26 !== null) return;
    let alive = true;
    setLoadingMine(true);
    Promise.all([loadPlans([2026]), loadVocationalIndex()])
      .then(([p26, idx]) => {
        if (!alive) return;
        setPlans26(p26);
        setVocIndex(idx);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadingMine(false);
      });
    return () => {
      alive = false;
    };
  }, [trackTrendMode, juniorMajor, plans26]);

  const latest = rows[rows.length - 1];
  const suppRows = useMemo(() => rows.filter((r) => r.year >= 2022), [rows]);
  const rateRows = useMemo(() => rows.filter((r) => r.year >= 2020), [rows]);
  const guidanceMetrics = useMemo(() => buildGuidanceMetrics(latest, locale), [latest, locale]);

  const myTrackSeries = useMemo(() => {
    if (!plans26 || juniorMajor.length < 2) return [];
    const items = buildItems(plans26, 2026, 'regular', juniorMajor, vocIndex).filter(
      (i) => i.match && i.match !== 'no',
    );
    return buildTrackHistorySeries(items, rows);
  }, [plans26, juniorMajor, vocIndex, rows]);

  const publishedMinScores = insights.scores2026?.publishedMinScores ?? [];
  const schoolLines = insights.scores2026?.schoolLines ?? [];
  const filteredSchoolLines = useMemo(() => {
    const q = lineQuery.trim().toLowerCase();
    return schoolLines.filter((s) => {
      if (lineTypeFilter !== 'all' && s.type !== lineTypeFilter) return false;
      if (
        q &&
        !s.school.toLowerCase().includes(q) &&
        !trSchool(s.school).toLowerCase().includes(q) &&
        !(s.location ?? '').toLowerCase().includes(q) &&
        !s.singleCourseLine.toLowerCase().includes(q) &&
        !trSingleCourseLine(s.singleCourseLine).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [schoolLines, lineTypeFilter, lineQuery, trSchool, trSingleCourseLine]);

  const filteredTransitions = useMemo(
    () => (eventFilter === 'all' ? transitions : transitions.filter((item) => item.event === eventFilter)),
    [transitions, eventFilter],
  );

  const eventCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const item of transitions) m[item.event] = (m[item.event] ?? 0) + 1;
    return m;
  }, [transitions]);

  const annualColumns: DataTableColumn<AnnualRow>[] = [
    { title: t('年份', 'Year'), dataIndex: 'year', key: 'year', fixed: 'left', width: 72, render: (y: number) => <strong className="tnum font-semibold">{y}</strong> },
    {
      title: t('院校(公/民)', 'Schools (Pub/Pri)'),
      key: 'schools',
      align: 'right',
      render: (_: unknown, r: AnnualRow) => <span className="tnum">{fmt(r.schoolsTotal)} ({fmt(r.publicSchools)}/{fmt(r.privateSchools)})</span>,
    },
    { title: t('计划总数', 'Total Quota'), dataIndex: 'planTotal', key: 'planTotal', align: 'right', render: (v) => <strong className="tnum font-semibold">{fmt(v)}</strong> },
    { title: t('公办普通', 'Public Reg'), dataIndex: 'planRegularPublic', key: 'pub', align: 'right', render: (v) => <span className="tnum text-[var(--c-emerald)]">{fmt(v)}</span> },
    { title: t('民办普通', 'Private Reg'), dataIndex: 'planRegularPrivate', key: 'pri', align: 'right', render: (v) => <span className="tnum">{fmt(v)}</span> },
    { title: t('公办占比', 'Pub Share'), dataIndex: 'publicSharePct', key: 'share', align: 'right', render: (v) => <span className="tnum">{v != null ? `${v}%` : '—'}</span> },
    { title: t('报名人数', 'Applicants'), dataIndex: 'applicantsTotal', key: 'app', align: 'right', render: (v) => <span className="tnum">{fmt(v)}</span> },
    {
      title: t('公办/民办率', 'Pub/Pri Rate'),
      key: 'rate',
      align: 'right',
      render: (_: unknown, r: AnnualRow) => (
        <span className="tnum">
          {r.admitRatePublic != null || r.admitRatePrivate != null ? `${r.admitRatePublic ?? '—'}% / ${r.admitRatePrivate ?? '—'}%` : '—'}
        </span>
      ),
    },
    { title: t('补录计划', 'Clearing'), dataIndex: 'suppPlan', key: 'supp', align: 'right', render: (v) => <span className="tnum text-[var(--c-amber)]">{fmt(v)}</span> },
  ];

  const minScoreColumns: DataTableColumn<PublishedMinScoreRow>[] = [
    {
      title: t('本科专业', 'Bachelor Major'),
      dataIndex: 'major',
      key: 'major',
      fixed: 'left',
      width: 210,
      render: (_: unknown, r: PublishedMinScoreRow) => (
        <div className="inline-flex max-w-[196px] items-center gap-2 lg:max-w-[230px]">
          <MajorCategoryBadge name={r.major} category={r.majorCategory} size="xs" />
          <Link href={`/majors/${r.majorId}`} className="truncate font-medium text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]">
            {trMajor(r.major)}
          </Link>
          {r.majorCategory && (
            <span className="hidden shrink-0 whitespace-nowrap text-xs text-[var(--c-muted-fg)] sm:inline">
              {trCategory(r.majorCategory)}
            </span>
          )}
        </div>
      ),
    },
    {
      title: t('普通最低分', 'Regular Min'),
      dataIndex: 'minScore',
      key: 'minScore',
      align: 'right',
      sorter: (a, b) => (a?.minScore ?? 0) - (b?.minScore ?? 0),
      render: (_: unknown, r: PublishedMinScoreRow) => (
        <span className="tnum font-semibold text-[var(--c-emerald)]">
          {r.minScore}{r.totalScore ? <span className="font-normal text-[var(--c-muted-fg)]">/{r.totalScore}</span> : null}
        </span>
      ),
    },
    { title: t('同分末位英语', 'Tiebreak Eng'), dataIndex: 'minEnglish', key: 'eng', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    { title: t('对应专业课', 'Major Exam'), dataIndex: 'minMajorCourse', key: 'maj', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    {
      title: t('专项最低分', 'Special Min'),
      dataIndex: 'specialMinScore',
      key: 'spec',
      align: 'right',
      sorter: (a, b) => (a?.specialMinScore ?? 0) - (b?.specialMinScore ?? 0),
      render: (v) => <span className="tnum font-semibold text-[var(--c-amber)]">{v ?? '—'}</span>,
    },
    { title: t('退役最低分', 'Vet Min'), dataIndex: 'veteranMinScore', key: 'vet', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    {
      title: t('普通计划/报名', 'Quota / Apps'),
      key: 'pa',
      align: 'right',
      render: (_: unknown, r: PublishedMinScoreRow) => <span className="tnum">{fmt(r.planRegular)} / {fmt(r.applicants)}</span>,
    },
    {
      title: t('计划/报名', 'Ratio'),
      dataIndex: 'planRatePct',
      key: 'rate',
      align: 'right',
      sorter: (a, b) => (a?.planRatePct ?? 0) - (b?.planRatePct ?? 0),
      render: (v) => <span className={cn('tnum font-semibold', getRateTextClass(v))}>{v != null ? `${v}%` : '—'}</span>,
    },
  ];

  const schoolLineColumns: DataTableColumn<SchoolLineRow>[] = [
    {
      title: t('招生高校', 'University'),
      dataIndex: 'school',
      key: 'school',
      fixed: 'left',
      width: 196,
      render: (_: unknown, s: SchoolLineRow) => (
        <Link href={`/schools/${s.schoolId}`} className="inline-flex max-w-[180px] items-center gap-2 font-medium text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] lg:max-w-[220px]">
          <SchoolEmblem schoolId={s.schoolId} badge={s.badge} name={s.school} type={s.type} size="xs" />
          <span className="truncate">{trSchool(s.school)}</span>
          <SchoolTypeTag type={s.type} className="hidden shrink-0 sm:inline-flex" />
        </Link>
      ),
    },
    { title: t('卷面总分', 'Full Score'), dataIndex: 'totalScoreText', key: 'total', width: 112, render: (v: string) => <span className="tnum whitespace-nowrap text-sm text-[var(--c-fg-sub)]">{trTotalScore(v)}</span> },
    { title: t('2026 单科最低控制线', '2026 Single-Subject Floor'), dataIndex: 'singleCourseLine', key: 'line', width: 220, render: (v: string) => <span className="text-sm text-[var(--c-fg)]">{trSingleCourseLine(v)}</span> },
    {
      title: t('总分录取线', 'Total Cutoff'),
      key: 'minRange',
      align: 'right',
      width: 136,
      render: (_: unknown, s: SchoolLineRow) =>
        s.minScoreRange ? (
          <span className="tnum inline-flex items-center rounded-sm bg-[var(--c-emerald-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-emerald)]">
            {s.minScoreRange[0]}—{s.minScoreRange[1]}{t(' 分', '')}
          </span>
        ) : (
          <span className="text-sm text-[var(--c-muted-fg)]">{t('仅单科线', 'Floor only')}</span>
        ),
    },
    {
      title: t('来源', 'Source'),
      key: 'src',
      align: 'right',
      width: 80,
      render: (_: unknown, s: SchoolLineRow) =>
        s.sourceUrl ? (
          <ExternalActionLink href={s.sourceUrl}>{t('公告', 'Notice')}</ExternalActionLink>
        ) : '—',
    },
  ];

  const myLatestPoint = myTrackSeries[myTrackSeries.length - 1];

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* 顶栏页签：原生水平滚动细线栏，移动端全项可点不回弹 */}
      <EditorialTabs
        activeKey={sectionTab}
        onChange={setSectionTab}
        ariaLabel={t('政策与趋势板块切换', 'Trends & Policy Sections')}
        extra={
          <span className="tnum hidden text-xs text-[var(--c-muted-fg)] sm:inline">
            {t('2016—2026（更新至 2026-11）', '2016–2026 (Updated 2026-11)')}
          </span>
        }
        items={[
          { key: 'charts', label: t('招生与竞争走势', 'Quota & Competition') },
          { key: 'scores2026', label: t('2026分数线与控线', '2026 Cutoffs & Floors') },
          { key: 'policy2026', label: t('2026细则与2027研判', '2026 Rules & 2027 Outlook') },
          { key: 'transitions', label: t(`院校变迁 (${transitions.length})`, `Transitions (${transitions.length})`) },
          { key: 'archive', label: t('历年省厅文件 (11年)', '11-Yr Official Archive') },
        ]}
      />

      <div>
        {sectionTab === 'charts' && (
          <div className="soft-fade space-y-7 sm:space-y-9">
            {/* 1. 核心走势图 */}
            <section aria-labelledby="trend-main-chart-title" className="space-y-3.5 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--c-border)] pb-2 sm:gap-3 sm:pb-3">
                <h2 id="trend-main-chart-title" className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold text-[var(--c-fg)] sm:text-lg">
                  <span>{t('湖北省普通专升本历年核心走势', 'Hubei Transfer Exam Historical Trends')}</span>
                  <span className="tnum text-xs font-medium text-[var(--c-muted-fg)] sm:text-sm">2016—2026</span>
                </h2>
                {/* 移动端 2×2 紧凑模式切换，四项完整展示不截断 */}
                <div className="grid w-full grid-cols-2 gap-1.5 sm:hidden" role="tablist" aria-label={t('图表视图切换', 'Chart mode')}>
                  {[
                    { value: 'scale', label: t('计划 vs 报名', 'Quota vs Apps') },
                    { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
                    { value: 'rate', label: t('公民办录取率', 'Admit Rates') },
                    { value: 'supp', label: t('补录走势', 'Clearing') },
                  ].map((opt) => {
                    const active = chartTab === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setChartTab(opt.value)}
                        className={cn(
                          'min-h-[32px] cursor-pointer rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors',
                          active
                            ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                            : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg-sub)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <div className="hidden sm:block">
                  <Segmented
                    size="small"
                    value={chartTab}
                    onChange={(v) => setChartTab(String(v))}
                    options={[
                      { value: 'scale', label: t('计划 vs 报名', 'Quota vs Apps') },
                      { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
                      { value: 'rate', label: t('公民办录取率', 'Admit Rates') },
                      { value: 'supp', label: t('补录走势', 'Clearing') },
                    ]}
                  />
                </div>
              </div>

              <div className="civic-card space-y-3 p-4 sm:space-y-3.5 sm:p-5">
                <p className="max-w-[72ch] text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
                  {chartTab === 'scale' && t(
                    '计划总量由 2016 年 6,790 人增至 2026 年 52,043 人；网报人数在 2023 年见顶 9.82 万后连续三年回落至 7.50 万。',
                    'Total quota grew from 6,790 (2016) to 52,043 (2026); applicants peaked at 98.2k in 2023 and eased for three consecutive years to 75.0k.',
                  )}
                  {chartTab === 'split' && t(
                    '公办普通计划由 2021 年 16,034 人缩至 2026 年 8,704 人（-45.7%），公办占比跌至 19.3%，民办承担 80.7%。',
                    'Public regular seats contracted from 16,034 (2021) to 8,704 (2026, -45.7%), dropping to a 19.3% share while private schools supply 80.7%.',
                  )}
                  {chartTab === 'rate' && t(
                    '总量计划/报名比虽回升至 65%–69%，但 2026 年公办普通仅 32.4%，民办达 86.1%，公民办高度分化。',
                    'Overall ratio rebounded to 65%–69%, yet 2026 public regular rate stayed at 32.4% vs. 86.1% for private—showing sharp divergence.',
                  )}
                  {chartTab === 'supp' && t(
                    '2026 年首设双单科 30% 控制线后，首轮未完成计划大幅增加，普通补录计划跃升至 4,925 人（民办占九成）。',
                    'After introducing the dual 30% single-subject floor in 2026, unfilled first-round seats surged to 4,925 clearing spots (~90% private).',
                  )}
                </p>

                <SimpleChart
                  height={320}
                  unit={chartTab === 'rate' ? '%' : '人'}
                  rightUnit={chartTab === 'split' || chartTab === 'supp' ? '%' : undefined}
                  markLines={getPolicyMarkLines(locale)}
                  xData={
                    chartTab === 'rate'
                      ? rateRows.map((r) => r.year)
                      : chartTab === 'supp'
                        ? suppRows.map((r) => r.year)
                        : rows.map((r) => r.year)
                  }
                  series={
                    chartTab === 'scale'
                      ? [
                          { name: t('招生总计划', 'Total Quota'), data: rows.map((r) => r.planTotal), color: '#2b4eff' },
                          { name: t('报名总人数', 'Applicants'), data: rows.map((r) => r.applicantsTotal), color: '#0e0f11' },
                        ]
                      : chartTab === 'split'
                        ? [
                            { name: t('公办普通计划', 'Public Regular'), data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 's', color: '#2b4eff' },
                            { name: t('民办普通计划', 'Private Regular'), data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 's', color: '#9fb3d1' },
                            { name: t('公办占比', 'Public Share'), data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0e0f11' },
                          ]
                        : chartTab === 'rate'
                          ? [
                              { name: t('公办参考录取率', 'Public Rate'), data: rateRows.map((r) => r.admitRatePublic), color: '#2b4eff', unit: '%' },
                              { name: t('民办参考录取率', 'Private Rate'), data: rateRows.map((r) => r.admitRatePrivate), color: '#0e0f11', unit: '%' },
                            ]
                          : [
                              { name: t('补录计划数', 'Clearing Quota'), data: suppRows.map((r) => r.suppPlan), type: 'bar', color: '#2b4eff' },
                              { name: t('补录计划/报名比', 'Clearing Ratio'), data: suppRows.map((r) => r.suppRate), type: 'line', yAxisIndex: 1, unit: '%', color: '#0e0f11' },
                            ]
                  }
                />
              </div>
            </section>

            {/* 2. 年度核心指标表 */}
            <section aria-labelledby="trend-annual-table-title" className="space-y-4">
              <div className="border-b border-[var(--c-border)] pb-2.5">
                <h2 id="trend-annual-table-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('2016—2026 年度核心指标一览表', '2016–2026 Annual Metrics Table')}
                </h2>
              </div>

              <div className="civic-card overflow-hidden">
                <div className="hidden md:block">
                  <DataTable<AnnualRow>
                    flush
                    rowKey="year"
                    columns={annualColumns}
                    dataSource={rows.slice().reverse()}
                  />
                </div>
                <ul className="divide-y divide-[var(--c-border)] md:hidden">
                  {rows.slice().reverse().map((r) => (
                    <li key={r.year} className="tnum space-y-2.5 px-4 py-3.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-semibold text-[var(--c-fg)]">{r.year}{t(' 年', '')}</span>
                        <span className="text-xs text-[var(--c-muted-fg)]">
                          {t(`${fmt(r.schoolsTotal)} 校（公办 ${fmt(r.publicSchools)} / 民办 ${fmt(r.privateSchools)}）`, `${fmt(r.schoolsTotal)} schools (${fmt(r.publicSchools)}/${fmt(r.privateSchools)})`)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-bg)] py-2 text-center">
                        <div className="px-2">
                          <p className="text-xs text-[var(--c-muted-fg)]">{t('总计划', 'Quota')}</p>
                          <p className="mt-0.5 font-semibold text-[var(--c-fg)]">{fmt(r.planTotal)}</p>
                        </div>
                        <div className="px-2">
                          <p className="text-xs text-[var(--c-muted-fg)]">{t('报名', 'Apps')}</p>
                          <p className="mt-0.5 font-semibold text-[var(--c-fg)]">{fmt(r.applicantsTotal)}</p>
                        </div>
                        <div className="px-2">
                          <p className="text-xs text-[var(--c-muted-fg)]">{t('公办占比', 'Pub %')}</p>
                          <p className="mt-0.5 font-semibold text-[var(--c-emerald)]">
                            {r.publicSharePct != null ? `${r.publicSharePct}%` : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--c-fg-sub)]">
                        <span>
                          {t('公/民率：', 'Pub/Pri: ')}
                          {r.admitRatePublic != null || r.admitRatePrivate != null
                            ? `${r.admitRatePublic ?? '—'}% / ${r.admitRatePrivate ?? '—'}%`
                            : '—'}
                        </span>
                        {r.suppPlan != null && (
                          <span className="font-medium text-[var(--c-amber)]">
                            {t(`补录 ${fmt(r.suppPlan)} 人`, `Clearing ${fmt(r.suppPlan)}`)}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* 3. 个人/计算机赛道趋势 */}
            <section aria-labelledby="trend-track-title" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-border)] pb-3">
                <h2 id="trend-track-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {trackTrendMode === 'mine' && juniorMajor.length >= 2
                    ? t(`我的专科赛道历年趋势（${juniorMajor}）`, `My Associate Major Trend (${trJuniorMajor(juniorMajor)})`)
                    : t('第一大专业赛道：计算机类十年计划趋势', 'Largest Track: Computer Science 10-Year Trend')}
                </h2>
                <div className="scroll-x-thin max-w-full">
                  <Segmented<'cs' | 'mine'>
                    size="small"
                    value={trackTrendMode}
                    onChange={setTrackTrendMode}
                    options={[
                      {
                        value: 'mine',
                        label: juniorMajor.length >= 2 ? t(`我的专科（${juniorMajor}）`, `My Track (${trJuniorMajor(juniorMajor)})`) : t('我的专科赛道', 'My Track'),
                      },
                      { value: 'cs', label: t('计算机类趋势', 'CS Track') },
                    ]}
                  />
                </div>
              </div>

              {trackTrendMode === 'cs' ? (
                <div className="civic-card space-y-3 p-4 sm:p-5">
                  <p className="text-sm text-[var(--c-fg-sub)] sm:text-base">
                    {t(
                      '涵盖计算机科学与技术、软件工程、网络工程、物联网、大数据、人工智能等热门专业。',
                      'Covers Computer Science, Software Engineering, Network Engineering, IoT, Big Data, AI, and related programs.',
                    )}
                  </p>
                  <SimpleChart
                    height={260}
                    unit="人"
                    rightUnit="%"
                    markLines={getPolicyMarkLines(locale)}
                    xData={insights.csTrend.map((c) => c.year)}
                    series={[
                      { name: t('计算机类普通计划', 'CS Regular Quota'), data: insights.csTrend.map((c) => c.planRegular), type: 'bar', color: '#2b4eff' },
                      { name: t('占全省普通计划比', 'Share of Province'), data: insights.csTrend.map((c) => c.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0e0f11' },
                    ]}
                  />
                </div>
              ) : juniorMajor.length < 2 ? (
                <Banner
                  type="info"
                  title={t('尚未设置你的专科专业', 'No associate major selected yet')}
                  description={
                    <div className="space-y-2.5">
                      <p>
                        {t(
                          '在「查可报」或「择校分析」选择专科专业后，这里会自动联动展示对口赛道的历年公/民办计划演变。',
                          'Pick your associate major in Eligibility or Analysis to unlock your personalized multi-year public/private quota trend here.',
                        )}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link href="/analysis"><Button variant="navy" size="small">{t('去择校分析', 'Open Analysis')}</Button></Link>
                        <Link href="/eligible"><Button variant="secondary" size="small">{t('去查可报', 'Check Eligibility')}</Button></Link>
                      </div>
                    </div>
                  }
                />
              ) : loadingMine ? (
                <div className="civic-card p-5"><Skeleton rows={4} /></div>
              ) : (
                <div className="civic-card space-y-3 p-4 sm:p-5">
                  <div className="tnum flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--c-fg-sub)]">
                    <span>
                      {t('基于 2026 可报院校专业组合回溯', 'Backtested from your 2026 eligible school-major combinations')}
                      {myLatestPoint
                        ? t(
                            `：2026 普通计划 ${fmt(myLatestPoint.totalPlan)} 人（公办 ${fmt(myLatestPoint.publicPlan)} / 民办 ${fmt(myLatestPoint.privatePlan)}）`,
                            `: 2026 Regular ${fmt(myLatestPoint.totalPlan)} (Pub ${fmt(myLatestPoint.publicPlan)} / Pri ${fmt(myLatestPoint.privatePlan)})`,
                          )
                        : ''}
                    </span>
                    <ActionLink href={`/analysis/?major=${encodeURIComponent(juniorMajor)}`}>
                      {t('完整诊断', 'Full Diagnosis')}
                    </ActionLink>
                  </div>
                  <SimpleChart
                    height={260}
                    unit="人"
                    rightUnit="%"
                    markLines={getPolicyMarkLines(locale)}
                    xData={myTrackSeries.map((r) => r.year)}
                    series={[
                      { name: t('公办计划', 'Public Quota'), data: myTrackSeries.map((r) => r.publicPlan), type: 'bar', stack: 'mine', color: '#2b4eff' },
                      { name: t('民办计划', 'Private Quota'), data: myTrackSeries.map((r) => r.privatePlan), type: 'bar', stack: 'mine', color: '#9fb3d1' },
                      { name: t('占全省普通计划比', 'Share of Province'), data: myTrackSeries.map((r) => r.provinceSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0e0f11' },
                    ]}
                  />
                </div>
              )}
            </section>
          </div>
        )}

        {/* 其余 4 个纯文本/表格标签保持挂载并通过 CSS 显隐，确保静态 HTML 完整输出分数线、政策细则与院校变迁供检索收录 */}
        <div className={sectionTab === 'scores2026' ? 'soft-fade space-y-6 sm:space-y-8' : 'hidden'}>
            <Banner
              type="warning"
              title={t('2026 分数公布口径说明', '2026 Score Disclosure Scope')}
              description={t(
                '全省 48 所在招高校均公布了「单科最低控制线」（英语 ≥ 30 分，专业课 ≥ 卷面 30%）；其中仅湖北师范大学公布了完整分专业总分录取线（15 个专业），其余 47 校拟录取名单不含成绩。',
                'All 48 active universities published single-subject floors (English ≥ 30 pts, major exam ≥ 30% of full score). Only Hubei Normal University released full program total cutoffs (15 majors).',
              )}
            />

            {publishedMinScores.length > 0 && (
              <section aria-labelledby="trend-hbnu-scores-title" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--c-border)] pb-2 sm:pb-2.5">
                  <h2 id="trend-hbnu-scores-title" className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
                    {t(
                      `2026 分专业录取分数线（湖北师范大学 · ${publishedMinScores.length} 专业）`,
                      `2026 Program Score Cutoffs (Hubei Normal Univ. · ${publishedMinScores.length})`,
                    )}
                  </h2>
                  {publishedMinScores[0]?.sourceUrl && (
                    <ExternalActionLink href={publishedMinScores[0].sourceUrl}>
                      {t('公告原文', 'Official Notice')}
                    </ExternalActionLink>
                  )}
                </div>

                <div className="civic-card overflow-hidden">
                  <div className="border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-2.5 sm:px-5">
                    <RateLegend />
                  </div>
                  <div className="hidden md:block">
                    <DataTable<PublishedMinScoreRow>
                      flush
                      rowKey={(r) => `${r?.schoolId ?? ''}-${r?.majorId ?? ''}`}
                      columns={minScoreColumns}
                      dataSource={publishedMinScores}
                    />
                  </div>
                  <ul className="divide-y divide-[var(--c-border)] md:hidden">
                    {publishedMinScores.map((r) => (
                      <li key={`${r.schoolId}-${r.majorId}`} className="tnum space-y-2 px-4 py-3.5 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/majors/${r.majorId}`}
                            className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                          >
                            <MajorCategoryBadge name={r.major} category={r.majorCategory} size="xs" />
                            <span className="truncate">{trMajor(r.major)}</span>
                          </Link>
                          {r.planRatePct != null && (
                            <span className={cn('shrink-0 font-semibold', getRateTextClass(r.planRatePct))}>
                              {r.planRatePct}%
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-bg)] py-2 text-center">
                          <div className="px-2">
                            <p className="text-xs text-[var(--c-muted-fg)]">{t('普通最低分', 'Min Score')}</p>
                            <p className="mt-0.5 font-semibold text-[var(--c-emerald)]">
                              {r.minScore}{r.totalScore ? `/${r.totalScore}` : ''}
                            </p>
                          </div>
                          <div className="px-2">
                            <p className="text-xs text-[var(--c-muted-fg)]">{t('末位英语', 'Tiebreak Eng')}</p>
                            <p className="mt-0.5 font-semibold text-[var(--c-fg)]">{r.minEnglish ?? '—'}</p>
                          </div>
                          <div className="px-2">
                            <p className="text-xs text-[var(--c-muted-fg)]">{t('专项最低分', 'Special Min')}</p>
                            <p className="mt-0.5 font-semibold text-[var(--c-amber)]">{r.specialMinScore ?? '—'}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                          <span>{t('计划/报名：', 'Quota/Apps: ')}{fmt(r.planRegular)} / {fmt(r.applicants)}</span>
                          {r.veteranMinScore != null && <span>{t('退役最低分：', 'Vet: ')}{r.veteranMinScore}</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <section aria-labelledby="trend-school-lines-title" className="space-y-3">
              <div className="border-b border-[var(--c-border)] pb-2.5">
                <h2 id="trend-school-lines-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t(
                    `2026 全省 ${schoolLines.length} 校单科最低控制线速查（当前 ${filteredSchoolLines.length} 所）`,
                    `2026 Single-Subject Minimum Floors (${filteredSchoolLines.length} / ${schoolLines.length} schools)`,
                  )}
                </h2>
              </div>

              <div className="civic-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-3">
                  <div className="w-full sm:w-auto">
                    <Segmented
                      size="small"
                      value={lineTypeFilter}
                      onChange={(v) => setLineTypeFilter(String(v))}
                      mobileBlock
                      options={[
                        { value: 'all', label: t(`全部 (${schoolLines.length})`, `All (${schoolLines.length})`) },
                        { value: '公办', label: t(`公办 (${schoolLines.filter((s) => s.type === '公办').length})`, `Public (${schoolLines.filter((s) => s.type === '公办').length})`) },
                        { value: '民办', label: t(`民办 (${schoolLines.filter((s) => s.type !== '公办').length})`, `Private (${schoolLines.filter((s) => s.type !== '公办').length})`) },
                      ]}
                    />
                  </div>
                  <Input
                    size="small"
                    showClear
                    prefix={<Search size={14} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                    placeholder={t('搜高校、城市或控线', 'Search school, city, or floor')}
                    value={lineQuery}
                    onChange={(val) => setLineQuery(val)}
                    className="w-full sm:w-[220px]"
                  />
                </div>
                <div className="hidden md:block">
                  <DataTable<SchoolLineRow>
                    flush
                    rowKey="schoolId"
                    columns={schoolLineColumns}
                    dataSource={filteredSchoolLines}
                  />
                </div>
                <ul className="divide-y divide-[var(--c-border)] md:hidden">
                  {filteredSchoolLines.map((s) => (
                    <li key={s.schoolId} className="space-y-2 px-4 py-3.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/schools/${s.schoolId}`}
                          className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                        >
                          <SchoolEmblem schoolId={s.schoolId} badge={s.badge} name={s.school} type={s.type} size="xs" />
                          <span className="truncate">{trSchool(s.school)}</span>
                          <SchoolTypeTag type={s.type} />
                        </Link>
                        {s.sourceUrl && <ExternalActionLink href={s.sourceUrl}>{t('公告', 'Notice')}</ExternalActionLink>}
                      </div>
                      <p className="text-[var(--c-fg)]">{trSingleCourseLine(s.singleCourseLine)}</p>
                      <div className="tnum flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                        <span>{t('卷面总分：', 'Full: ')}{trTotalScore(s.totalScoreText)}</span>
                        {s.minScoreRange ? (
                          <span className="inline-flex items-center rounded-sm border border-[var(--c-emerald)]/50 px-1.5 py-0.5 font-semibold text-[var(--c-emerald)]">
                            {t('总分线 ', 'Min ')}{s.minScoreRange[0]}—{s.minScoreRange[1]}
                          </span>
                        ) : (
                          <span>{t('仅单科线', 'Floor only')}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
        </div>

        <div className={sectionTab === 'policy2026' ? 'soft-fade space-y-7 sm:space-y-9' : 'hidden'}>
            {/* 1. 2027 核心研判：现代圆角卡片网格 */}
            <section aria-labelledby="policy-guidance-title" className="space-y-4">
              <div className="border-b border-[var(--c-border)] pb-2.5">
                <h2 id="policy-guidance-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('2027 湖北专升本备考六大关键研判', 'Six Key Outlooks for 2027')}
                </h2>
              </div>
              <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {insights.guidance2027.map((g, idx) => {
                  const metric = guidanceMetrics[g.tag];
                  const localized = trGuidanceItem(g);
                  return (
                    <article key={g.title} className="civic-card p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--c-border)] pb-2.5 sm:pb-3">
                        <span className="tnum text-xl font-bold text-[var(--c-accent)]">{metric?.value ?? g.tag}</span>
                        <span className="tnum text-xs text-[var(--c-muted-fg)]">
                          {String(idx + 1).padStart(2, '0')} / {metric?.unit ?? g.tag}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-[var(--c-fg)] sm:mt-3.5">{localized.title}</h3>
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:mt-2 sm:text-base">{localized.body}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 2. 现行官方规则 */}
            {latest?.policy && (
              <section aria-labelledby="policy-rules-title" className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
                  <h2 id="policy-rules-title" className="text-lg font-semibold text-[var(--c-fg)]">
                    {t(
                      `${latest.year} 现行官方规则（${latest.docNumber ?? '省教育厅通知'}）`,
                      `${latest.year} Official Policy Rules (${latest.docNumber ?? 'Provincial Notice'})`,
                    )}
                  </h2>
                  {latest.docUrl && (
                    <ExternalActionLink href={latest.docUrl}>{t('省教育厅原文', 'Official Document')}</ExternalActionLink>
                  )}
                </div>

                <div className="civic-card grid grid-cols-2 divide-x divide-y divide-[var(--c-border)] overflow-hidden lg:grid-cols-4 lg:divide-y-0">
                  {[
                    { k: t('志愿规则', 'Choice Rule'), v: t('1 校 1 专业', '1 School × 1 Major'), sub: t('未过审可更正 1 次', '1 correction if rejected') },
                    { k: t('单科控线', 'Subject Floor'), v: t('双科 ≥ 30%', 'Dual ≥ 30%'), sub: t('英语 30 分 + 专业课 30%', 'English 30 + Major 30%') },
                    { k: t('题型约束', 'Exam Format'), v: t('无选择 / 判断', 'No MCQ / T-F'), sub: t('统考英语 + 校考专业课', 'Unified Eng + School Exam') },
                    { k: t('报名费用', 'Exam Fee'), v: t('80–130 元', '¥80–130'), sub: t('按报考类别核收', 'By candidate track') },
                  ].map((rule) => (
                    <StatTile key={rule.k} variant="plain" label={rule.k} value={rule.v} sub={rule.sub} />
                  ))}
                </div>

                <div className="civic-card overflow-hidden">
                  <CollapsibleGroup
                    defaultOpenKeys={['0', '1']}
                    keepMounted
                    items={[
                      { title: t('四类考生报考资格', 'Eligibility for 4 Candidate Tracks'), summary: t('普通 / 专项 / 退役士兵 / 技能大赛免试', 'Regular / Special / Veterans / Skills'), text: isEn ? POLICY_2026_EN.eligibility : latest.policy.eligibility },
                      { title: t('四类计划分配与调剂规则', 'Quota Allocation & Adjustment'), summary: t('专项未录可转普通，技能单列不调剂', 'Unmatched Special falls back to Regular'), text: isEn ? POLICY_2026_EN.categories : latest.policy.categories },
                      { title: t('网上报名、审核与志愿更正', 'Registration, Review & Correction'), summary: isEn ? 'zsb.e21.cn / Mar 2026' : (latest.regTime ?? 'zsb.e21.cn'), text: isEn ? POLICY_2026_EN.review : `${latest.regTime ?? ''}\n${latest.policy.review ?? ''}` },
                      { title: t('考试科目、分值与禁设题型', 'Subjects, Scoring & Format Bans'), summary: isEn ? 'English 100 + Major (No MCQ)' : (latest.examTime ?? '英语 100 分 + 专业课'), text: isEn ? POLICY_2026_EN.exams : `${latest.examTime ?? ''}\n${latest.examSubjects ?? ''}` },
                      { title: t('双单科控线、录取顺序与补录', 'Floors, Admission Order & Clearing'), summary: t('首轮未完成计划统一补录（按英语排序）', 'Clearing ranked by English score'), text: isEn ? POLICY_2026_EN.admission : latest.policy.admission },
                      { title: t('学制、毕业证、报名费与学费', 'Duration, Diploma, Fees & Tuition'), summary: t('全日制本科 2 年，标注专科起点', '2-year full-time bachelor'), text: isEn ? POLICY_2026_EN.feesAndStudy : `${latest.policy.durationYears ?? ''}\n${latest.policy.fee ?? ''}\n${latest.policy.tuitionAid ?? ''}` },
                    ]
                      .filter((item) => item.text && item.text.trim())
                      .map((item, idx) => ({
                        key: String(idx),
                        header: (
                          <div className="flex flex-1 items-center justify-between gap-3">
                            <span className="text-base font-semibold text-[var(--c-fg)]">{item.title}</span>
                            <span className="hidden truncate text-xs text-[var(--c-muted-fg)] sm:inline">{item.summary}</span>
                          </div>
                        ),
                        content: (
                          <p className="max-w-[72ch] whitespace-pre-line text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">
                            {item.text?.trim()}
                          </p>
                        ),
                      }))}
                  />
                </div>
              </section>
            )}

            {/* 3. 制度变革节点 */}
            <section aria-labelledby="policy-nodes-title" className="space-y-4">
              <div className="border-b border-[var(--c-border)] pb-2.5">
                <h2 id="policy-nodes-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('2020—2026 关键制度变革节点', '2020–2026 Policy Reform Milestones')}
                </h2>
              </div>
              <ol className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {insights.policyNodes.map((n) => {
                  const localized = trPolicyNode(n);
                  return (
                    <li key={n.year} className="civic-card p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tnum text-base font-semibold text-[var(--c-fg)]">{n.year}{t(' 年', '')}</span>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium leading-4',
                            n.direction === '放宽'
                              ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                              : n.direction === '收紧'
                                ? 'border-[var(--c-amber)]/50 text-[var(--c-amber)]'
                                : 'border-[var(--c-accent)]/50 text-[var(--c-accent)]',
                          )}
                        >
                          {localized.direction}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[var(--c-fg)]">{localized.title}</h3>
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">{localized.detail}</p>
                    </li>
                  );
                })}
              </ol>
            </section>
        </div>

        <section
          aria-labelledby="trend-transitions-title"
          className={sectionTab === 'transitions' ? 'soft-fade space-y-4' : 'hidden'}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-border)] pb-3">
              <h2 id="trend-transitions-title" className="text-lg font-semibold text-[var(--c-fg)]">
                {t('2016—2026 湖北专升本院校变迁记录', '2016–2026 University Transition Log')}
              </h2>
              <div className="scroll-x-thin max-w-full">
                <Segmented
                  size="small"
                  value={eventFilter}
                  onChange={(v) => setEventFilter(String(v))}
                  options={[
                    { value: 'all', label: t(`全部 (${transitions.length})`, `All (${transitions.length})`) },
                    { value: '停招', label: t(`停招 (${eventCounts['停招'] ?? 0})`, `Paused (${eventCounts['停招'] ?? 0})`) },
                    { value: '转设', label: t(`转设 (${eventCounts['转设'] ?? 0})`, `Converted (${eventCounts['转设'] ?? 0})`) },
                    { value: '更名', label: t(`更名 (${eventCounts['更名'] ?? 0})`, `Renamed (${eventCounts['更名'] ?? 0})`) },
                    { value: '升格', label: t(`升格 (${eventCounts['升格'] ?? 0})`, `Upgraded (${eventCounts['升格'] ?? 0})`) },
                    { value: '新增招生', label: t(`新增 (${eventCounts['新增招生'] ?? 0})`, `Added (${eventCounts['新增招生'] ?? 0})`) },
                  ]}
                />
              </div>
            </div>

            <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
              {filteredTransitions.map((tr) => (
                <li key={tr.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-5">
                  <div className="flex shrink-0 items-center gap-2.5 sm:w-[144px]">
                    <span className="tnum text-base font-semibold text-[var(--c-fg)]">{tr.year ?? '—'}{t(' 年', '')}</span>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium leading-4',
                        tr.event === '停招'
                          ? 'border-[var(--c-danger)]/50 text-[var(--c-danger)]'
                          : tr.event === '转设' || tr.event === '更名'
                            ? 'border-[var(--c-amber)]/50 text-[var(--c-amber)]'
                            : tr.event === '新增招生'
                              ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                              : 'border-[var(--c-accent)]/50 text-[var(--c-accent)]',
                      )}
                    >
                      {trEvent(tr.event)}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {tr.schoolId && (
                      <SchoolEmblem schoolId={tr.schoolId} badge={tr.schoolBadge} name={tr.school} size="sm" className="mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-[var(--c-fg)]">
                        {tr.schoolId ? (
                          <Link href={`/schools/${tr.schoolId}`} className="text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]">
                            {trRawSchool(tr.rawSchool)}
                          </Link>
                        ) : trRawSchool(tr.rawSchool)}
                      </h3>
                      <p className="mt-1.5 max-w-[70ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:text-base">{tr.detail}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
        </section>

        <section
          aria-labelledby="trend-archive-title"
          className={sectionTab === 'archive' ? 'soft-fade space-y-4' : 'hidden'}
        >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
              <h2 id="trend-archive-title" className="text-lg font-semibold text-[var(--c-fg)]">
                {t('湖北省教育厅 2016—2026 年度通知与招考要点', 'Hubei Dept. of Education Annual Notices (2016–2026)')}
              </h2>
              <span className="tnum text-sm text-[var(--c-muted-fg)]">
                {t(`${rows.length} 年完整档案`, `${rows.length}-Yr Archive`)}
              </span>
            </div>

            <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
              {rows.slice().reverse().map((r) => (
                <li key={r.year} className="grid gap-4 px-4 py-5 sm:px-5 md:grid-cols-[156px_minmax(0,1fr)]">
                  <div className="space-y-1">
                    <h3 className="tnum text-lg font-semibold text-[var(--c-fg)]">{r.year}{t(' 年', '')}</h3>
                    <p className="tnum text-sm font-medium text-[var(--c-accent)]">
                      {t(`计划 ${fmt(r.planTotal)} 人`, `Quota ${fmt(r.planTotal)}`)}
                    </p>
                    <p className="tnum text-xs text-[var(--c-muted-fg)]">
                      {t(
                        `${fmt(r.schoolsTotal)} 校（公办 ${fmt(r.publicSchools)} / 民办 ${fmt(r.privateSchools)}）`,
                        `${fmt(r.schoolsTotal)} schools (${fmt(r.publicSchools)}/${fmt(r.privateSchools)})`,
                      )}
                    </p>
                  </div>
                  <div className="min-w-0 space-y-2.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-semibold text-[var(--c-fg)]">{r.docTitle ?? t(`${r.year} 年普通专升本通知`, `${r.year} Transfer Exam Notice`)}</span>
                      {r.docNumber && (
                        <span className="inline-flex items-center rounded-sm border border-[var(--c-border-strong)] px-1.5 py-0.5 text-xs text-[var(--c-fg-sub)]">
                          {r.docNumber}
                        </span>
                      )}
                      {r.docDate && <span className="tnum text-xs text-[var(--c-muted-fg)]">{r.docDate}</span>}
                      {r.docUrl && (
                        <ExternalActionLink href={r.docUrl}>{t('原文', 'Source')}</ExternalActionLink>
                      )}
                    </div>
                    <div className="grid gap-x-6 gap-y-1.5 text-[var(--c-fg-sub)] sm:grid-cols-2">
                      <p><strong className="font-medium text-[var(--c-fg)]">{t('报名：', 'Reg: ')}</strong>{r.regTime ?? '—'}</p>
                      <p><strong className="font-medium text-[var(--c-fg)]">{t('考试：', 'Exam: ')}</strong>{r.examTime ?? '—'}</p>
                      <p><strong className="font-medium text-[var(--c-fg)]">{t('科目：', 'Subjects: ')}</strong>{r.examSubjects ?? '—'}</p>
                      <p><strong className="font-medium text-[var(--c-fg)]">{t('志愿：', 'Choices: ')}</strong>{r.volunteerRule ?? '—'}</p>
                    </div>
                    {r.policy && (
                      <CollapsibleItem
                        variant="inline"
                        header={
                          <span className="text-sm font-medium text-[var(--c-accent)]">
                            {t('展开当年报考条件、录取规则与收费标准', 'Expand eligibility, admission rules & fees')}
                          </span>
                        }
                      >
                        <div className="space-y-2 rounded-md border border-[var(--c-border)] bg-[var(--c-surface)]/55 p-3.5 text-sm leading-relaxed text-[var(--c-fg-sub)]">
                          {r.policy.eligibility && <p><strong className="font-medium text-[var(--c-fg)]">{t('报考条件：', 'Eligibility: ')}</strong>{r.policy.eligibility}</p>}
                          {r.policy.admission && <p><strong className="font-medium text-[var(--c-fg)]">{t('录取规则：', 'Admission: ')}</strong>{r.policy.admission}</p>}
                          {r.policy.fee && <p><strong className="font-medium text-[var(--c-fg)]">{t('报名费：', 'Fees: ')}</strong>{r.policy.fee}</p>}
                        </div>
                      </CollapsibleItem>
                    )}
                  </div>
                </li>
              ))}
            </ul>
        </section>
      </div>
    </div>
  );
}
