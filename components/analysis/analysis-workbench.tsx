'use client';

// 「择校分析」核心工作台：
// 顶部控制条 + 3 格核心结论大字条（落画布无盒）+ 3 个决策视角 Tab（竞争格局 / 同考备选池 / 异动与避坑），URL 同步状态。

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegendTip } from '@/components/ui/rate-legend';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { useI18n } from '@/lib/i18n';
import { useUrlParams } from '@/lib/use-url-params';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildPlanDeltaLists,
  buildRateTiers,
  buildScopeVerificationList,
  buildTrackHistorySeries,
  buildTuitionCompetitionTiers,
} from '@/lib/zsb/analysis';
import { loadPlans, loadVocationalIndex, type AnnualRow } from '@/lib/zsb/data';
import { PROVINCE_BENCHMARK_2026, getRateVisual } from '@/lib/zsb/metrics';
import {
  buildItems,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  TRACKS,
  type PlanRow,
  type QueryFilters,
  type Track,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import {
  groupVocationalCatalog,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { AlertsTuitionTab } from './alerts-tuition-tab';
import { CompetitionTab } from './competition-tab';
import { CoursePoolTab } from './course-pool-tab';

type DecisionTab = 'competition' | 'courses' | 'alerts';

const URL_DEFAULTS = { major: '', track: '', type: '', tab: '' };
const ANALYSIS_YEAR = 2026;
const VALID_TABS: DecisionTab[] = ['competition', 'courses', 'alerts'];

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
  const { t, fmt, locale, isEn, trTrack, trCourse, trJuniorMajor } = useI18n();
  const { params, update, ready: urlReady, externalSeq } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);

  const [juniorMajor, setJuniorMajor] = useState('');
  const [track, setTrack] = useState<Track>('regular');
  const [schoolType, setSchoolType] = useState<QueryFilters['schoolType']>('all');
  const [activeTab, setActiveTab] = useState<DecisionTab>('competition');

  useEffect(() => {
    let alive = true;
    loadVocationalIndex()
      .then((idx) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(idx.items));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady || !prefsReady) return;
    const m = params.major || prefs.juniorMajor || '';
    const tr = (params.track as Track) || prefs.track || 'regular';
    const st = (params.type as QueryFilters['schoolType']) || 'all';
    const nextTab = VALID_TABS.includes(params.tab as DecisionTab)
      ? (params.tab as DecisionTab)
      : 'competition';
    if (params.major && params.major !== prefs.juniorMajor) {
      setPrefs({ juniorMajor: params.major });
    }
    setJuniorMajor(m);
    setTrack(tr);
    setSchoolType(st);
    setActiveTab(nextTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlReady, prefsReady, externalSeq]);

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

  const scopeVerify = useMemo(() => buildScopeVerificationList(allItems, juniorMajor), [allItems, juniorMajor]);
  const trackHistory = useMemo(() => buildTrackHistorySeries(matchedItems, annual), [matchedItems, annual]);

  const handleMajorCommit = (next: string) => {
    setJuniorMajor(next);
    setPrefs({ juniorMajor: next });
    update({ major: next });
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
  const handleTabChange = (next: string) => {
    const tab = VALID_TABS.includes(next as DecisionTab) ? (next as DecisionTab) : 'competition';
    setActiveTab(tab);
    update({ tab: tab === 'competition' ? '' : tab });
  };

  const trackShort = isEn ? trTrack(track) : (TRACKS.find((tr) => tr.value === track)?.short ?? '普通');
  const baseParams = { major: juniorMajor, track, type: schoolType };
  const buildEligibleHref = (extra?: Record<string, string>) => buildEligibleUrl(baseParams, extra);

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

  const overallRv = getRateVisual(diag.weightedRatePct, locale);
  const topCluster = courseClusters[0] ?? null;
  const totalAlerts =
    deltaLists.expanded.length +
    deltaLists.shrunk.length +
    stabilityWarnings.length +
    scopeVerify.vague.length +
    scopeVerify.unavailable.length;

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* 顶部简洁控制条 */}
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={handleMajorCommit}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel={t('生成分析', 'Analyze')}
        extraControls={
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:contents">
            <div className="min-w-0">
              <p className="mb-1 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('考生类别', 'Track')}</p>
              <div className="w-full sm:w-auto">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={handleTrackChange}
                  mobileBlock
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
            </div>
            <div className="min-w-0 sm:shrink-0">
              <p className="mb-1 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('办学导向', 'School Type')}</p>
              <div className="w-full sm:w-auto">
                <Segmented<QueryFilters['schoolType']>
                  size="large"
                  value={schoolType}
                  onChange={handleSchoolTypeChange}
                  mobileBlock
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
          <p className="text-xs text-[var(--c-muted-fg)]">
            {t(
              '当前展示全省 2026 基准分析，选择上方专科专业后即切换为专属赛道诊断。',
              'Showing 2026 provincial baseline. Pick your associate major above for a personalized diagnosis.',
            )}
          </p>
        }
      />

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="space-y-5">
          <div className="civic-card p-5"><Skeleton rows={3} /></div>
          <div className="civic-card p-5"><Skeleton rows={5} /></div>
        </div>
      ) : matchedItems.length === 0 ? (
        <EmptyState
          title={t('当前条件下暂无确定可报计划', 'No confirmed eligible plans under current filters')}
          description={t(
            '可切换「全部」办学导向、尝试其他考生类别，或前往查可报查看待核实清单。',
            'Try switching School Type to All, changing Track, or checking the Verify list in Eligibility.',
          )}
          action={
            <div className="flex justify-center gap-2">
              {schoolType !== 'all' && (
                <Button variant="secondary" onClick={() => handleSchoolTypeChange('all')}>
                  {t('看全部院校', 'Show All Schools')}
                </Button>
              )}
              <Link href={buildEligibleHref()}>
                <Button variant="navy">{t('去「查可报」查看', 'Open Eligibility')}</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* 3 格核心结论大字条（落画布无白卡，极细竖线分隔） */}
          <section aria-label={t('核心择校结论', 'Key Takeaways')} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-lg font-semibold text-[var(--c-fg)]">
                  {juniorMajor.trim()
                    ? t(`「${juniorMajor.trim()}」赛道核心结论`, `${trJuniorMajor(juniorMajor.trim())} · Key Takeaways`)
                    : t('全省 2026 招考基准结论', '2026 Provincial Baseline Takeaways')}
                </h2>
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  {t(
                    `${trackShort} · ${queryResult.schools} 校 · ${matchedItems.length} 条 · 计划 ${fmt(queryResult.seats)} 人`,
                    `${trackShort} · ${queryResult.schools} schools · ${matchedItems.length} plans · ${fmt(queryResult.seats)} seats`,
                  )}
                </span>
              </div>
              <Link href={buildEligibleHref()}>
                <Button variant="outline" size="small" icon={<ChevronRight size={14} strokeWidth={1.85} aria-hidden />} iconPosition="right">
                  {t('去「查可报」核对明细', 'View Full Plan List')}
                </Button>
              </Link>
            </div>

            {isRegularRateRef && (
              <Banner
                type="info"
                description={
                  <span className="text-sm">
                    {t(
                      `当前为「${trackShort}」赛道，省平台仅公示普通考生网报数；下方计划/报名比按普通考生口径供参考。`,
                      `Track "${trackShort}" selected; provincial applicant counts are published for Regular candidates only.`,
                    )}
                  </span>
                }
              />
            )}

            <div className="tnum grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {/* 结论 1：我的公办席位 */}
              <div className="civic-card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                  <span className="whitespace-nowrap">{t('公办席位占比', 'Public Seat Share')}</span>
                  <span className="whitespace-nowrap">{t(`全省 ${PROVINCE_BENCHMARK_2026.publicSharePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.publicSharePct}%`)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-bold tracking-tight text-[var(--c-fg)]">
                    {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                  </span>
                  {pubShareDelta !== null && pubShareDelta !== 0 && (
                    <span
                      className={cn(
                        'rounded-sm px-1.5 py-0.5 text-xs font-semibold',
                        pubShareDelta > 0
                          ? 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
                          : 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
                      )}
                    >
                      {pubShareDelta > 0 ? `+${pubShareDelta}pp` : `${pubShareDelta}pp`}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[var(--c-fg-sub)]">
                  {t(
                    `公办 ${diag.publicSchools} 校 (${fmt(diag.publicSeats)} 人) · 民办 ${diag.privateSchools} 校 (${fmt(diag.privateSeats)} 人)`,
                    `Public ${diag.publicSchools} (${fmt(diag.publicSeats)}) · Private ${diag.privateSchools} (${fmt(diag.privateSeats)})`,
                  )}
                </p>
              </div>

              {/* 结论 2：赛道加权报录比 vs 全省基准 */}
              <div className="civic-card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <span>{t('加权计划/报名比', 'Weighted Ratio')}</span>
                    <RateLegendTip />
                  </span>
                  <span className="whitespace-nowrap">{t(`全省 ${PROVINCE_BENCHMARK_2026.overallRatePct}%`, `Prov ${PROVINCE_BENCHMARK_2026.overallRatePct}%`)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className={cn('text-2xl font-bold tracking-tight', overallRv.textClass)}>
                    {diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}
                  </span>
                  {diag.weightedRatePct != null && (
                    <span className={cn('rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 text-xs font-semibold', overallRv.textClass)}>
                      {overallRv.label}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[var(--c-fg-sub)]">
                  {t(
                    `公办 ${diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'}（全省 ${PROVINCE_BENCHMARK_2026.publicRatePct}%） · 民办 ${diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}`,
                    `Pub ${diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'} (Prov ${PROVINCE_BENCHMARK_2026.publicRatePct}%) · Pri ${diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}`,
                  )}
                </p>
              </div>

              {/* 结论 3：最大公约数同考科目 */}
              <div className="civic-card p-4 sm:col-span-2 sm:p-5 lg:col-span-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                  <span className="whitespace-nowrap">{t('最大公约数同考科目', 'Top Shared Exam')}</span>
                  {courseClusters.length > 0 && (
                    <span className="whitespace-nowrap">{t(`共 ${courseClusters.length} 门`, `${courseClusters.length} total`)}</span>
                  )}
                </div>
                {topCluster ? (
                  <>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <button
                        type="button"
                        onClick={() => handleTabChange('courses')}
                        className="cursor-pointer truncate text-left text-2xl font-bold tracking-tight text-[var(--c-navy)] transition-colors hover:text-[var(--c-accent)] dark:text-[var(--c-accent)]"
                        title={trCourse(topCluster.course)}
                      >
                        {trCourse(topCluster.course)}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--c-fg-sub)]">
                      {t(
                        `覆盖 ${topCluster.schools} 校（公 ${topCluster.publicSchools} / 民 ${topCluster.privateSchools}）· ${fmt(topCluster.seats)} 人`,
                        `${topCluster.schools} schools (${topCluster.publicSchools}P / ${topCluster.privateSchools}V) · ${fmt(topCluster.seats)} seats`,
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--c-fg)]">
                      {fmt(queryResult.seats)}
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--c-fg-sub)]">
                      {t('当前筛选条件下暂未提取到具体专业课名', 'No specific exam subject names extracted')}
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* 3 个决策视角 Tab（URL 同步，一次聚焦一个核心问题） */}
          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            ariaLabel={t('择校决策视角', 'Decision Analysis Perspectives')}
            items={[
              {
                key: 'competition',
                label: t('1. 竞争格局', '1. Competition'),
                content: (
                  <CompetitionTab
                    rateTiers={rateTiers}
                    totalMatched={matchedItems.length}
                    isProvinceMode={isProvinceMode}
                    chartRows={chartRows}
                    latestYear={latestAnnual?.year ?? ANALYSIS_YEAR}
                  />
                ),
              },
              {
                key: 'courses',
                label: t(`2. 同考备选池 (${courseClusters.length})`, `2. Shared-Exam Pool (${courseClusters.length})`),
                content: (
                  <CoursePoolTab
                    courseClusters={courseClusters}
                    structureStats={structureStats}
                    trackShort={trackShort}
                    buildEligibleHref={buildEligibleHref}
                  />
                ),
              },
              {
                key: 'alerts',
                label: t(`3. 异动与避坑 (${totalAlerts})`, `3. Alerts & Tuition (${totalAlerts})`),
                content: (
                  <AlertsTuitionTab
                    deltaLists={deltaLists}
                    stabilityWarnings={stabilityWarnings}
                    lowCompOpportunities={lowCompOpportunities}
                    scopeVerify={scopeVerify}
                    tuitionTiers={tuitionTiers}
                    totalSeats={queryResult.seats}
                    buildEligibleHref={buildEligibleHref}
                  />
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
