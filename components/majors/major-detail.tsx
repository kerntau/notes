'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Checkbox, Collapse, Segmented, Select, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DataTable } from '@/components/ui/data-table';
import { StatTile } from '@/components/ui/stat-tile';
import { useI18n } from '@/lib/i18n';
import { loadVocationalIndex, type MajorEntity } from '@/lib/zsb/data';
import { buildCourseClusters, buildTuitionCompetitionTiers } from '@/lib/zsb/analysis';
import { getPolicyMarkLines, getRateTextClass, getRateVisual } from '@/lib/zsb/metrics';
import { cleanCourse, computeEnglishWeight, type PlanRow, type QueryItem } from '@/lib/zsb/query';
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

export function MajorDetail({
  entity,
  latestYear,
  plansByYear,
}: {
  entity: MajorEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { t, fmt, locale, isEn, trCategory, trSchool, trCourse, trJuniorMajor } = useI18n();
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

  // 适配通用分析引擎格式（用于竞争×学费梯度摘要与按专业课聚类视图）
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

  const matrixColumns: ColumnsType<MajorMatrixRow> = useMemo(
    () => [
      {
        title: t('招生院校', 'University'),
        dataIndex: 'school',
        key: 'school',
        fixed: 'left',
        width: 140,
        render: (_, row) => (
          <Link href={`/schools/${row.schoolId}`} className="inline-flex max-w-[126px] items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:max-w-none sm:gap-2">
            <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="xs" />
            <span className="truncate">{trSchool(row.school)}</span>
            <SchoolTypeTag type={row.type} className="hidden sm:inline-block" />
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 78,
        render: (_: unknown, row: MajorMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return cell.plan != null
              ? <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.plan)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          if (matrixMetric === 'applicants') {
            return cell.applicants != null
              ? <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.applicants)}</span>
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
        width: 96,
        render: (_, row) =>
          row.activeInLatest ? (
            <Tag color="green" className="m-0 text-xs">{t(`${latestYear}在招`, `${latestYear} Active`)}</Tag>
          ) : (
            <Tag className="m-0 text-xs">{t(`最近${row.lastYear}年`, `Last ${row.lastYear}`)}</Tag>
          ),
      },
    ],
    [matrixYears, matrixMetric, latestYear, t, fmt],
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

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card>
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <MajorCategoryBadge name={entity.name} category={entity.majorCategory} size="lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Tag className="tnum m-0">{entity.code ?? t('代码未公布', 'Code N/A')}</Tag>
                {entity.majorCategory && <Tag color="blue" className="m-0">{trCategory(entity.majorCategory)}</Tag>}
                <span className="tnum text-[var(--c-muted-fg)]">
                  {t(`在招 ${entity.yearCount} 年（${entity.firstYear}—${entity.lastYear}）`, `${entity.yearCount} yrs (${entity.firstYear}–${entity.lastYear})`)}
                </span>
              </div>
              {entity.topCourses.length > 0 && (
                <p className="text-xs leading-5 text-[var(--c-fg-sub)]">
                  {t('高频专业课：', 'Common exams: ')}{entity.topCourses.map((c) => trCourse(c)).join(isEn ? ', ' : '、')}
                </p>
              )}
              {entity.tuitionRange && (
                <p className="tnum text-xs leading-5 text-[var(--c-muted-fg)]">
                  {t('已公布学费区间：', 'Published tuition: ')}
                  {isEn
                    ? `¥${fmt(entity.tuitionRange[0])}–${fmt(entity.tuitionRange[1])}/yr`
                    : `${fmt(entity.tuitionRange[0])}–${fmt(entity.tuitionRange[1])} 元/年`}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <StatTile label={t(`${latestYear} 总计划`, `${latestYear} Total Quota`)} value={t(`${fmt(entity.latestPlan)} 人`, fmt(entity.latestPlan))} />
            <StatTile
              label={t(`${latestYear} 报名人数`, `${latestYear} Applicants`)}
              value={entity.latestApplicants != null ? t(`${fmt(entity.latestApplicants)} 人`, fmt(entity.latestApplicants)) : t('未公布', 'N/A')}
            />
            <StatTile
              label={t('全省计划/报名比', 'Provincial Ratio')}
              value={entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
              valueClassName={getRateTextClass(entity.latestPlanRate)}
            />
            <StatTile
              label={t('公办 / 民办校数', 'Public / Private')}
              value={
                <>
                  <span className="text-[var(--c-emerald)]">{entity.latestPublicSchools}</span>
                  <span className="mx-1 font-sans text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                  <span className="text-[var(--c-fg-sub)]">{entity.latestPrivateSchools}</span>
                </>
              }
            />
          </div>

          {/* 竞争 × 学费梯度摘要条 */}
          {asQueryItems.length > 0 && (
            <div className="tnum grid gap-2.5 border-t border-[var(--c-border)] pt-3 sm:grid-cols-3">
              {tuitionTiers.map((tier) => (
                <div key={tier.key} className="rounded-md bg-[var(--c-bg)] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--c-fg)]">{tier.title}</span>
                    <span className={cn('font-mono font-bold', getRateTextClass(tier.weightedRatePct))}>
                      {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--c-muted-fg)]">
                    {t(`${tier.schools} 校 · ${fmt(tier.seats)} 人`, `${tier.schools} schools · ${fmt(tier.seats)} seats`)}
                    {tier.surplusCount > 0 ? t(` · 含 ${tier.surplusCount} 校 ≥100%`, ` · ${tier.surplusCount} ≥100%`) : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {yearEntries.length > 1 && (
        <Card
          title={
            chartTab === 'split'
              ? t('历年招生计划构成（公办 vs 民办）', 'Quota Structure Over Time (Public vs Private)')
              : t('历年全省计划与报名走势', 'Provincial Quota & Applicant Trend')
          }
          extra={
            hasDemandData ? (
              <Segmented<'split' | 'demand'>
                size="small"
                value={chartTab}
                onChange={setChartTab}
                options={[
                  { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
                  { value: 'demand', label: t('计划 vs 报名', 'Quota vs Apps') },
                ]}
              />
            ) : undefined
          }
        >
          <SimpleChart
            height={240}
            markLines={getPolicyMarkLines(locale)}
            xData={yearEntries.map((e) => e.year)}
            series={
              chartTab === 'split'
                ? [
                    { name: t('公办计划', 'Public Quota'), data: yearEntries.map((e) => e.pub), type: 'bar', stack: 'maj', color: '#0f8564' },
                    { name: t('民办计划', 'Private Quota'), data: yearEntries.map((e) => e.pri), type: 'bar', stack: 'maj', color: '#9fb3d1' },
                  ]
                : [
                    { name: t('总招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1c5bd6' },
                    { name: t('全省报名人数', 'Total Applicants'), data: yearEntries.map((e) => e.applicants), type: 'line', color: '#d46b17' },
                  ]
            }
          />
        </Card>
      )}

      <Card
        styles={{ body: { padding: 0 } }}
        title={
          <div className="space-y-0.5 py-0.5">
            <div>
              {viewMode === 'matrix'
                ? t(
                    `各院校历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`,
                    `Yearly ${matrixMetric === 'plan' ? 'Quota' : matrixMetric === 'applicants' ? 'Applicants' : 'Ratio'} Matrix (${matrixYears[0] ?? '—'}–${matrixYears[matrixYears.length - 1] ?? '—'})`,
                  )
                : viewMode === 'courses'
                  ? t(`${selectedYear} 年按专业课聚类（共 ${courseClusters.length} 门）`, `${selectedYear} Grouped by Exam Subject (${courseClusters.length})`)
                  : t(`${selectedYear} 年招生院校与考试科目`, `${selectedYear} Recruiting Universities & Exams`)}
            </div>
            <p className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
              {viewMode === 'matrix'
                ? t(`共 ${matrixRows.length} 所院校 · 固定首列横向对比`, `${matrixRows.length} universities · Sticky first column`)
                : viewMode === 'courses'
                  ? t(`同考专业课可在网报期低成本切校 · 显示 ${visible.length} 所`, `Shared subjects let you pivot during registration · Showing ${visible.length}`)
                  : t(`显示 ${visible.length} / ${plans.length} 所院校`, `Showing ${visible.length} / ${plans.length} universities`)}
            </p>
          </div>
        }
        extra={
          <div className="scroll-x-thin max-w-full">
            <Segmented<'cards' | 'courses' | 'matrix'>
              size="small"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'cards', label: t('详细与科目', 'Details') },
                { value: 'courses', label: t('按专业课', 'By Exam') },
                { value: 'matrix', label: t('历年总表', 'Matrix') },
              ]}
            />
          </div>
        }
      >
        <div className="space-y-2.5 border-b border-[var(--c-border)] bg-[var(--c-bg)]/50 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {viewMode === 'matrix' && (
                <Segmented<MatrixMetric>
                  size="small"
                  value={matrixMetric}
                  onChange={setMatrixMetric}
                  options={[
                    { value: 'plan', label: t('计划', 'Quota') },
                    { value: 'applicants', label: t('报名', 'Apps') },
                    { value: 'rate', label: t('计划/报名比', 'Ratio') },
                  ]}
                />
              )}

              {viewMode !== 'matrix' && availableYears.length > 1 && (
                <Select
                  size="small"
                  value={String(selectedYear)}
                  options={availableYears.map((y) => ({ value: String(y), label: isEn ? String(y) : `${y} 年` }))}
                  onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                  className="w-[108px]"
                />
              )}

              {viewMode !== 'matrix' && juniorTerm.length >= 2 && (
                <>
                  <Tag color="blue" className="m-0 text-xs">
                    {t(`「${juniorTerm}」可报 ${eligibleCount} 所`, `${eligibleCount} eligible for ${trJuniorMajor(juniorTerm)}`)}
                  </Tag>
                  <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                    <span className="text-xs">{t('仅看可报', 'Eligible Only')}</span>
                  </Checkbox>
                </>
              )}
            </div>

            <Segmented
              size="small"
              value={typeFilter}
              onChange={(v) => setTypeFilter(String(v))}
              options={[
                { value: 'all', label: t('全部', 'All') },
                { value: '公办', label: t('公办', 'Public') },
                { value: '民办', label: t('民办', 'Private') },
              ]}
            />
          </div>

          <RateLegend />
        </div>

        <div key={viewMode} className="soft-fade">
          {viewMode === 'matrix' ? (
            <DataTable<MajorMatrixRow>
              flush
              rowKey="schoolId"
              columns={matrixColumns}
              dataSource={matrixRows}
            />
          ) : viewMode === 'courses' ? (
            courseClusters.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--c-muted-fg)]">
                {t('暂无专业课分类信息', 'No exam subject clusters available')}
              </div>
            ) : (
              <div className="divide-y divide-[var(--c-border)]">
                {courseClusters.map((cluster) => {
                  const rv = getRateVisual(cluster.weightedRatePct, locale);
                  return (
                    <div key={cluster.course} className="space-y-3 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[var(--c-fg)]">{trCourse(cluster.course)}</span>
                          {cluster.hasMath && <Tag color="orange" className="m-0 text-xs">{t('高数类', 'Math')}</Tag>}
                          <Tag color="blue" className="tnum m-0 text-xs">
                            {t(
                              `${cluster.schools} 校（公${cluster.publicSchools}·民${cluster.privateSchools}）`,
                              `${cluster.schools} schools (${cluster.publicSchools} Pub · ${cluster.privateSchools} Pri)`,
                            )}
                          </Tag>
                          <span className="tnum text-xs text-[var(--c-muted-fg)]">
                            {t(`稳定 ${cluster.stableCount}/${cluster.rows}`, `Stable ${cluster.stableCount}/${cluster.rows}`)}
                          </span>
                        </div>
                        <div className="tnum flex items-center gap-3 text-xs">
                          <span className="text-[var(--c-fg-sub)]">{t(`计划 ${fmt(cluster.seats)} 人`, `Quota ${fmt(cluster.seats)}`)}</span>
                          <span className={cn('font-mono font-bold', rv.textClass)}>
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
      </Card>

      {discontinuedSchools.length > 0 && (
        <Collapse
          items={[
            {
              key: 'disc',
              label: (
                <span className="text-xs font-semibold text-[var(--c-amber)]">
                  {t(
                    `避坑提醒：近年曾招该专业、${latestYear} 年未招生的院校（${discontinuedSchools.length} 所）`,
                    `Heads-up: Schools that offered this major previously but not in ${latestYear} (${discontinuedSchools.length})`,
                  )}
                </span>
              ),
              children: (
                <div className="flex flex-wrap gap-2">
                  {discontinuedSchools.map((s) => (
                    <Link key={s.schoolId} href={`/schools/${s.schoolId}`}>
                      <Tag className="tnum m-0 cursor-pointer hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]">
                        <strong>{trSchool(s.school)}</strong> · {t(`最近 ${s.lastYear} 年招 ${fmt(s.byYear[s.lastYear]?.plan)} 人`, `Last ${s.lastYear}: ${fmt(s.byYear[s.lastYear]?.plan)}`)}
                      </Tag>
                    </Link>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
