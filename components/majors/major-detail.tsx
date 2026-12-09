'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleItem } from '@/components/ui/collapsible';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { PageShell } from '@/components/ui/page-shell';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { useI18n } from '@/lib/i18n';
import { loadVocationalIndex, type MajorEntity } from '@/lib/zsb/data';
import { buildCourseClusters, buildTuitionCompetitionTiers } from '@/lib/zsb/analysis';
import { getPolicyMarkLines, getRateTextClass, getRateVisual } from '@/lib/zsb/metrics';
import { cleanCourse, computeEnglishWeight, type PlanRow, type QueryItem } from '@/lib/zsb/query';
import { getMajorTheme } from '@/lib/zsb/school-themes';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { SchoolTypeTag, buildRateScopeNote } from '@/components/zsb/plan-badges';
import { CourseSchoolCard, PlanRowItem } from '@/components/zsb/plan-item';

type MatrixMetric = 'plan' | 'applicants' | 'rate';

type MajorMatrixRow = {
  schoolId: string;
  school: string;
  badge: string | null;
  type: string | null;
  location: string | null;
  activeInLatest: boolean;
  lastYear: number;
  byYear: Record<number, { plan: number | null; applicants: number | null; rate: number | null }>;
  latestVal: number;
};

export type RelatedMajorLink = {
  id: string;
  name: string;
  majorCategory: string | null;
  latestSchoolCount: number;
  latestPublicSchools: number;
  latestPlan: number | null;
  latestPlanRate: number | null;
};

