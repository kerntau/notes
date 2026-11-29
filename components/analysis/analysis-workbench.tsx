'use client';

// 「择校分析」核心工作台：无对比篮，专注个人赛道格局诊断、同考科目最大公约数矩阵、考试结构杠杆、避坑预警与学费×竞争度梯度。

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  Empty,
  Progress,
  Segmented,
  Skeleton,
  Tabs,
  Tag,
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
  const { t, fmt, locale, isEn, trTrack } = useI18n();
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

  const rateTiers = useMemo(() => buildRateTiers(matchedItems), [matchedItems]);
  const courseClusters = useMemo(() => buildCourseClusters(matchedItems), [matchedItems]);
  const structureStats = useMemo(() => buildExamStructureStats(matchedItems), [matchedItems]);
  const deltaLists = useMemo(() => buildPlanDeltaLists(matchedItems, 20), [matchedItems]);
  const tuitionTiers = useMemo(() => buildTuitionCompetitionTiers(matchedItems), [matchedItems]);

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

  const tierTitleEn: Record<string, { title: string; subtitle: string }> = {
    public: { title: 'Public (Best Value)', subtitle: 'Standard ¥4k–5.85k/yr tuition; tighter competition.' },
    valuePrivate: { title: 'Mid-Tuition Private', subtitle: 'Private colleges ≤ ¥22k/yr balancing cost and odds.' },
    relaxedPrivate: { title: 'High-Odds Safety Net', subtitle: 'Relaxed ratio ≥ 65% or quota-surplus safety choices.' },
  };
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
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCourseExpand(c.course)}
            className="text-left text-sm font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {c.course}
          </button>
          {c.hasMath && <Tag color="orange" className="m-0 text-xs">{t('高数类', 'Math')}</Tag>}
        </div>
      ),
    },
    {
      title: t('覆盖院校', 'Schools'),
      key: 'schools',
      width: 144,
      render: (_, c) => (
        <span className="tnum text-xs">
          <strong className="text-[var(--c-fg)]">{t(`${c.schools} 校`, `${c.schools}`)}</strong>
          <span className="ml-1 hidden text-[var(--c-muted-fg)] sm:inline">
            {t(`(公${c.publicSchools}·民${c.privateSchools})`, `(${c.publicSchools} Pub · ${c.privateSchools} Pri)`)}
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
        <span className="tnum text-xs">
          <strong className="font-mono text-sm text-[var(--c-fg)]">{fmt(c.seats)}</strong>
          {!isEn && <span className="ml-1 text-[var(--c-muted-fg)]">人</span>}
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
            <span className={cn('tnum cursor-help font-mono text-sm font-bold', rv.textClass)}>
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
      width: 120,
      responsive: ['md'],
      render: (_, c) => (
        <span className="tnum text-xs text-[var(--c-fg-sub)]">
          {t(`稳定 ${c.stableCount}/${c.rows}`, `Stable ${c.stableCount}/${c.rows}`)}
          {c.changedCount > 0 && (
            <Tag color="orange" className="ml-1.5 mr-0 text-xs">{t(`变 ${c.changedCount}`, `Δ${c.changedCount}`)}</Tag>
          )}
        </span>
      ),
    },
    {
      title: t('操作', 'Actions'),
      key: 'act',
      align: 'right',
      width: 136,
      render: (_, c) => {
        const expanded = expandedCourses.includes(c.course);
        return (
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <Button
              type="link"
              size="small"
              onClick={() => toggleCourseExpand(c.course)}
              icon={expanded ? <ChevronUp size={13} strokeWidth={1.85} aria-hidden /> : <ChevronDown size={13} strokeWidth={1.85} aria-hidden />}
              className="px-1 text-xs"
            >
              {expanded ? t('收起', 'Hide') : t('梯度', 'Schools')}
            </Button>
            <Link
              href={buildEligibleUrl(baseParams, { course: c.course })}
              className="hidden text-xs font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)] sm:inline"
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
    <div className="space-y-4 sm:space-y-5">
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={handleMajorCommit}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel={t('生成分析', 'Analyze')}
        extraControls={
          <>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('考生类别', 'Candidate Track')}</p>
              <div className="scroll-x-thin max-w-full">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={handleTrackChange}
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
            </div>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('办学导向', 'School Type')}</p>
              <Segmented<QueryFilters['schoolType']>
                size="large"
                value={schoolType}
                onChange={handleSchoolTypeChange}
                options={[
                  { value: 'all', label: t('全部', 'All') },
                  { value: '公办', label: t('公办', 'Public') },
                  { value: '民办', label: t('民办', 'Private') },
                ]}
              />
            </div>
          </>
        }
        emptyHint={
          <Alert
            type="info"
            showIcon
            title={
              <span className="text-xs">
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
        <div className="space-y-4">
          <Card><Skeleton active paragraph={{ rows: 4 }} /></Card>
          <Card><Skeleton active paragraph={{ rows: 5 }} /></Card>
        </div>
      ) : matchedItems.length === 0 ? (
        <Card>
          <Empty
            description={
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--c-fg)]">
                  {t('当前条件下暂无确定可报计划', 'No confirmed eligible plans under current filters')}
                </p>
                <p className="text-xs text-[var(--c-muted-fg)]">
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
        </Card>
      ) : (
        <>
          {/* 1. 赛道格局诊断 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <TrendingUp size={16} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                <span>
                  {juniorMajor.trim()
                    ? t(`「${juniorMajor.trim()}」赛道格局诊断`, `Track Diagnosis: ${juniorMajor.trim()}`)
                    : t('全省 2026 招考格局诊断', '2026 Provincial Admissions Baseline')}
                </span>
                <Tag color="blue" className="tnum m-0 text-xs">
                  {t(
                    `${trackShort} · ${queryResult.schools} 校 · ${matchedItems.length} 条 · ${fmt(queryResult.seats)} 人`,
                    `${trackShort} · ${queryResult.schools} schools · ${matchedItems.length} plans · ${fmt(queryResult.seats)} seats`,
                  )}
                </Tag>
              </div>
            }
            extra={
              <Link href={buildEligibleUrl(baseParams)}>
                <Button type="primary" ghost size="small" icon={<ChevronRight size={14} strokeWidth={1.85} aria-hidden />} iconPlacement="end">
                  {t('去「查可报」核对', 'Check Eligibility')}
                </Button>
              </Link>
            }
          >
            <div className="space-y-4 sm:space-y-5">
              {isRegularRateRef && (
                <Alert
                  type="info"
                  showIcon
                  title={
                    <span className="text-xs">
                      {t(
                        `当前为「${trackShort}」赛道，省平台仅公示普通考生网报数；下方计划/报名比按普通考生口径供参考。`,
                        `Track "${trackShort}" selected; provincial online applicants are published for Regular candidates only—ratios below use Regular figures as reference.`,
                      )}
                    </span>
                  }
                />
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                <StatTile
                  variant="bordered"
                  label={t('公办席位占比', 'Public Seat Share')}
                  extra={<span className="hidden sm:inline">{t(`全省 ${PROVINCE_BENCHMARK_2026.publicSharePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.publicSharePct}%`)}</span>}
                  value={
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span>{diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}</span>
                      {pubShareDelta !== null && pubShareDelta !== 0 && (
                        <span
                          className={cn(
                            'font-sans text-xs font-semibold',
                            pubShareDelta > 0 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]',
                          )}
                        >
                          {pubShareDelta > 0 ? `+${pubShareDelta}pp` : `${pubShareDelta}pp`}
                        </span>
                      )}
                    </div>
                  }
                  sub={t(
                    `公 ${diag.publicSchools} 校 ${fmt(diag.publicSeats)} · 民 ${diag.privateSchools} 校 ${fmt(diag.privateSeats)}`,
                    `Pub ${diag.publicSchools} (${fmt(diag.publicSeats)}) · Pri ${diag.privateSchools} (${fmt(diag.privateSeats)})`,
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
                      variant="bordered"
                      label={kpi.title}
                      extra={<span className="hidden sm:inline">{kpi.bench}</span>}
                      value={
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={rv.textClass}>{kpi.rate != null ? `${kpi.rate}%` : '—'}</span>
                          {kpi.rate != null && (
                            <Tag color={rv.tagColor} className="m-0 font-sans text-xs font-normal">{rv.label}</Tag>
                          )}
                        </div>
                      }
                      sub={kpi.sub}
                    />
                  );
                })}
              </div>

              {/* 报录比四梯队分布 */}
              <div className="space-y-2.5 rounded-md border border-[var(--c-border)] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--c-fg)]">{t('计划/报名比四梯队分布', 'Competition Tier Distribution')}</span>
                  <RateLegend />
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  {rateTiers.map((tier) => {
                    const share = matchedItems.length
                      ? Math.round((tier.count / matchedItems.length) * 100)
                      : 0;
                    return (
                      <div
                        key={tier.level}
                        className="tnum rounded-md bg-[var(--c-bg)] px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-fg)]">
                            <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', tier.dotClass)} aria-hidden />
                            {isEn ? (rateLevelLabelEn[tier.level] ?? tier.label) : tier.label}
                          </span>
                          <span className="font-mono text-[var(--c-muted-fg)]">{share}%</span>
                        </div>
                        <p className="mt-1.5 font-mono text-base font-bold text-[var(--c-fg)]">
                          {tier.count}{' '}
                          <span className="font-sans text-xs font-normal text-[var(--c-muted-fg)]">
                            {t(`条 · ${fmt(tier.seats)} 人`, `plans · ${fmt(tier.seats)}`)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[var(--c-muted-fg)]">
                          {t(`公 ${tier.publicCount} · 民 ${tier.privateCount}`, `Pub ${tier.publicCount} · Pri ${tier.privateCount}`)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 个人赛道历年计划演变图（叠加 POLICY_MARK_LINES） */}
              <div className="space-y-3 rounded-md border border-[var(--c-border)] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--c-fg)]">
                      {isProvinceMode
                        ? t('全省历年普通计划构成（2016—2026）', 'Provincial Regular Quota Composition (2016–2026)')
                        : t(
                            `当前赛道历年招生演变（${chartRows[0]?.year ?? 2016}—${latestAnnual?.year ?? 2026}）`,
                            `Track Historical Evolution (${chartRows[0]?.year ?? 2016}–${latestAnnual?.year ?? 2026})`,
                          )}
                    </h3>
                    <p className="text-xs text-[var(--c-muted-fg)]">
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
                  height={244}
                  unit="人"
                  rightUnit={historyChartMode === 'demand' ? (isProvinceMode ? '%' : '人') : undefined}
                  markLines={getPolicyMarkLines(locale)}
                  xData={chartRows.map((r) => r.year)}
                  series={
                    historyChartMode === 'split'
                      ? [
                          { name: t('公办计划', 'Public Quota'), data: chartRows.map((r) => r.publicPlan), type: 'bar', stack: 'h', color: '#0f8564' },
                          { name: t('民办计划', 'Private Quota'), data: chartRows.map((r) => r.privatePlan), type: 'bar', stack: 'h', color: '#9fb3d1' },
                        ]
                      : isProvinceMode
                        ? [
                            { name: t('公办普通计划', 'Public Regular'), data: chartRows.map((r) => r.publicPlan), type: 'bar', color: '#0f8564' },
                            { name: t('公办占比', 'Public Share'), data: chartRows.map((r) => r.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
                          ]
                        : [
                            { name: t('赛道总计划', 'Track Quota'), data: chartRows.map((r) => r.publicPlan + r.privatePlan), type: 'bar', color: '#1c5bd6' },
                            { name: t('可比普通报名人数', 'Comparable Apps'), data: chartRows.map((r) => r.applicants), type: 'line', color: '#d46b17' },
                          ]
                  }
                />
              </div>
            </div>
          </Card>

          {/* 2. 同考科目备选矩阵 */}
          <Card
            styles={{ body: { padding: 0 } }}
            title={
              <div className="flex flex-wrap items-center gap-2">
                <Layers size={16} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                <span>{t('同考专业课备选矩阵', 'Shared-Exam Backup Matrix')}</span>
                <Tag color="blue" className="tnum m-0 text-xs">{t(`${courseClusters.length} 门专业课`, `${courseClusters.length} subjects`)}</Tag>
              </div>
            }
            extra={
              <span className="hidden text-xs text-[var(--c-muted-fg)] md:inline">
                {t('优先覆盖多校的通用科目，网报期可低成本切换冲刺/保底校', 'Prioritize common subjects shared by multiple schools for flexible pivoting')}
              </span>
            }
          >
            {courseClusters.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--c-muted-fg)]">
                {t('当前筛选条目暂未采集到具体专业课名称。', 'No specific major exam subjects found for current filters.')}
              </div>
            ) : (
              <>
                <DataTable<CourseCluster>
                  flush
                  rowKey="course"
                  columns={courseColumns}
                  dataSource={visibleClusters}
                  expandable={{
                    expandedRowKeys: expandedCourses,
                    showExpandColumn: false,
                    expandedRowRender: (cluster) => (
                      <div className="soft-fade sticky left-0 max-w-[calc(100vw-56px)] space-y-2.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 md:static md:max-w-none">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[var(--c-fg)]">
                            {t(
                              `同考「${cluster.course}」院校梯度（公办优先 · 共 ${cluster.items.length} 条）`,
                              `Schools sharing "${cluster.course}" (Public first · ${cluster.items.length} plans)`,
                            )}
                          </span>
                          <ActionLink href={buildEligibleUrl(baseParams, { course: cluster.course })}>
                            {t('在「查可报」查看', 'View in Eligibility')}
                          </ActionLink>
                        </div>
                        <div className="grid gap-2 md:grid-cols-2">
                          {cluster.items.map((item) => (
                            <CourseSchoolCard key={item.id} item={item} showMajor surface="card" />
                          ))}
                        </div>
                      </div>
                    ),
                  }}
                />
                {courseClusters.length > 12 && (
                  <div className="flex justify-center border-t border-[var(--c-border)] py-2.5">
                    <Button type="link" size="small" onClick={() => setShowAllCourses((v) => !v)}>
                      {showAllCourses
                        ? t('收起至前 12 门', 'Collapse to top 12')
                        : t(`展开全部 ${courseClusters.length} 门专业课`, `Show all ${courseClusters.length} subjects`)}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>

          {/* 3. 考试结构分析 */}
          <Card
            title={t('考试结构分析', 'Exam Structure Breakdown')}
            extra={<span className="hidden text-xs text-[var(--c-muted-fg)] sm:inline">{t('英语权重 · 专业课门数 · 是否考高数', 'English Weight · Exam Count · Advanced Math')}</span>}
          >
            <div className="grid gap-4 lg:grid-cols-3">
              {[
                { title: t('卷面总分与英语权重分层', 'Score & English Weight Tiers'), items: structureStats.scoreTiers },
                { title: t('专业课门数分层', 'Major Exam Count'), items: structureStats.courseCountTiers },
                { title: t('高等数学维度', 'Advanced Math Requirement'), items: structureStats.mathTiers },
              ].map((group) => (
                <div key={group.title} className="space-y-2.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                  <h3 className="text-sm font-bold text-[var(--c-fg)]">{group.title}</h3>
                  <div className="space-y-2">
                    {group.items.map((b) => {
                      const rv = getRateVisual(b.weightedRatePct, locale);
                      return (
                        <div
                          key={b.key}
                          className="rounded-md border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-[var(--c-fg)]">{b.label}</span>
                            <span className={cn('tnum shrink-0 font-mono font-bold', rv.textClass)}>
                              {b.weightedRatePct != null ? `${b.weightedRatePct}%` : '—'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[var(--c-muted-fg)]">{b.hint}</p>
                          <div className="tnum mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[var(--c-fg-sub)]">
                              <strong className="text-[var(--c-fg)]">{b.schools}</strong> {t('校', 'schools')} ·{' '}
                              <strong className="text-[var(--c-fg)]">{fmt(b.seats)}</strong> {t('人', 'seats')}
                              <span className="ml-1 text-[var(--c-muted-fg)]">
                                {t(`(公${b.publicCount}/民${b.privateCount})`, `(${b.publicCount} Pub / ${b.privateCount} Pri)`)}
                              </span>
                            </span>
                            {b.count > 0 && (
                              <ActionLink href={buildEligibleUrl(baseParams, b.eligibleParams)}>
                                {t('对应筛选', 'Filter')}
                              </ActionLink>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* 4. 稳定性与避坑预警 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle size={16} strokeWidth={1.85} className="shrink-0 text-[var(--c-amber)]" aria-hidden />
                <span>{t('稳定性与风险预警', 'Stability & Risk Alerts')}</span>
              </div>
            }
          >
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
                    <div className="grid gap-4 lg:grid-cols-2">
                      {[
                        { title: t('2025 → 2026 扩招榜', '2025 → 2026 Expansions'), rows: deltaLists.expanded, isExpand: true },
                        { title: t('2025 → 2026 缩招预警', '2025 → 2026 Contractions'), rows: deltaLists.shrunk, isExpand: false },
                      ].map((col) => (
                        <div key={col.title} className="rounded-md border border-[var(--c-border)]">
                          <div className="border-b border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2 text-xs font-bold text-[var(--c-fg)]">
                            {col.title}
                          </div>
                          {col.rows.length === 0 ? (
                            <p className="p-4 text-xs text-[var(--c-muted-fg)]">{t('当前赛道无显著同比异动', 'No significant YoY shifts in this track')}</p>
                          ) : (
                            <ul className="divide-y divide-[var(--c-border)]">
                              {col.rows.map((d) => (
                                <li key={d.item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Link href={`/schools/${d.item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                        {d.item.row.school}
                                      </Link>
                                      <span className="text-[var(--c-muted-fg)]">/</span>
                                      <Link href={`/majors/${d.item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                        {d.item.row.major}
                                      </Link>
                                      <SchoolTypeTag type={d.item.row.type} />
                                    </div>
                                    <p className="tnum mt-0.5 text-[var(--c-muted-fg)]">
                                      2025 {fmt(d.prevPlan)}{t(' 人', '')} → 2026 {fmt(d.curPlan)}{t(' 人', '')}
                                    </p>
                                  </div>
                                  <Tag color={col.isExpand ? 'green' : 'orange'} className="tnum m-0 shrink-0 font-mono text-xs font-semibold">
                                    {d.delta > 0 ? `+${d.delta}` : d.delta}{t(' 人', '')}
                                    {d.yoyPct != null ? ` (${d.yoyPct > 0 ? `+${d.yoyPct}%` : `${d.yoyPct}%`})` : ''}
                                  </Tag>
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
                      <p className="py-4 text-xs text-[var(--c-muted-fg)]">
                        {t('近 2—3 年专业课与教材均保持稳定，暂无变动预警。', 'Exam subjects and textbooks have remained stable over the past 2–3 years.')}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                        {stabilityWarnings.slice(0, 40).map((item) => {
                          const meta = getStabilityMeta(item.row.examStability, item.row.examStabilityNote, locale);
                          return (
                            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:px-4 sm:py-3">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                    {item.row.school}
                                  </Link>
                                  <span className="text-[var(--c-muted-fg)]">/</span>
                                  <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                    {item.row.major}
                                  </Link>
                                  {meta && <Tag color={meta.color} className="m-0 text-xs">{meta.label}</Tag>}
                                  <SchoolTypeTag type={item.row.type} />
                                </div>
                                <p className="text-[var(--c-fg-sub)]">
                                  {item.row.examStabilityNote ?? meta?.tip}
                                  {item.courses.length > 0 && t(` · 2026 科目：${item.courses.join(' + ')}`, ` · 2026 Exam: ${item.courses.join(' + ')}`)}
                                </p>
                              </div>
                              <span className="tnum shrink-0 font-mono font-semibold text-[var(--c-fg)]">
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
                          <span className="text-xs">
                            {t(
                              '计划/报名比 ≥ 100% 表示网报人数少于计划数，过双单科 30% 控制线后首轮大概率录取。',
                              'Quota/applicant ratio ≥ 100% means fewer applicants than seats—passing the dual 30% floor gives high first-round admission odds.',
                            )}
                          </span>
                        }
                      />
                      {lowCompOpportunities.length === 0 ? (
                        <p className="py-4 text-xs text-[var(--c-muted-fg)]">
                          {t('当前筛选条件下暂无计划/报名比 ≥ 65% 的条目。', 'No programs with quota/applicant ratio ≥ 65% under current filters.')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                          {lowCompOpportunities.slice(0, 40).map((item) => {
                            const rv = getRateVisual(item.row.planRatePct, locale);
                            return (
                              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:px-4 sm:py-3">
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                      {item.row.school}
                                    </Link>
                                    <span className="text-[var(--c-muted-fg)]">/</span>
                                    <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                      {item.row.major}
                                    </Link>
                                    <SchoolTypeTag type={item.row.type} />
                                    <Tag color={rv.tagColor} className="m-0 text-xs">{rv.label}</Tag>
                                  </div>
                                  <p className="tnum text-[var(--c-muted-fg)]">
                                    {item.courses.length ? item.courses.join(' + ') : t('科目未公布', 'Subjects N/A')}
                                    {' · '}
                                    {item.row.tuitionNum
                                      ? t(`¥${fmt(item.row.tuitionNum)}/年`, `¥${fmt(item.row.tuitionNum)}/yr`)
                                      : (item.row.tuition || t('学费见简章', 'See charter'))}
                                  </p>
                                </div>
                                <div className="tnum shrink-0 text-right">
                                  <span className={cn('font-mono text-sm font-bold', rv.textClass)}>
                                    {item.row.planRatePct}%
                                  </span>
                                  <p className="text-[var(--c-muted-fg)]">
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
                          <span className="text-xs">
                            {t(
                              '以下简章使用「相同或相近专业」、附带前置条件或暂未公布范围，填报前请致电高校招办确认。',
                              'These charters use vague wording ("related majors"), extra prerequisites, or unpublished scope—verify with the university before applying.',
                            )}
                          </span>
                        }
                      />
                      {scopeVerify.vague.length + scopeVerify.unavailable.length === 0 ? (
                        <p className="py-4 text-xs text-[var(--c-muted-fg)]">
                          {t('当前无模糊或未公布口径条目。', 'No ambiguous or unpublished scope entries.')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                          {[
                            ...scopeVerify.vague.map((item) => ({ item, isVague: true })),
                            ...scopeVerify.unavailable.map((item) => ({ item, isVague: false })),
                          ]
                            .slice(0, 40)
                            .map(({ item, isVague }) => (
                              <li key={`${isVague ? 'v' : 'u'}-${item.id}`} className="space-y-1 px-3.5 py-2.5 text-xs sm:px-4 sm:py-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                      {item.row.school}
                                    </Link>
                                    <span className="text-[var(--c-muted-fg)]">/</span>
                                    <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                      {item.row.major}
                                    </Link>
                                    <Tag color={isVague ? 'orange' : 'default'} className="m-0 text-xs">
                                      {isVague ? t('模糊/前置条件', 'Ambiguous') : t('范围未公布', 'Unspecified')}
                                    </Tag>
                                  </div>
                                  <span className="tnum font-mono font-semibold text-[var(--c-fg)]">{t(`${fmt(item.plan)} 人`, fmt(item.plan))}</span>
                                </div>
                                {item.row.scope && (
                                  <p className="text-[var(--c-muted-fg)]">{t('简章原文：', 'Charter text: ')}{item.row.scope}</p>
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
          </Card>

          {/* 5. 竞争度 × 学费梯度画像 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <ShieldCheck size={16} strokeWidth={1.85} className="shrink-0 text-[var(--c-emerald)]" aria-hidden />
                <span>{t('竞争度 × 学费梯度速览', 'Competition × Tuition Tiers')}</span>
              </div>
            }
          >
            <div className="grid gap-4 lg:grid-cols-3">
              {tuitionTiers.map((tier) => {
                const rv = getRateVisual(tier.weightedRatePct, locale);
                const share = queryResult.seats > 0 ? Math.round((tier.seats / queryResult.seats) * 100) : 0;
                const enMeta = tierTitleEn[tier.key];
                return (
                  <div key={tier.key} className="flex flex-col justify-between rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-4">
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[var(--c-fg)]">{isEn && enMeta ? enMeta.title : tier.title}</h3>
                          <span className={cn('tnum font-mono text-sm font-bold', rv.textClass)}>
                            {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[var(--c-muted-fg)]">{isEn && enMeta ? enMeta.subtitle : tier.subtitle}</p>
                      </div>

                      <div className="tnum space-y-1.5 rounded-md bg-[var(--c-card)] px-3 py-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--c-muted-fg)]">{t('涵盖规模', 'Coverage')}</span>
                          <span className="font-semibold text-[var(--c-fg)]">
                            {t(
                              `${tier.schools} 校 · ${tier.count} 条 · ${fmt(tier.seats)} 人`,
                              `${tier.schools} schools · ${tier.count} plans · ${fmt(tier.seats)}`,
                            )}
                          </span>
                        </div>
                        <Progress
                          percent={share}
                          showInfo={false}
                          size={['100%', 5]}
                          strokeColor={tier.key === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)'}
                          railColor="var(--c-surface)"
                          className="!m-0 !leading-none"
                        />
                        <div className="flex items-center justify-between text-[var(--c-muted-fg)]">
                          <span>
                            {tier.tuitionRange
                              ? t(`已标学费 ¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`, `Tuition ¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`)
                              : tier.key === 'public'
                                ? t('公办标准学费 4,000–5,850 元/年', 'Public standard ¥4,000–5,850/yr')
                                : t('民办详见各校简章', 'See individual private charters')}
                          </span>
                          {tier.surplusCount > 0 && (
                            <span className="font-semibold text-[var(--c-emerald)]">
                              {t(`含 ${tier.surplusCount} 条 ≥100%`, `${tier.surplusCount} ≥100%`)}
                            </span>
                          )}
                        </div>
                      </div>

                      {tier.items.length > 0 ? (
                        <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                          {tier.items.slice(0, 5).map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/schools/${item.row.schoolId}`}
                                  className="block truncate font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                                >
                                  {item.row.school} · {item.row.major}
                                </Link>
                                <span className="tnum text-[var(--c-muted-fg)]">
                                  {t(`${fmt(item.plan)} 人`, `${fmt(item.plan)} seats`)}
                                  {item.row.tuitionNum ? ` · ¥${fmt(item.row.tuitionNum)}` : ''}
                                </span>
                              </div>
                              <span className={cn('tnum shrink-0 font-mono font-bold', getRateTextClass(item.row.planRatePct))}>
                                {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '—'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="rounded-md bg-[var(--c-card)] px-3 py-4 text-center text-xs text-[var(--c-muted-fg)]">
                          {t('当前赛道暂无该梯度条目', 'No programs in this tier')}
                        </p>
                      )}
                    </div>

                    {tier.count > 0 && (
                      <div className="mt-3 pt-2 text-right">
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
          </Card>
        </>
      )}
    </div>
  );
}
