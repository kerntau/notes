'use client';

// 「择校分析」核心工作台：无对比篮，专注个人赛道格局诊断、同考科目最大公约数矩阵、考试结构杠杆、避坑预警与学费×竞争度梯度。

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Empty,
  Progress,
  Segmented,
  Skeleton,
  Tabs,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertTriangle, ChevronDown, ChevronRight, ChevronUp, Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { DataTable } from '@/components/ui/data-table';
import { StatTile } from '@/components/ui/stat-tile';
import { useI18n } from '@/lib/i18n';
import {
  loadPlans,
  loadVocationalCatalog,
  loadVocationalIndex,
  type AnnualRow,
} from '@/lib/zsb/data';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildPlanDeltaLists,
  buildRateTiers,
  buildScopeVerificationList,
  buildTrackHistorySeries,
  buildTuitionCompetitionTiers,
  type CourseCluster,
} from '@/lib/zsb/analysis';
import {
  PROVINCE_BENCHMARK_2026,
  getPolicyMarkLines,
  getRateTextClass,
  getRateVisual,
  getStabilityMeta,
} from '@/lib/zsb/metrics';
import {
  buildItems,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  TRACKS,
  type QueryFilters,
  type QueryItem,
  type Track,
  type PlanRow,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import {
  groupVocationalCatalog,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { useUrlParams } from '@/lib/use-url-params';
import { ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { SchoolTypeTag } from '@/components/zsb/plan-badges';
import { CourseSchoolCard } from '@/components/zsb/plan-item';
import { PromoContextBanner, isCLanguageCourse } from '@/components/promo-modal';

const URL_DEFAULTS = { major: '', track: '', type: '' };
const ANALYSIS_YEAR = 2026;

function buildEligibleUrl(
  base: { major: string; track: Track; type: QueryFilters['schoolType'] },
  extra: Record<string, string> = {},
): string {
  const sp = new URLSearchParams();
  if (base.major) sp.set('major', base.major);
  if (base.track && base.track !== 'regular') sp.set('track', base.track);
  if (base.type !== 'all') sp.set('type', base.type);
  for (const [k, v] of Object.entries(extra)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return `/eligible/${qs ? `?${qs}` : ''}`;
}

export function AnalysisWorkbench({ annual }: { annual: AnnualRow[] }) {
  const { t, fmt, locale, isEn, trTrack, trSchool, trMajor, trCourse, trJuniorMajor, trTuition } = useI18n();
  const { params, update, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);

  const [juniorMajor, setJuniorMajor] = useState('');
  const [track, setTrack] = useState<Track>('regular');
  const [schoolType, setSchoolType] = useState<QueryFilters['schoolType']>('all');

  const [historyChartMode, setHistoryChartMode] = useState<'split' | 'demand'>('split');
  const [expandedCourses, setExpandedCourses] = useState<string[]>([]);
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [warningTab, setWarningTab] = useState<'delta' | 'stability' | 'surplus' | 'verify'>('delta');

  useEffect(() => {
    let alive = true;
    Promise.all([loadVocationalIndex(), loadVocationalCatalog()])
      .then(([idx, cat]) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(cat.items));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady || !prefsReady) return;
    const m = params.major || prefs.juniorMajor || '';
    const t = (params.track as Track) || prefs.track || 'regular';
    const st = (params.type as QueryFilters['schoolType']) || 'all';
    if (params.major && params.major !== prefs.juniorMajor) {
      setPrefs({ juniorMajor: params.major });
    }
    setJuniorMajor(m);
    setTrack(t);
    setSchoolType(st);
    // 仅在首次就绪时同步 URL 与本地偏好
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlReady, prefsReady]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    loadPlans([ANALYSIS_YEAR - 1, ANALYSIS_YEAR])
      .then((rows) => {
        if (alive) setRaw(rows);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const juniorDict = useMemo(
    () => extractJuniorMajors(raw.filter((r) => r.year === ANALYSIS_YEAR)),
    [raw],
  );

  const allItems = useMemo(
    () => buildItems(raw, ANALYSIS_YEAR, track, juniorMajor, vocIndex),
    [raw, track, juniorMajor, vocIndex],
  );

  const queryResult = useMemo(
    () =>
      runQuery(allItems, {
        ...INITIAL_FILTERS,
        juniorMajor,
        track,
        schoolType,
        onlyPositive: true,
      }),
    [allItems, juniorMajor, track, schoolType],
  );

  const matchedItems = queryResult.list;
  const diag = queryResult.diagnostics;
  const isRegularRateRef = track !== 'regular' && track !== 'all';

  const rateTiers = useMemo(() => buildRateTiers(matchedItems, locale), [matchedItems, locale]);
  const courseClusters = useMemo(() => buildCourseClusters(matchedItems), [matchedItems]);
  const cLangSchoolCount = useMemo(() => {
    const ids = new Set<string>();
    for (const c of courseClusters) {
      if (isCLanguageCourse(c.course)) {
        for (const it of c.items) ids.add(it.row.schoolId);
      }
    }
    return ids.size;
  }, [courseClusters]);
  const structureStats = useMemo(() => buildExamStructureStats(matchedItems, locale), [matchedItems, locale]);
  const deltaLists = useMemo(() => buildPlanDeltaLists(matchedItems, 20), [matchedItems]);
  const tuitionTiers = useMemo(() => buildTuitionCompetitionTiers(matchedItems, locale), [matchedItems, locale]);

  const stabilityWarnings = useMemo(() => {
    const order: Record<string, number> = { course_changed: 0, book_changed: 1, new: 2 };
    return matchedItems
      .filter((i) => i.row.examStability && i.row.examStability !== 'stable')
      .sort(
        (a, b) =>
          (order[a.row.examStability ?? 'new'] ?? 9) - (order[b.row.examStability ?? 'new'] ?? 9) ||
          (b.plan ?? 0) - (a.plan ?? 0),
      );
  }, [matchedItems]);

  const lowCompOpportunities = useMemo(
    () =>
      matchedItems
        .filter((i) => i.row.planRatePct != null && i.row.planRatePct >= 65)
        .sort((a, b) => (b.row.planRatePct ?? 0) - (a.row.planRatePct ?? 0) || (b.plan ?? 0) - (a.plan ?? 0)),
    [matchedItems],
  );

  const scopeVerify = useMemo(
    () => buildScopeVerificationList(allItems, juniorMajor),
    [allItems, juniorMajor],
  );

  const trackHistory = useMemo(
    () => buildTrackHistorySeries(matchedItems, annual),
    [matchedItems, annual],
  );

  const handleMajorCommit = (next: string) => {
    setJuniorMajor(next);
    setPrefs({ juniorMajor: next });
    update({ major: next });
    setExpandedCourses([]);
  };

  const handleTrackChange = (next: Track) => {
    setTrack(next);
    setPrefs({ track: next });
    update({ track: next === 'regular' ? '' : next });
  };

  const handleSchoolTypeChange = (next: QueryFilters['schoolType']) => {
    setSchoolType(next);
    update({ type: next === 'all' ? '' : next });
  };

  const toggleCourseExpand = (course: string) => {
    setExpandedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course],
    );
  };

  const visibleClusters = showAllCourses ? courseClusters : courseClusters.slice(0, 12);
  const trackShort = isEn ? trTrack(track) : (TRACKS.find((tr) => tr.value === track)?.short ?? '普通');
  const baseParams = { major: juniorMajor, track, type: schoolType };

  const rateLevelLabelEn: Record<string, string> = {
    tight: 'Competitive (<30%)',
    moderate: 'Moderate (30–65%)',
    relaxed: 'Relaxed (65–100%)',
    surplus: 'Surplus (≥100%)',
    none: 'Apps N/A',
  };

  const courseColumns: ColumnsType<CourseCluster> = [
    {
      title: t('专业课科目', 'Major Exam Subject'),
      dataIndex: 'course',
      key: 'course',
      render: (_, c) => (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCourseExpand(c.course)}
            className="cursor-pointer text-left text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {trCourse(c.course)}
          </button>
          {c.hasMath && (
            <span className="inline-flex items-center rounded-sm border border-[var(--c-amber)]/50 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
              {t('高数类', 'Math')}
            </span>
          )}
        </div>
      ),
    },
    {
      title: t('覆盖院校', 'Schools'),
      key: 'schools',
      width: 156,
      render: (_, c) => (
        <span className="tnum text-sm">
          <strong className="font-semibold text-[var(--c-fg)]">{t(`${c.schools} 校`, `${c.schools}`)}</strong>
          <span className="ml-1.5 hidden text-xs text-[var(--c-muted-fg)] sm:inline">
            {t(`（公办 ${c.publicSchools} / 民办 ${c.privateSchools}）`, `(${c.publicSchools} Pub / ${c.privateSchools} Pri)`)}
          </span>
        </span>
      ),
    },
    {
      title: t(`${trackShort}计划`, `${trackShort} Quota`),
      key: 'seats',
      align: 'right',
      width: 112,
      responsive: ['sm'],
      render: (_, c) => (
        <span className="tnum text-sm">
          <strong className="font-semibold text-[var(--c-fg)]">{fmt(c.seats)}</strong>
          {!isEn && <span className="ml-1 text-xs text-[var(--c-muted-fg)]">人</span>}
        </span>
      ),
    },
    {
      title: t('计划/报名', 'Ratio'),
      key: 'rate',
      align: 'right',
      width: 96,
      render: (_, c) => {
        const rv = getRateVisual(c.weightedRatePct, locale);
        return (
          <Tooltip title={rv.hint}>
            <span className={cn('tnum cursor-help text-sm font-semibold', rv.textClass)}>
              {c.weightedRatePct != null ? `${c.weightedRatePct}%` : '—'}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: t('稳定性', 'Stability'),
      key: 'stable',
      align: 'right',
      width: 132,
      responsive: ['md'],
      render: (_, c) => (
        <span className="tnum text-sm text-[var(--c-fg-sub)]">
          {t(`稳定 ${c.stableCount}/${c.rows}`, `Stable ${c.stableCount}/${c.rows}`)}
          {c.changedCount > 0 && (
            <span className="ml-1.5 inline-flex items-center rounded-sm border border-[var(--c-amber)]/50 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
              {t(`变 ${c.changedCount}`, `Δ${c.changedCount}`)}
            </span>
          )}
        </span>
      ),
    },
    {
      title: t('操作', 'Actions'),
      key: 'act',
      align: 'right',
      width: 168,
      render: (_, c) => {
        const expanded = expandedCourses.includes(c.course);
        return (
          <div className="flex items-center justify-end gap-2.5 whitespace-nowrap">
            <Button
              type="link"
              size="small"
              onClick={() => toggleCourseExpand(c.course)}
              icon={expanded ? <ChevronUp size={13} strokeWidth={1.85} aria-hidden /> : <ChevronDown size={13} strokeWidth={1.85} aria-hidden />}
              className="px-1 text-sm whitespace-nowrap"
            >
              {expanded ? t('收起', 'Hide') : t('梯度', 'Schools')}
            </Button>
            <Link
              href={buildEligibleUrl(baseParams, { course: c.course })}
              className="hidden whitespace-nowrap text-sm font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)] sm:inline"
            >
              {t('查可报', 'Filter')}
            </Link>
          </div>
        );
      },
    },
  ];

  const isProvinceMode = juniorMajor.trim().length < 2 && schoolType === 'all';
  const latestAnnual = annual[annual.length - 1];
  const chartRows = isProvinceMode
    ? annual.map((r) => ({
        year: r.year,
        publicPlan: r.planRegularPublic ?? 0,
        privatePlan: r.planRegularPrivate ?? 0,
        applicants: r.applicantsTotal,
        sharePct: r.publicSharePct,
      }))
    : trackHistory.map((r) => ({
        year: r.year,
        publicPlan: r.publicPlan,
        privatePlan: r.privatePlan,
        applicants: r.applicants,
        sharePct: r.provinceSharePct,
      }));

  const pubShareDelta =
    diag.publicSeatSharePct != null
      ? Math.round((diag.publicSeatSharePct - PROVINCE_BENCHMARK_2026.publicSharePct) * 10) / 10
      : null;

  return (
    <div className="space-y-6 sm:space-y-10">
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={handleMajorCommit}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel={t('生成分析', 'Analyze')}
        extraControls={
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:contents">
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('考生类别', 'Candidate Track')}</p>
              <div className="w-full sm:w-auto">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={handleTrackChange}
                  className="zsb-seg-mobile-block"
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
            </div>
            <div className="flex items-center gap-2.5 sm:block sm:shrink-0">
              <p className="shrink-0 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('办学导向', 'School Type')}</p>
              <div className="min-w-0 flex-1 sm:w-auto">
                <Segmented<QueryFilters['schoolType']>
                  size="large"
                  value={schoolType}
                  onChange={handleSchoolTypeChange}
                  className="zsb-seg-mobile-block"
                  options={[
                    { value: 'all', label: t('全部', 'All') },
                    { value: '公办', label: t('公办', 'Public') },
                    { value: '民办', label: t('民办', 'Private') },
                  ]}
                />
              </div>
            </div>
          </div>
        }
        emptyHint={
          <Alert
            type="info"
            showIcon
            title={
              <span className="text-sm">
                {isEn ? (
                  <>Showing <strong>2026 provincial baseline analysis</strong>. Pick an associate major above for a personalized diagnosis.</>
                ) : (
                  <>当前展示<strong>全省 2026 基准分析</strong>，选择专科专业后即切换为专属赛道诊断。</>
                )}
              </span>
            }
          />
        }
      />

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="space-y-6">
          <div className="border border-[var(--c-border)] bg-[var(--c-card)] p-5"><Skeleton active paragraph={{ rows: 4 }} /></div>
          <div className="border border-[var(--c-border)] bg-[var(--c-card)] p-5"><Skeleton active paragraph={{ rows: 5 }} /></div>
        </div>
      ) : matchedItems.length === 0 ? (
        <div className="border border-[var(--c-border)] bg-[var(--c-card)] p-8">
          <Empty
            description={
              <div className="space-y-1.5">
                <p className="text-base font-semibold text-[var(--c-fg)]">
                  {t('当前条件下暂无确定可报计划', 'No confirmed eligible plans under current filters')}
                </p>
                <p className="text-sm text-[var(--c-muted-fg)]">
                  {t('可切换「全部」办学导向、尝试其他考生类别，或查看下方「待核实清单」。', 'Try switching School Type to All, changing Track, or checking the Verify list.')}
                </p>
              </div>
            }
          >
            <div className="flex justify-center gap-2">
              {schoolType !== 'all' && (
                <Button onClick={() => handleSchoolTypeChange('all')}>{t('看全部院校', 'Show All Schools')}</Button>
              )}
              <Link href={buildEligibleUrl(baseParams)}>
                <Button type="primary">{t('去「查可报」查看', 'Open Eligibility')}</Button>
              </Link>
            </div>
          </Empty>
        </div>
      ) : (
        <div className="space-y-9 sm:space-y-12">
          {/* 1. 赛道格局诊断 */}
          <section aria-labelledby="analysis-diag-title" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--c-fg)] pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <TrendingUp size={18} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                <h2 id="analysis-diag-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {juniorMajor.trim()
                    ? t(`「${juniorMajor.trim()}」赛道格局诊断`, `Track Diagnosis: ${trJuniorMajor(juniorMajor.trim())}`)
                    : t('全省 2026 招考格局诊断', '2026 Provincial Admissions Baseline')}
                </h2>
                <span className="tnum text-sm text-[var(--c-muted-fg)]">
                  {t(
                    `${trackShort}（${queryResult.schools} 校，${matchedItems.length} 条，计划 ${fmt(queryResult.seats)} 人）`,
                    `${trackShort} (${queryResult.schools} schools, ${matchedItems.length} plans, ${fmt(queryResult.seats)} seats)`,
                  )}
                </span>
              </div>

              <Link href={buildEligibleUrl(baseParams)}>
                <Button type="primary" ghost size="small" icon={<ChevronRight size={14} strokeWidth={1.85} aria-hidden />} iconPlacement="end">
                  {t('去「查可报」核对', 'Check Eligibility')}
                </Button>
              </Link>
            </div>

            {isRegularRateRef && (
              <Alert
                type="info"
                showIcon
                title={
                  <span className="text-sm">
                    {t(
                      `当前为「${trackShort}」赛道，省平台仅公示普通考生网报数；下方计划/报名比按普通考生口径供参考。`,
                      `Track "${trackShort}" selected; provincial online applicants are published for Regular candidates only—ratios below use Regular figures as reference.`,
                    )}
                  </span>
                }
              />
            )}

            {/* 合并指标为单一通栏统计带 */}
            <div className="grid grid-cols-2 gap-4 border-y border-[var(--c-border)] bg-[var(--c-card)] px-4 py-4 sm:px-5 lg:grid-cols-4">
              <StatTile
                variant="plain"
                label={t('公办席位占比', 'Public Seat Share')}
                extra={<span className="hidden sm:inline">{t(`全省 ${PROVINCE_BENCHMARK_2026.publicSharePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.publicSharePct}%`)}</span>}
                value={
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span>{diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}</span>
                    {pubShareDelta !== null && pubShareDelta !== 0 && (
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          pubShareDelta > 0 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]',
                        )}
                      >
                        {pubShareDelta > 0 ? `+${pubShareDelta}pp` : `${pubShareDelta}pp`}
                      </span>
                    )}
                  </div>
                }
                sub={t(
                  `公办 ${diag.publicSchools} 校 ${fmt(diag.publicSeats)} 人 / 民办 ${diag.privateSchools} 校 ${fmt(diag.privateSeats)} 人`,
                  `Pub ${diag.publicSchools} (${fmt(diag.publicSeats)}) / Pri ${diag.privateSchools} (${fmt(diag.privateSeats)})`,
                )}
              />

              {[
                {
                  title: t('赛道计划/报名比', 'Overall Ratio'),
                  rate: diag.weightedRatePct,
                  bench: t(`全省 ${PROVINCE_BENCHMARK_2026.overallRatePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.overallRatePct}%`),
                  sub: t(`采集网报 ${diag.weightedRateSampleRows}/${matchedItems.length} 条`, `Sampled ${diag.weightedRateSampleRows}/${matchedItems.length}`),
                },
                {
                  title: t('公办计划/报名比', 'Public Ratio'),
                  rate: diag.publicWeightedRatePct,
                  bench: t(`全省 ${PROVINCE_BENCHMARK_2026.publicRatePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.publicRatePct}%`),
                  sub: diag.publicRows > 0 ? t(`共 ${diag.publicRows} 条公办计划`, `${diag.publicRows} public plans`) : t('当前无公办计划', 'No public plans'),
                },
                {
                  title: t('民办计划/报名比', 'Private Ratio'),
                  rate: diag.privateWeightedRatePct,
                  bench: t(`全省 ${PROVINCE_BENCHMARK_2026.privateRatePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.privateRatePct}%`),
                  sub: diag.privateRows > 0 ? t(`共 ${diag.privateRows} 条民办计划`, `${diag.privateRows} private plans`) : t('当前无民办计划', 'No private plans'),
                },
              ].map((kpi) => {
                const rv = getRateVisual(kpi.rate, locale);
                return (
                  <StatTile
                    key={kpi.title}
                    variant="plain"
                    label={kpi.title}
                    extra={<span className="hidden sm:inline">{kpi.bench}</span>}
                    value={
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className={rv.textClass}>{kpi.rate != null ? `${kpi.rate}%` : '—'}</span>
                        {kpi.rate != null && (
                          <span className={cn('text-xs font-medium', rv.textClass)}>{rv.label}</span>
                        )}
                      </div>
                    }
                    sub={kpi.sub}
                  />
                );
              })}
            </div>

            {/* 报录比梯队分布：空「未采集」列自动隐藏以对齐四梯队网格 */}
            {(() => {
              const displayTiers = rateTiers.filter((tier) => tier.level !== 'none' || tier.count > 0);
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[var(--c-fg)]">
                      {displayTiers.length === 4
                        ? t('计划/报名比四梯队分布', 'Competition Tier Distribution')
                        : t('计划/报名比梯队分布', 'Competition Tier Distribution')}
                    </h3>
                    <RateLegend />
                  </div>

                  <div
                    className={cn(
                      'grid grid-cols-2 border-t border-l border-[var(--c-border)] bg-[var(--c-card)] sm:grid-cols-2',
                      displayTiers.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4',
                    )}
                  >
                    {displayTiers.map((tier, idx) => {
                      const share = matchedItems.length
                        ? Math.round((tier.count / matchedItems.length) * 100)
                        : 0;
                      const isOddLast = displayTiers.length % 2 === 1 && idx === displayTiers.length - 1;
                      return (
                        <div
                          key={tier.level}
                          className={cn(
                            'tnum min-w-0 border-r border-b border-[var(--c-border)] px-3.5 py-3 text-sm',
                            isOddLast && 'col-span-2 lg:col-span-1',
                          )}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--c-fg)]">
                              <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', tier.dotClass)} aria-hidden />
                              {isEn ? (rateLevelLabelEn[tier.level] ?? tier.label) : tier.label}
                            </span>
                            <span className="text-xs text-[var(--c-muted-fg)]">{share}%</span>
                          </div>
                          <p className="mt-1.5 text-lg font-semibold text-[var(--c-fg)]">
                            {tier.count}
                            <span className="ml-1.5 text-xs font-normal text-[var(--c-muted-fg)]">
                              {t(`条（${fmt(tier.seats)} 人）`, `plans (${fmt(tier.seats)})`)}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                            {t(`公办 ${tier.publicCount} / 民办 ${tier.privateCount}`, `Pub ${tier.publicCount} / Pri ${tier.privateCount}`)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 个人赛道历年计划演变图 */}
            <div className="space-y-3 border-t border-[var(--c-border)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[var(--c-fg)]">
                    {isProvinceMode
                      ? t('全省历年普通计划构成（2016—2026）', 'Provincial Regular Quota Composition (2016–2026)')
                      : t(
                          `当前赛道历年招生演变（${chartRows[0]?.year ?? 2016}—${latestAnnual?.year ?? 2026}）`,
                          `Track Historical Evolution (${chartRows[0]?.year ?? 2016}–${latestAnnual?.year ?? 2026})`,
                        )}
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--c-muted-fg)]">
                    {isProvinceMode
                      ? t('虚线标注 2020 统考扩招、2024 无选择题、2026 双单科 30% 控制线', 'Dashed lines: 2020 expansion, 2024 no-MCQ format, 2026 dual 30% floor')
                      : t('按 2026 可报院校专业组合回溯历年计划与报名走势', 'Backtested across your 2026 eligible school-major combinations')}
                  </p>
                </div>
                <Segmented<'split' | 'demand'>
                  size="small"
                  value={historyChartMode}
                  onChange={setHistoryChartMode}
                  options={[
                    { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
                    { value: 'demand', label: isProvinceMode ? t('计划 vs 占比', 'Quota vs Share') : t('计划 vs 报名', 'Quota vs Apps') },
                  ]}
                />
              </div>

              <SimpleChart
                height={252}
                unit="人"
                rightUnit={historyChartMode === 'demand' ? (isProvinceMode ? '%' : '人') : undefined}
                markLines={getPolicyMarkLines(locale)}
                xData={chartRows.map((r) => r.year)}
                series={
                  historyChartMode === 'split'
                    ? [
                        { name: t('公办计划', 'Public Quota'), data: chartRows.map((r) => r.publicPlan), type: 'bar', stack: 'h', color: '#2b4eff' },
                        { name: t('民办计划', 'Private Quota'), data: chartRows.map((r) => r.privatePlan), type: 'bar', stack: 'h', color: '#9fb3d1' },
                      ]
                    : isProvinceMode
                      ? [
                          { name: t('公办普通计划', 'Public Regular'), data: chartRows.map((r) => r.publicPlan), type: 'bar', color: '#2b4eff' },
                          { name: t('公办占比', 'Public Share'), data: chartRows.map((r) => r.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0e0f11' },
                        ]
                      : [
                          { name: t('赛道总计划', 'Track Quota'), data: chartRows.map((r) => r.publicPlan + r.privatePlan), type: 'bar', color: '#2b4eff' },
                          { name: t('可比普通报名人数', 'Comparable Apps'), data: chartRows.map((r) => r.applicants), type: 'line', color: '#0e0f11' },
                        ]
                }
              />
            </div>
          </section>

          {/* 2. 同考科目备选矩阵 */}
          <section aria-labelledby="analysis-courses-title" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Layers size={18} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                <h2 id="analysis-courses-title" className="text-lg font-semibold text-[var(--c-fg)]">
                  {t('同考专业课备选矩阵', 'Shared-Exam Backup Matrix')}
                </h2>
                <span className="tnum text-sm text-[var(--c-muted-fg)]">
                  {t(`共 ${courseClusters.length} 门专业课`, `${courseClusters.length} subjects`)}
                </span>
              </div>
              <span className="hidden text-sm text-[var(--c-muted-fg)] md:inline">
                {t('优先覆盖多校的通用科目，网报期可低成本切换冲刺/保底校', 'Prioritize common subjects shared by multiple schools for flexible pivoting')}
              </span>
            </div>

            <div className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
              {juniorMajor.trim().length >= 2 && cLangSchoolCount > 0 && (
                <div className="border-b border-[var(--c-border)] bg-[var(--c-bg)] p-3 sm:p-4">
                  <PromoContextBanner
                    matchHint={t(
                      `赛道 ${cLangSchoolCount} 校考 C 语言`,
                      `${cLangSchoolCount} track schools test C`,
                    )}
                  />
                </div>
              )}
              {courseClusters.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--c-muted-fg)]">
                  {t('当前筛选条目暂未采集到具体专业课名称。', 'No specific major exam subjects found for current filters.')}
                </div>
              ) : (
                <>
                  {/* 移动端专属同考科目堆叠列表，避免宽表横向截断 */}
                  <ul className="divide-y divide-[var(--c-border)] md:hidden">
                    {visibleClusters.map((c) => {
                      const rv = getRateVisual(c.weightedRatePct, locale);
                      const expanded = expandedCourses.includes(c.course);
                      return (
                        <li key={c.course} className="space-y-2.5 px-4 py-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleCourseExpand(c.course)}
                                  className="cursor-pointer text-left text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                                >
                                  {trCourse(c.course)}
                                </button>
                                {c.hasMath && (
                                  <span className="inline-flex items-center rounded-sm border border-[var(--c-amber)]/50 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
                                    {t('高数类', 'Math')}
                                  </span>
                                )}
                              </div>
                              <p className="tnum text-xs text-[var(--c-muted-fg)]">
                                {t(
                                  `${c.schools} 校（公办 ${c.publicSchools} / 民办 ${c.privateSchools}） / ${trackShort} ${fmt(c.seats)} 人`,
                                  `${c.schools} schools (${c.publicSchools} Pub / ${c.privateSchools} Pri) / ${fmt(c.seats)} seats`,
                                )}
                              </p>
                            </div>
                            <div className="tnum shrink-0 text-right">
                              <span className={cn('text-sm font-semibold', rv.textClass)}>
                                {c.weightedRatePct != null ? `${c.weightedRatePct}%` : '—'}
                              </span>
                              <p className="text-xs text-[var(--c-muted-fg)]">{t('计划/报名', 'Ratio')}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                            <span className="tnum text-[var(--c-fg-sub)]">
                              {t(`稳定 ${c.stableCount}/${c.rows}`, `Stable ${c.stableCount}/${c.rows}`)}
                              {c.changedCount > 0 && (
                                <span className="ml-1.5 font-medium text-[var(--c-amber)]">
                                  {t(`变 ${c.changedCount}`, `Δ${c.changedCount}`)}
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => toggleCourseExpand(c.course)}
                                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 font-medium text-[var(--c-accent)]"
                              >
                                {expanded ? <ChevronUp size={13} strokeWidth={2} aria-hidden /> : <ChevronDown size={13} strokeWidth={2} aria-hidden />}
                                {expanded ? t('收起梯度', 'Hide') : t('看院校梯度', 'Schools')}
                              </button>
                              <Link
                                href={buildEligibleUrl(baseParams, { course: c.course })}
                                className="inline-flex min-h-[36px] items-center font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]"
                              >
                                {t('查可报', 'Filter')}
                              </Link>
                            </div>
                          </div>

                          {expanded && (
                            <div className="soft-fade space-y-2.5 border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[var(--c-fg)]">
                                  {t(
                                    `同考「${c.course}」共 ${c.items.length} 条（公办优先）`,
                                    `${c.items.length} plans sharing "${trCourse(c.course)}"`,
                                  )}
                                </span>
                                <ActionLink href={buildEligibleUrl(baseParams, { course: c.course })}>
                                  {t('在「查可报」查看', 'Eligibility')}
                                </ActionLink>
                              </div>
                              <div className="space-y-2">
                                {c.items.map((item) => (
                                  <CourseSchoolCard key={item.id} item={item} showMajor surface="card" />
                                ))}
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  {/* 桌面端数据表 */}
                  <div className="hidden md:block">
                    <DataTable<CourseCluster>
                      flush
                      rowKey="course"
                      columns={courseColumns}
                      dataSource={visibleClusters}
                      expandable={{
                        expandedRowKeys: expandedCourses,
                        showExpandColumn: false,
                        expandedRowRender: (cluster) => (
                          <div className="soft-fade space-y-3 border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                              <span className="font-semibold text-[var(--c-fg)]">
                                {t(
                                  `同考「${cluster.course}」院校梯度（公办优先，共 ${cluster.items.length} 条）`,
                                  `Schools sharing "${trCourse(cluster.course)}" (Public first, ${cluster.items.length} plans)`,
                                )}
                              </span>
                              <ActionLink href={buildEligibleUrl(baseParams, { course: cluster.course })}>
                                {t('在「查可报」查看', 'View in Eligibility')}
                              </ActionLink>
                            </div>
                            <div className="grid gap-2.5 md:grid-cols-2">
                              {cluster.items.map((item) => (
                                <CourseSchoolCard key={item.id} item={item} showMajor surface="card" />
                              ))}
                            </div>
                          </div>
                        ),
                      }}
                    />
                  </div>
                  {courseClusters.length > 12 && (
                    <div className="flex justify-center border-t border-[var(--c-border)] py-3">
                      <Button type="link" size="small" onClick={() => setShowAllCourses((v) => !v)}>
                        {showAllCourses
                          ? t('收起至前 12 门', 'Collapse to top 12')
                          : t(`展开全部 ${courseClusters.length} 门专业课`, `Show all ${courseClusters.length} subjects`)}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* 3. 考试结构分析：扁平 3 栏细线结构，取消双层卡片嵌套 */}
          <section aria-labelledby="analysis-structure-title" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
              <h2 id="analysis-structure-title" className="text-lg font-semibold text-[var(--c-fg)]">
                {t('考试结构分析', 'Exam Structure Breakdown')}
              </h2>
              <span className="hidden text-sm text-[var(--c-muted-fg)] sm:inline">
                {t('英语权重 / 专业课门数 / 是否考高数', 'English Weight / Exam Count / Advanced Math')}
              </span>
            </div>

            <div className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] lg:grid-cols-3">
              {[
                { title: t('卷面总分与英语权重分层', 'Score & English Weight Tiers'), items: structureStats.scoreTiers },
                { title: t('专业课门数分层', 'Major Exam Count'), items: structureStats.courseCountTiers },
                { title: t('高等数学维度', 'Advanced Math Requirement'), items: structureStats.mathTiers },
              ].map((group) => (
                <div key={group.title} className="min-w-0 border-r border-b border-[var(--c-border)] p-4 sm:p-5">
                  <h3 className="border-b border-[var(--c-border)] pb-2.5 text-base font-semibold text-[var(--c-fg)]">{group.title}</h3>
                  <ul className="divide-y divide-[var(--c-border)]">
                    {group.items.map((b) => {
                      const rv = getRateVisual(b.weightedRatePct, locale);
                      return (
                        <li key={b.key} className="py-3 last:pb-0 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[var(--c-fg)]">{b.label}</span>
                            <span className={cn('tnum shrink-0 font-semibold', rv.textClass)}>
                              {b.weightedRatePct != null ? `${b.weightedRatePct}%` : '—'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--c-muted-fg)]">{b.hint}</p>
                          <div className="tnum mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[var(--c-fg-sub)]">
                              {isEn ? (
                                <>
                                  <strong className="font-medium text-[var(--c-fg)]">{b.schools}</strong> {b.schools === 1 ? 'school' : 'schools'},{' '}
                                  <strong className="font-medium text-[var(--c-fg)]">{fmt(b.seats)}</strong> seats
                                  <span className="ml-1.5 text-xs text-[var(--c-muted-fg)]">
                                    ({b.publicCount} Pub / {b.privateCount} Pri)
                                  </span>
                                </>
                              ) : (
                                <>
                                  <strong className="font-medium text-[var(--c-fg)]">{b.schools}</strong> 校，
                                  <strong className="font-medium text-[var(--c-fg)]">{fmt(b.seats)}</strong> 人
                                  <span className="ml-1.5 text-xs text-[var(--c-muted-fg)]">
                                    （公办 {b.publicCount} / 民办 {b.privateCount}）
                                  </span>
                                </>
                              )}
                            </span>
                            {b.count > 0 && (
                              <ActionLink href={buildEligibleUrl(baseParams, b.eligibleParams)}>
                                {t('对应筛选', 'Filter')}
                              </ActionLink>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* 4. 稳定性与避坑预警 */}
          <section aria-labelledby="analysis-warning-title" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 border-b-2 border-[var(--c-fg)] pb-2.5">
              <AlertTriangle size={18} strokeWidth={1.85} className="shrink-0 text-[var(--c-amber)]" aria-hidden />
              <h2 id="analysis-warning-title" className="text-lg font-semibold text-[var(--c-fg)]">
                {t('稳定性与风险预警', 'Stability & Risk Alerts')}
              </h2>
            </div>

            <Tabs
              activeKey={warningTab}
              onChange={(k) => setWarningTab(k as typeof warningTab)}
              items={[
                {
                  key: 'delta',
                  label: t(
                    `扩缩招异动 (${deltaLists.expanded.length + deltaLists.shrunk.length})`,
                    `Quota Shifts (${deltaLists.expanded.length + deltaLists.shrunk.length})`,
                  ),
                  children: (
                    <div className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] lg:grid-cols-2">
                      {[
                        { title: t('2025 → 2026 扩招榜', '2025 → 2026 Expansions'), rows: deltaLists.expanded, isExpand: true },
                        { title: t('2025 → 2026 缩招预警', '2025 → 2026 Contractions'), rows: deltaLists.shrunk, isExpand: false },
                      ].map((col) => (
                        <div key={col.title} className="min-w-0 border-r border-b border-[var(--c-border)]">
                          <h3 className="border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--c-fg)]">
                            {col.title}
                          </h3>
                          {col.rows.length === 0 ? (
                            <p className="p-4 text-sm text-[var(--c-muted-fg)]">{t('当前赛道无显著同比异动', 'No significant YoY shifts in this track')}</p>
                          ) : (
                            <ul className="divide-y divide-[var(--c-border)]">
                              {col.rows.map((d) => (
                                <li key={d.item.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Link href={`/schools/${d.item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                        {trSchool(d.item.row.school)}
                                      </Link>
                                      <span className="text-[var(--c-muted-fg)]">/</span>
                                      <Link href={`/majors/${d.item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                        {trMajor(d.item.row.major)}
                                      </Link>
                                      <SchoolTypeTag type={d.item.row.type} />
                                    </div>
                                    <p className="tnum mt-0.5 text-xs text-[var(--c-muted-fg)]">
                                      2025: {fmt(d.prevPlan)}{t(' 人', '')} → 2026: {fmt(d.curPlan)}{t(' 人', '')}
                                    </p>
                                  </div>
                                  <span
                                    className={cn(
                                      'tnum shrink-0 rounded-sm border px-2 py-0.5 text-xs font-semibold',
                                      col.isExpand
                                        ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                                        : 'border-[var(--c-amber)]/50 text-[var(--c-amber)]',
                                    )}
                                  >
                                    {d.delta > 0 ? `+${d.delta}` : d.delta}{t(' 人', '')}
                                    {d.yoyPct != null ? ` (${d.yoyPct > 0 ? `+${d.yoyPct}%` : `${d.yoyPct}%`})` : ''}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'stability',
                  label: t(`科目/教材变动 (${stabilityWarnings.length})`, `Exam/Book Changes (${stabilityWarnings.length})`),
                  children:
                    stabilityWarnings.length === 0 ? (
                      <p className="py-4 text-sm text-[var(--c-muted-fg)]">
                        {t('近 2—3 年专业课与教材均保持稳定，暂无变动预警。', 'Exam subjects and textbooks have remained stable over the past 2–3 years.')}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-card)]">
                        {stabilityWarnings.slice(0, 40).map((item) => {
                          const meta = getStabilityMeta(item.row.examStability, item.row.examStabilityNote, locale);
                          return (
                            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                    {trSchool(item.row.school)}
                                  </Link>
                                  <span className="text-[var(--c-muted-fg)]">/</span>
                                  <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                    {trMajor(item.row.major)}
                                  </Link>
                                  {meta && (
                                    <span className="inline-flex items-center rounded-sm border border-[var(--c-amber)]/50 px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
                                      {meta.label}
                                    </span>
                                  )}
                                  <SchoolTypeTag type={item.row.type} />
                                </div>
                                <p className="text-[var(--c-fg-sub)]">
                                  {isEn ? meta?.tip : (item.row.examStabilityNote ?? meta?.tip)}
                                  {item.courses.length > 0 && t(`（2026 科目：${item.courses.join(' + ')}）`, ` (2026 Exam: ${item.courses.map((c) => trCourse(c)).join(' + ')})`)}
                                </p>
                              </div>
                              <span className="tnum shrink-0 font-semibold text-[var(--c-fg)]">
                                {t(`${fmt(item.plan)} 人`, fmt(item.plan))}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    ),
                },
                {
                  key: 'surplus',
                  label: t(`宽松机会 (${lowCompOpportunities.length})`, `Relaxed Odds (${lowCompOpportunities.length})`),
                  children: (
                    <div className="space-y-3">
                      <Alert
                        type="success"
                        showIcon
                        title={
                          <span className="text-sm">
                            {t(
                              '计划/报名比 ≥ 100% 表示网报人数少于计划数，过双单科 30% 控制线后首轮大概率录取。',
                              'Quota/applicant ratio ≥ 100% means fewer applicants than seats—passing the dual 30% floor gives high first-round admission odds.',
                            )}
                          </span>
                        }
                      />
                      {lowCompOpportunities.length === 0 ? (
                        <p className="py-4 text-sm text-[var(--c-muted-fg)]">
                          {t('当前筛选条件下暂无计划/报名比 ≥ 65% 的条目。', 'No programs with quota/applicant ratio ≥ 65% under current filters.')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-card)]">
                          {lowCompOpportunities.slice(0, 40).map((item) => {
                            const rv = getRateVisual(item.row.planRatePct, locale);
                            return (
                              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                      {trSchool(item.row.school)}
                                    </Link>
                                    <span className="text-[var(--c-muted-fg)]">/</span>
                                    <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                      {trMajor(item.row.major)}
                                    </Link>
                                    <SchoolTypeTag type={item.row.type} />
                                    <span className={cn('text-xs font-medium', rv.textClass)}>{rv.label}</span>
                                  </div>
                                  <p className="tnum text-xs text-[var(--c-muted-fg)]">
                                    <span>{item.courses.length ? item.courses.map((c) => trCourse(c)).join(' + ') : t('科目未公布', 'Subjects N/A')}</span>
                                    <span className="mx-2 text-[var(--c-border-strong)]" aria-hidden>/</span>
                                    <span>
                                      {item.row.tuitionNum
                                        ? t(`¥${fmt(item.row.tuitionNum)}/年`, `¥${fmt(item.row.tuitionNum)}/yr`)
                                        : (trTuition(item.row.tuition) || t('学费见简章', 'See charter'))}
                                    </span>
                                  </p>
                                </div>
                                <div className="tnum shrink-0 text-right">
                                  <span className={cn('text-base font-semibold', rv.textClass)}>
                                    {item.row.planRatePct}%
                                  </span>
                                  <p className="text-xs text-[var(--c-muted-fg)]">
                                    {t(`${fmt(item.plan)} 招 / ${fmt(item.row.applicantsNum)} 报`, `${fmt(item.plan)} / ${fmt(item.row.applicantsNum)} apps`)}
                                  </p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'verify',
                  label: t(
                    `待核实清单 (${scopeVerify.vague.length + scopeVerify.unavailable.length})`,
                    `Verify Scope (${scopeVerify.vague.length + scopeVerify.unavailable.length})`,
                  ),
                  children: (
                    <div className="space-y-3">
                      <Alert
                        type="warning"
                        showIcon
                        title={
                          <span className="text-sm">
                            {t(
                              '以下简章使用「相同或相近专业」、附带前置条件或暂未公布范围，填报前请致电高校招办确认。',
                              'These charters use vague wording ("related majors"), extra prerequisites, or unpublished scope—verify with the university before applying.',
                            )}
                          </span>
                        }
                      />
                      {scopeVerify.vague.length + scopeVerify.unavailable.length === 0 ? (
                        <p className="py-4 text-sm text-[var(--c-muted-fg)]">
                          {t('当前无模糊或未公布口径条目。', 'No ambiguous or unpublished scope entries.')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-card)]">
                          {[
                            ...scopeVerify.vague.map((item) => ({ item, isVague: true })),
                            ...scopeVerify.unavailable.map((item) => ({ item, isVague: false })),
                          ]
                            .slice(0, 40)
                            .map(({ item, isVague }) => (
                              <li key={`${isVague ? 'v' : 'u'}-${item.id}`} className="space-y-1 px-4 py-3 text-sm sm:px-5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                      {trSchool(item.row.school)}
                                    </Link>
                                    <span className="text-[var(--c-muted-fg)]">/</span>
                                    <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                      {trMajor(item.row.major)}
                                    </Link>
                                    <span
                                      className={cn(
                                        'inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium leading-4',
                                        isVague
                                          ? 'border-[var(--c-amber)]/50 text-[var(--c-amber)]'
                                          : 'border-[var(--c-border-strong)] text-[var(--c-muted-fg)]',
                                      )}
                                    >
                                      {isVague ? t('模糊/前置条件', 'Ambiguous') : t('范围未公布', 'Unspecified')}
                                    </span>
                                  </div>
                                  <span className="tnum font-semibold text-[var(--c-fg)]">{t(`${fmt(item.plan)} 人`, fmt(item.plan))}</span>
                                </div>
                                {item.row.scope && (
                                  <p className="text-sm text-[var(--c-muted-fg)]">{t('简章原文：', 'Charter text: ')}{item.row.scope}</p>
                                )}
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </section>

          {/* 5. 竞争度 × 学费梯度画像：1px 细线 3 列平面，消除 3 层嵌套小面板 */}
          <section aria-labelledby="analysis-tuition-title" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 border-b-2 border-[var(--c-fg)] pb-2.5">
              <ShieldCheck size={18} strokeWidth={1.85} className="shrink-0 text-[var(--c-emerald)]" aria-hidden />
              <h2 id="analysis-tuition-title" className="text-lg font-semibold text-[var(--c-fg)]">
                {t('竞争度 × 学费梯度速览', 'Competition × Tuition Tiers')}
              </h2>
            </div>

            <div className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] lg:grid-cols-3">
              {tuitionTiers.map((tier) => {
                const rv = getRateVisual(tier.weightedRatePct, locale);
                const share = queryResult.seats > 0 ? Math.round((tier.seats / queryResult.seats) * 100) : 0;
                return (
                  <div key={tier.key} className="flex min-w-0 flex-col justify-between border-r border-b border-[var(--c-border)] p-4 sm:p-5">
                    <div className="min-w-0 space-y-4">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="min-w-0 text-base font-semibold text-[var(--c-fg)]">{tier.title}</h3>
                          <span className={cn('tnum shrink-0 text-base font-semibold', rv.textClass)}>
                            {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-sm text-[var(--c-muted-fg)]">{tier.subtitle}</p>
                      </div>

                      <div className="tnum min-w-0 space-y-2 border-y border-[var(--c-border)] py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span className="shrink-0 text-[var(--c-muted-fg)]">{t('涵盖规模', 'Coverage')}</span>
                          <span className="font-medium text-[var(--c-fg)]">
                            {t(
                              `${tier.schools} 校，${tier.count} 条，${fmt(tier.seats)} 人`,
                              `${tier.schools} schools, ${tier.count} plans, ${fmt(tier.seats)}`,
                            )}
                          </span>
                        </div>
                        <Progress
                          percent={share}
                          showInfo={false}
                          size={['100%', 4]}
                          strokeColor={tier.key === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)'}
                          railColor="var(--c-surface)"
                          className="!m-0 !leading-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-[var(--c-muted-fg)]">
                          <span>
                            {tier.tuitionRange
                              ? t(`已标学费 ¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`, `Tuition ¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`)
                              : tier.key === 'public'
                                ? t('公办标准学费 4,000–5,850 元/年', 'Public standard ¥4,000–5,850/yr')
                                : t('民办详见各校简章', 'See individual private charters')}
                          </span>
                          {tier.surplusCount > 0 && (
                            <span className="font-medium text-[var(--c-emerald)]">
                              {t(`含 ${tier.surplusCount} 条 ≥100%`, `${tier.surplusCount} ≥100%`)}
                            </span>
                          )}
                        </div>
                      </div>

                      {tier.items.length > 0 ? (
                        <ul className="divide-y divide-[var(--c-border)]">
                          {tier.items.slice(0, 5).map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-sm first:pt-0">
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/schools/${item.row.schoolId}`}
                                  className="block truncate font-medium text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                                >
                                  {trSchool(item.row.school)} / {trMajor(item.row.major)}
                                </Link>
                                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                                  {t(`${fmt(item.plan)} 人`, `${fmt(item.plan)} seats`)}
                                  {item.row.tuitionNum ? ` / ¥${fmt(item.row.tuitionNum)}` : ''}
                                </span>
                              </div>
                              <span className={cn('tnum shrink-0 font-semibold', getRateTextClass(item.row.planRatePct))}>
                                {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '—'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="py-4 text-center text-sm text-[var(--c-muted-fg)]">
                          {t('当前赛道暂无该梯度条目', 'No programs in this tier')}
                        </p>
                      )}
                    </div>

                    {tier.count > 0 && (
                      <div className="mt-4 border-t border-[var(--c-border)] pt-2.5 text-right">
                        <ActionLink
                          href={buildEligibleUrl(
                            baseParams,
                            tier.key === 'public'
                              ? { type: '公办' }
                              : tier.key === 'valuePrivate'
                                ? { type: '民办', maxTuition: '22000' }
                                : { sort: 'rate' },
                          )}
                        >
                          {t(`在「查可报」查看全部 ${tier.count} 条`, `View all ${tier.count} in Eligibility`)}
                        </ActionLink>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