export function MajorDetail({
  entity,
  latestYear,
  plansByYear,
  relatedMajors = [],
}: {
  entity: MajorEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
  relatedMajors?: RelatedMajorLink[];
}) {
  const { t, fmt, locale, isEn, trCategory, trSchool, trMajor, trCourse, trJuniorMajor } = useI18n();
  const { prefs } = useZsbPrefs();
  const availableYears = useMemo(
    () => Object.keys(plansByYear).map(Number).sort((a, b) => b - a),
    [plansByYear],
  );
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? latestYear);
  const [viewMode, setViewMode] = useState<'cards' | 'courses' | 'matrix'>('cards');
  const [matrixMetric, setMatrixMetric] = useState<MatrixMetric>('plan');
  const [chartTab, setChartTab] = useState<'split' | 'demand'>('split');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex().then((idx) => { if (alive) setVocIndex(idx); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const historyBySchool = useMemo(() => {
    const map = new Map<string, NonNullable<PlanRow['history']>>();
    const ys = Object.keys(plansByYear).map(Number).sort((a, b) => a - b);
    for (const y of ys) {
      for (const r of plansByYear[y] ?? []) {
        if (!map.has(r.schoolId)) map.set(r.schoolId, []);
        map.get(r.schoolId)!.push({
          year: y,
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          admitted: r.admittedNum ?? null,
          minScore: r.minScoreNum ?? null,
        });
      }
    }
    return map;
  }, [plansByYear]);

  const plans = useMemo(() => plansByYear[selectedYear] ?? [], [plansByYear, selectedYear]);
  const juniorTerm = prefs.juniorMajor.trim();
  const resolvedJunior = useMemo(
    () => (juniorTerm.length >= 2 ? resolveJuniorMajor(juniorTerm, vocIndex) : null),
    [juniorTerm, vocIndex],
  );

  const annotated = useMemo(
    () => plans.map((row) => {
      const m = resolvedJunior ? matchScopeDetail(parseScope(row.scope), resolvedJunior) : null;
      return {
        row,
        history: historyBySchool.get(row.schoolId) ?? row.history ?? [],
        level: m?.level ?? null,
        reason: m?.reason ?? null,
        courses: [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)),
      };
    }),
    [plans, historyBySchool, resolvedJunior],
  );

  const eligibleCount = useMemo(
    () => annotated.filter((i) => i.level === 'yes' || i.level === 'category' || i.level === 'unrestricted').length,
    [annotated],
  );

  const visible = useMemo(
    () => annotated.filter(({ row, level }) => {
      if (typeFilter !== 'all' && row.type !== typeFilter) return false;
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      return true;
    }),
    [annotated, typeFilter, onlyEligible, resolvedJunior],
  );

  const asQueryItems = useMemo<QueryItem[]>(
    () =>
      visible.map(({ row, courses, level, reason }) => ({
        id: `${row.schoolId}::${row.majorId}`,
        row,
        plan: row.planTotalNum ?? row.planRegularNum ?? null,
        prevPlan: null,
        yoyPct: null,
        courses,
        courseCount: courses.length,
        primaryCourse: courses[0] ?? null,
        englishWeightPct: computeEnglishWeight(row),
        hasMath: false,
        match: level,
        matchReason: reason,
        unmatchedKind: null,
      })),
    [visible],
  );

  const tuitionTiers = useMemo(() => buildTuitionCompetitionTiers(asQueryItems, locale), [asQueryItems, locale]);
  const courseClusters = useMemo(() => buildCourseClusters(asQueryItems), [asQueryItems]);

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo<MajorMatrixRow[]>(() => {
    const map = new Map<string, MajorMatrixRow>();
    for (const y of availableYears) {
      for (const r of plansByYear[y] ?? []) {
        let entry = map.get(r.schoolId);
        if (!entry) {
          entry = {
            schoolId: r.schoolId,
            school: r.school,
            badge: r.schoolBadge ?? null,
            type: r.type ?? null,
            location: r.location ?? null,
            activeInLatest: false,
            lastYear: y,
            byYear: {},
            latestVal: 0,
          };
          map.set(r.schoolId, entry);
        }
        entry.byYear[y] = {
          plan: r.planTotalNum ?? r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          rate: r.planRatePct ?? null,
        };
        if (y > entry.lastYear) entry.lastYear = y;
        if (y === latestYear) {
          entry.activeInLatest = true;
          entry.latestVal = r.planTotalNum ?? r.planRegularNum ?? 0;
        }
      }
    }

    return [...map.values()]
      .filter((row) => typeFilter === 'all' || row.type === typeFilter)
      .sort((a, b) => {
        if (a.activeInLatest !== b.activeInLatest) return a.activeInLatest ? -1 : 1;
        return b.latestVal - a.latestVal || b.lastYear - a.lastYear;
      });
  }, [plansByYear, availableYears, latestYear, typeFilter]);

  const matrixColumns: DataTableColumn<MajorMatrixRow>[] = useMemo(
    () => [
      {
        title: t('招生院校', 'University'),
        dataIndex: 'school',
        key: 'school',
        fixed: 'left',
        width: 168,
        render: (_: unknown, row: MajorMatrixRow) => (
          <Link href={`/schools/${row.schoolId}`} className="inline-flex max-w-[152px] items-center gap-2 font-medium text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] lg:max-w-[210px]">
            <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="xs" />
            <span className="truncate">{trSchool(row.school)}</span>
            <SchoolTypeTag type={row.type} className="hidden shrink-0 sm:inline-flex" />
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 80,
        render: (_: unknown, row: MajorMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return cell.plan != null
              ? <span className={cn('tnum', y === latestYear && 'font-semibold text-[var(--c-fg)]')}>{fmt(cell.plan)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          if (matrixMetric === 'applicants') {
            return cell.applicants != null
              ? <span className={cn('tnum', y === latestYear && 'font-semibold text-[var(--c-fg)]')}>{fmt(cell.applicants)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          return cell.rate != null
            ? <span className={cn('tnum font-semibold', getRateTextClass(cell.rate))}>{cell.rate}%</span>
            : <span className="text-[var(--c-border-strong)]">—</span>;
        },
      })),
      {
        title: t('状态', 'Status'),
        key: 'status',
        align: 'right',
        width: 100,
        render: (_: unknown, row: MajorMatrixRow) =>
          row.activeInLatest ? (
            <span className="inline-flex items-center rounded-sm bg-[var(--c-emerald-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-emerald)]">
              {t(`${latestYear}在招`, `${latestYear} Active`)}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs text-[var(--c-muted-fg)]">
              {t(`最近${row.lastYear}年`, `Last ${row.lastYear}`)}
            </span>
          ),
      },
    ],
    [matrixYears, matrixMetric, latestYear, t, fmt, trSchool],
  );

  const discontinuedSchools = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  const yearEntries = useMemo(
    () => entity.years.map((y) => ({
      year: y,
      plan: entity.planByYear[String(y)] ?? 0,
      pub: entity.publicPlanByYear[String(y)] ?? 0,
      pri: entity.privatePlanByYear[String(y)] ?? 0,
      applicants: entity.applicantsByYear?.[String(y)] ?? null,
    })),
    [entity],
  );
  const hasDemandData = yearEntries.some((e) => e.applicants != null && e.applicants > 0);

  const majorTheme = useMemo(() => getMajorTheme(entity.name, entity.majorCategory), [entity.name, entity.majorCategory]);
  const majorThemeStyle = useMemo(
    () =>
      ({
        '--hero-primary': majorTheme.primary,
        '--hero-secondary': majorTheme.secondary,
      }) as CSSProperties,
    [majorTheme.primary, majorTheme.secondary],
  );

  return (
    <div style={majorThemeStyle}>
      {/* 一科一色学科沉浸主题横幅 */}
      <section aria-labelledby="major-profile-heading" className="entity-hero-band">
        <div className="w-wide px-page soft-fade relative z-10 pt-5 pb-12 sm:pt-7 sm:pb-14 lg:pt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <nav aria-label={t('当前位置', 'Breadcrumb')}>
              <ol className="flex flex-wrap items-center gap-1 text-xs text-white/70">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    {t('首页', 'Home')}
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1">
                  <ChevronRight size={12} strokeWidth={2} className="opacity-55" aria-hidden />
                  <Link href="/majors" className="transition-colors hover:text-white">
                    {t('专业库', 'Majors')}
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1">
                  <ChevronRight size={12} strokeWidth={2} className="opacity-55" aria-hidden />
                  <span className="font-semibold text-white" aria-current="page">{trMajor(entity.name)}</span>
                </li>
              </ol>
            </nav>

            {entity.majorCategory && (
              <span className="glass-pill hidden items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs text-white/85 sm:inline-flex">
                <span className="inline-block h-2 w-2 rounded-full ring-1 ring-white/50" style={{ backgroundColor: majorTheme.secondary }} aria-hidden />
                <span>{trCategory(entity.majorCategory)}</span>
              </span>
            )}
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="shrink-0 rounded-xl bg-white/95 p-2 shadow-[var(--shadow-md)] ring-1 ring-white/30">
                <MajorCategoryBadge name={entity.name} category={entity.majorCategory} size="lg" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <h1 id="major-profile-heading" className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {trMajor(entity.name)}
                  </h1>
                  {entity.code && (
                    <span className="glass-pill tnum inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-xs text-white/90">
                      {entity.code}
                    </span>
                  )}
                  {entity.majorCategory && (
                    <span className="glass-pill inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium text-white">
                      {trCategory(entity.majorCategory)}
                    </span>
                  )}
                </div>

                <p className="tnum flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-relaxed text-white/80 sm:text-sm">
                  <span>{t(`在招 ${entity.yearCount} 年（${entity.firstYear}—${entity.lastYear}）`, `${entity.yearCount} yrs (${entity.firstYear}–${entity.lastYear})`)}</span>
                  {entity.tuitionRange && (
                    <>
                      <span className="opacity-45" aria-hidden>·</span>
                      <span>
                        {t('学费：', 'Tuition: ')}
                        {isEn
                          ? `¥${fmt(entity.tuitionRange[0])}–${fmt(entity.tuitionRange[1])}/yr`
                          : `${fmt(entity.tuitionRange[0])}–${fmt(entity.tuitionRange[1])} 元/年`}
                      </span>
                    </>
                  )}
                </p>

                {entity.topCourses.length > 0 && (
                  <p className="text-pretty text-xs leading-relaxed text-white/80 sm:text-sm">
                    <span className="font-medium text-white">{t('高频专业课：', 'Common exams: ')}</span>
                    {entity.topCourses.map((c) => trCourse(c)).join(isEn ? ', ' : '、')}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 叠层浮于横幅下沿的纯白 4 格核心数据卡 */}
      <div className="w-wide px-page relative z-20 -mt-7">
        <div className="civic-card tnum grid grid-cols-2 divide-x divide-y divide-[var(--c-border)] overflow-hidden shadow-[var(--shadow-sm)] sm:grid-cols-4 sm:divide-y-0">
          <div className="px-4 py-3.5 sm:px-5">
            <p className="text-xs text-[var(--c-muted-fg)]">{t(`${latestYear} 总计划`, `${latestYear} Total Quota`)}</p>
            <p className="mt-1 text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
              {fmt(entity.latestPlan)}
              {!isEn && <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)]">人</span>}
            </p>
          </div>
          <div className="px-4 py-3.5 sm:px-5">
            <p className="text-xs text-[var(--c-muted-fg)]">{t(`${latestYear} 报名人数`, `${latestYear} Applicants`)}</p>
            <p className="mt-1 text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
              {entity.latestApplicants != null ? (
                <>
                  {fmt(entity.latestApplicants)}
                  {!isEn && <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)]">人</span>}
                </>
              ) : (
                t('未公布', 'N/A')
              )}
            </p>
          </div>
          <div className="px-4 py-3.5 sm:px-5">
            <p className="text-xs text-[var(--c-muted-fg)]">{t('全省计划/报名比', 'Provincial Ratio')}</p>
            <p className={cn('mt-1 text-xl font-bold leading-tight sm:text-2xl', getRateTextClass(entity.latestPlanRate))}>
              {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
            </p>
          </div>
          <div className="px-4 py-3.5 sm:px-5">
            <p className="text-xs text-[var(--c-muted-fg)]">{t('公办 / 民办校数', 'Public / Private')}</p>
            <p className="mt-1 text-xl font-bold leading-tight sm:text-2xl">
              <span className="text-[var(--c-emerald)]">{entity.latestPublicSchools}</span>
              <span className="mx-1.5 text-sm font-normal text-[var(--c-muted-fg)]">/</span>
              <span className="text-[var(--c-fg)]">{entity.latestPrivateSchools}</span>
            </p>
          </div>
        </div>
      </div>

      <PageShell width="wide" className="space-y-6 pt-5 pb-10 sm:space-y-8 sm:pt-6 sm:pb-12">
        {/* 竞争 × 学费梯度摘要条 */}
        {asQueryItems.length > 0 && (
          <div className="civic-card tnum grid divide-y divide-[var(--c-border)] overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {tuitionTiers.map((tier) => (
              <div key={tier.key} className="px-4 py-3 text-sm sm:px-5 sm:py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--c-fg)]">{tier.title}</span>
                  <span className={cn('font-semibold', getRateTextClass(tier.weightedRatePct))}>
                    {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--c-muted-fg)]">
                  {t(`${tier.schools} 校，计划 ${fmt(tier.seats)} 人`, `${tier.schools} schools, ${fmt(tier.seats)} seats`)}
                  {tier.surplusCount > 0 ? t(`（含 ${tier.surplusCount} 校 ≥100%）`, ` (${tier.surplusCount} ≥100%)`) : ''}
                </p>
              </div>
            ))}
          </div>
        )}

      {/* 2. 历年走势图 */}
      {yearEntries.length > 1 && (
        <section aria-labelledby="major-trend-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
            <h2 id="major-trend-heading" className="text-lg font-semibold text-[var(--c-fg)]">
              {chartTab === 'split'
                ? t('历年招生计划构成（公办 vs 民办）', 'Quota Structure Over Time (Public vs Private)')
                : t('历年全省计划与报名走势', 'Provincial Quota & Applicant Trend')}
            </h2>
            {hasDemandData && (
              <Segmented<'split' | 'demand'>
                size="small"
                value={chartTab}
                onChange={setChartTab}
                options={[
                  { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
                  { value: 'demand', label: t('计划 vs 报名', 'Quota vs Apps') },
                ]}
              />
            )}
          </div>

          <div className="civic-card p-4 sm:p-5">
            <SimpleChart
              height={250}
              markLines={getPolicyMarkLines(locale)}
              xData={yearEntries.map((e) => e.year)}
              series={
                chartTab === 'split'
                  ? [
                      { name: t('公办计划', 'Public Quota'), data: yearEntries.map((e) => e.pub), type: 'bar', stack: 'maj', color: majorTheme.primary },
                      { name: t('民办计划', 'Private Quota'), data: yearEntries.map((e) => e.pri), type: 'bar', stack: 'maj', color: '#9fb3d1' },
                    ]
                  : [
                      { name: t('总招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'bar', color: majorTheme.primary },
                      { name: t('全省报名人数', 'Total Applicants'), data: yearEntries.map((e) => e.applicants), type: 'line', color: '#cc7e0d' },
                    ]
              }
            />
          </div>
        </section>
      )}

      {/* 3. 招生院校列表 / 按专业课聚类 / 历年总表 */}
      <section aria-labelledby="major-schools-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--c-border)] pb-3">
          <div>
            <h2 id="major-schools-heading" className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold text-[var(--c-fg)]">
              {viewMode === 'matrix' ? (
                <>
                  <span>
                    {t(
                      `各院校历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表`,
                      `Yearly ${matrixMetric === 'plan' ? 'Quota' : matrixMetric === 'applicants' ? 'Applicants' : 'Ratio'} Matrix`,
                    )}
                  </span>
                  <span className="tnum whitespace-nowrap text-sm font-medium text-[var(--c-muted-fg)]">
                    {matrixYears[0] ?? '—'}—{matrixYears[matrixYears.length - 1] ?? '—'}
                  </span>
                </>
              ) : viewMode === 'courses' ? (
                t(`${selectedYear} 年按专业课聚类（共 ${courseClusters.length} 门）`, `${selectedYear} Grouped by Exam Subject (${courseClusters.length})`)
              ) : (
                t(`${selectedYear} 年招生院校与考试科目`, `${selectedYear} Recruiting Universities & Exams`)
              )}
            </h2>
            <p className="tnum mt-1 text-sm text-[var(--c-muted-fg)]">
              {viewMode === 'matrix' ? (
                <>
                  <span className="hidden md:inline">
                    {t(`共 ${matrixRows.length} 所院校，首列固定便于横向对比`, `${matrixRows.length} universities, sticky first column`)}
                  </span>
                  <span className="md:hidden">
                    {t(`共 ${matrixRows.length} 所院校，按院校卡片展示历年走势`, `${matrixRows.length} schools, yearly card view`)}
                  </span>
                </>
              ) : viewMode === 'courses'
                ? t(`同考专业课可在网报期低成本切校，当前显示 ${visible.length} 所`, `Shared subjects let you pivot during registration, showing ${visible.length}`)
                : t(`当前显示 ${visible.length} / ${plans.length} 所院校`, `Showing ${visible.length} / ${plans.length} universities`)}
            </p>
          </div>

          <div className="w-full sm:w-auto">
            <Segmented<'cards' | 'courses' | 'matrix'>
              size="small"
              value={viewMode}
              onChange={setViewMode}
              mobileBlock
              options={[
                { value: 'cards', label: t('详细与科目', 'Details') },
                { value: 'courses', label: t('按专业课', 'By Exam') },
                { value: 'matrix', label: t('历年总表', 'Matrix') },
              ]}
            />
          </div>
        </div>

        <div className="civic-card overflow-hidden">
          <div className="space-y-2.5 border-b border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                {viewMode === 'matrix' && (
                  <div className="w-full sm:w-auto">
                    <Segmented<MatrixMetric>
                      size="small"
                      value={matrixMetric}
                      onChange={setMatrixMetric}
                      mobileBlock
                      options={[
                        { value: 'plan', label: t('计划', 'Quota') },
                        { value: 'applicants', label: t('报名', 'Apps') },
                        { value: 'rate', label: t('计划/报名比', 'Ratio') },
                      ]}
                    />
                  </div>
                )}

                {viewMode !== 'matrix' && availableYears.length > 1 && (
                  <Select
                    size="small"
                    value={String(selectedYear)}
                    optionList={availableYears.map((y) => ({ value: String(y), label: isEn ? String(y) : `${y} 年` }))}
                    onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                    className="w-[100px] sm:w-[108px]"
                  />
                )}

                {viewMode !== 'matrix' && juniorTerm.length >= 2 && (
                  <>
                    <span className="inline-flex min-h-[30px] max-w-full items-center truncate rounded-sm bg-[var(--c-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                      {t(`「${juniorTerm}」可报 ${eligibleCount} 所`, `${eligibleCount} eligible for ${trJuniorMajor(juniorTerm)}`)}
                    </span>
                    <Checkbox checked={onlyEligible} onChange={(checked) => setOnlyEligible(checked)}>
                      <span className="text-sm">{t('仅看可报', 'Eligible Only')}</span>
                    </Checkbox>
                  </>
                )}
              </div>

              <div className="w-full sm:w-auto">
                <Segmented
                  size="small"
                  value={typeFilter}
                  onChange={(v) => setTypeFilter(String(v))}
                  mobileBlock
                  options={[
                    { value: 'all', label: t('全部', 'All') },
                    { value: '公办', label: t('公办', 'Public') },
                    { value: '民办', label: t('民办', 'Private') },
                  ]}
                />
              </div>
            </div>

            <RateLegend />
          </div>

          <div key={viewMode} className="soft-fade">
            {viewMode === 'matrix' ? (
              matrixRows.length === 0 ? (
                <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-sm text-[var(--c-muted-fg)]">
                  <p>{t('当前办学性质筛选下暂无历年招生院校', 'No universities match the current school type filter')}</p>
                  {typeFilter !== 'all' && (
                    <Button variant="secondary" size="small" onClick={() => setTypeFilter('all')}>
                      {t('查看全部院校', 'Show All Schools')}
                    </Button>
                  )}
                </div>
              ) : (
              <>
                <div className="hidden md:block">
                  <DataTable<MajorMatrixRow>
                    flush
                    rowKey="schoolId"
                    columns={matrixColumns}
                    dataSource={matrixRows}
                  />
                </div>
                <ul className="divide-y divide-[var(--c-border)] md:hidden">
                  {matrixRows.map((row) => (
                    <li key={row.schoolId} className="space-y-2.5 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/schools/${row.schoolId}`}
                          className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                        >
                          <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="xs" />
                          <span className="truncate">{trSchool(row.school)}</span>
                          <SchoolTypeTag type={row.type} />
                        </Link>
                        <span
                          className={cn(
                            'shrink-0 rounded-sm border px-1.5 py-0.5 text-xs font-medium',
                            row.activeInLatest
                              ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                              : 'border-[var(--c-border-strong)] text-[var(--c-muted-fg)]',
                          )}
                        >
                          {row.activeInLatest ? t(`${latestYear}在招`, `${latestYear} Active`) : t(`最近${row.lastYear}年`, `Last ${row.lastYear}`)}
                        </span>
                      </div>
                      <div className="tnum grid grid-cols-4 divide-x divide-[var(--c-border)] border-y border-[var(--c-border)] bg-[var(--c-bg)] py-1.5 text-center">
                        {matrixYears.slice(-4).map((y) => {
                          const cell = row.byYear[y];
                          const valNode = !cell
                            ? <span className="text-[var(--c-border-strong)]">—</span>
                            : matrixMetric === 'plan'
                              ? <span className={cn(y === latestYear && 'font-semibold text-[var(--c-fg)]')}>{cell.plan != null ? fmt(cell.plan) : '—'}</span>
                              : matrixMetric === 'applicants'
                                ? <span>{cell.applicants != null ? fmt(cell.applicants) : '—'}</span>
                                : cell.rate != null
                                  ? <span className={cn('font-semibold', getRateTextClass(cell.rate))}>{cell.rate}%</span>
                                  : <span className="text-[var(--c-border-strong)]">—</span>;
                          return (
                            <div key={y} className="px-1.5">
                              <p className="text-xs text-[var(--c-muted-fg)]">{y}</p>
                              <p className="mt-0.5 text-sm text-[var(--c-fg-sub)]">{valNode}</p>
                            </div>
                          );
                        })}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
              )
            ) : viewMode === 'courses' ? (
              courseClusters.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--c-muted-fg)]">
                  {t('暂无专业课分类信息', 'No exam subject clusters available')}
                </div>
              ) : (
                <div className="divide-y divide-[var(--c-border)]">
                  {courseClusters.map((cluster) => {
                    const rv = getRateVisual(cluster.weightedRatePct, locale);
                    return (
                      <div key={cluster.course} className="space-y-3.5 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-base font-semibold text-[var(--c-fg)]">{trCourse(cluster.course)}</h3>
                            {cluster.hasMath && (
                              <span className="inline-flex items-center rounded-sm border border-[var(--c-amber)]/50 px-1.5 py-0.5 text-xs font-medium text-[var(--c-amber)]">
                                {t('高数类', 'Math')}
                              </span>
                            )}
                            <span className="tnum text-sm text-[var(--c-fg-sub)]">
                              {t(
                                `${cluster.schools} 校（公办 ${cluster.publicSchools} / 民办 ${cluster.privateSchools}）`,
                                `${cluster.schools} schools (${cluster.publicSchools} Pub / ${cluster.privateSchools} Pri)`,
                              )}
                            </span>
                            <span className="tnum text-xs text-[var(--c-muted-fg)]">
                              {t(`稳定 ${cluster.stableCount}/${cluster.rows}`, `Stable ${cluster.stableCount}/${cluster.rows}`)}
                            </span>
                          </div>
                          <div className="tnum flex items-center gap-4 text-sm">
                            <span className="text-[var(--c-fg-sub)]">{t(`计划 ${fmt(cluster.seats)} 人`, `Quota ${fmt(cluster.seats)}`)}</span>
                            <span className={cn('font-semibold', rv.textClass)}>
                              {t('计划/报名 ', 'Ratio ')}{cluster.weightedRatePct != null ? `${cluster.weightedRatePct}%` : '—'}
                            </span>
                          </div>
                        </div>

                        <div className="grid gap-2.5 md:grid-cols-2">
                          {cluster.items.map((item) => (
                            <CourseSchoolCard key={item.id} item={item} showMatch surface="bg" />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : visible.length === 0 ? (
              <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-sm text-[var(--c-muted-fg)]">
                <p>{t('当前筛选条件下暂无匹配的招生院校', 'No universities match the current filters')}</p>
                {(typeFilter !== 'all' || onlyEligible) && (
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => {
                      setTypeFilter('all');
                      setOnlyEligible(false);
                    }}
                  >
                    {t('重置筛选条件', 'Reset Filters')}
                  </Button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--c-border)]">
                {visible.map(({ row, history, level, reason, courses }) => (
                  <PlanRowItem
                    key={`${row.schoolId}-${row.majorId}`}
                    row={row}
                    year={selectedYear}
                    courses={courses}
                    history={history}
                    historyMode="regular"
                    variant="school"
                    showMajor={false}
                    matchLevel={level}
                    matchReason={reason}
                    metric={{
                      plan: row.planTotalNum,
                      planLabel: t(`${selectedYear} 计划`, `${selectedYear} Quota`),
                      applicants: row.applicantsNum,
                      ratePct: row.planRatePct,
                      subText: t(`普通 ${fmt(row.planRegularNum)}`, `Regular ${fmt(row.planRegularNum)}`),
                      rateScopeNote: buildRateScopeNote({
                        track: 'regular',
                        applicantsSource: row.applicantsSource,
                        planIncludesAllTracks: true,
                        locale,
                      }),
                    }}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {discontinuedSchools.length > 0 && (
        <div className="civic-card overflow-hidden">
          <CollapsibleItem
            variant="card"
            header={
              <span className="text-sm font-semibold text-[var(--c-amber)]">
                {t(
                  `避坑提醒：近年曾招该专业、${latestYear} 年未招生的院校（${discontinuedSchools.length} 所）`,
                  `Heads-up: Schools that offered this major previously but not in ${latestYear} (${discontinuedSchools.length})`,
                )}
              </span>
            }
          >
            <div className="flex flex-wrap gap-2">
              {discontinuedSchools.map((s) => (
                <Link
                  key={s.schoolId}
                  href={`/schools/${s.schoolId}`}
                  className="tnum inline-flex items-center gap-1.5 rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-1 text-sm text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                >
                  <strong className="font-medium text-[var(--c-fg)]">{trSchool(s.school)}</strong>
                  <span>{t(`（最近 ${s.lastYear} 年招 ${fmt(s.byYear[s.lastYear]?.plan)} 人）`, `(Last ${s.lastYear}: ${fmt(s.byYear[s.lastYear]?.plan)})`)}</span>
                </Link>
              ))}
            </div>
          </CollapsibleItem>
        </div>
      )}
      {relatedMajors.length > 0 && (
        <section aria-labelledby="major-related-heading" className="space-y-4 border-t border-[var(--c-border)] pt-7 sm:pt-9">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
            <h2 id="major-related-heading" className="text-lg font-semibold text-[var(--c-fg)]">
              {t(
                entity.majorCategory ? `同门类热门本科专业（${entity.majorCategory}）` : '其他热门在招本科专业',
                entity.majorCategory ? `Related Majors (${trCategory(entity.majorCategory)})` : 'Related Active Majors',
              )}
            </h2>
            <ActionLink href="/majors">{t('全部本科专业', 'All Majors')}</ActionLink>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedMajors.map((m) => (
              <Link
                key={m.id}
                href={`/majors/${m.id}`}
                className="civic-card civic-card-hover group flex min-w-0 flex-col justify-between gap-2.5 p-4 text-[var(--c-fg)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <MajorCategoryBadge name={m.name} category={m.majorCategory} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                      {trMajor(m.name)}
                    </p>
                    <p className="tnum mt-0.5 text-xs text-[var(--c-muted-fg)]">
                      {t(
                        `${m.latestSchoolCount} 校（公办 ${m.latestPublicSchools}）`,
                        `${m.latestSchoolCount} sch (${m.latestPublicSchools} pub)`,
                      )}
                    </p>
                  </div>
                </div>
                <div className="tnum flex items-center justify-between gap-2 border-t border-[var(--c-border)] pt-2 text-xs text-[var(--c-muted-fg)]">
                  <span>{t(`2026 计划 ${fmt(m.latestPlan)} 人`, `2026 Quota ${fmt(m.latestPlan)}`)}</span>
                  {m.latestPlanRate != null && (
                    <strong className={getRateTextClass(m.latestPlanRate)}>{m.latestPlanRate}%</strong>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      </PageShell>
    </div>
  );
}
