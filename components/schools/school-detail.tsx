'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Card, Checkbox, Collapse, Input, Progress, Segmented, Select, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Search } from 'lucide-react';
import { ExternalActionLink } from '@/components/ui/action-link';
import { DataTable } from '@/components/ui/data-table';
import { StatTile } from '@/components/ui/stat-tile';
import { useI18n } from '@/lib/i18n';
import { loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
import { getPolicyMarkLines, getRateTextClass } from '@/lib/zsb/metrics';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { PageShell } from '@/components/ui/page-shell';
import { cn } from '@/components/ui/cn';
import { buildRateScopeNote } from '@/components/zsb/plan-badges';
import { PlanRowItem } from '@/components/zsb/plan-item';

type MatrixMetric = 'plan' | 'applicants' | 'rate';

type SchoolMatrixRow = {
  majorId: string;
  major: string;
  code: string | null;
  category: string | null;
  activeInLatest: boolean;
  lastYear: number;
  byYear: Record<number, { total: number | null; regular: number | null; applicants: number | null; rate: number | null }>;
  latestVal: number;
};

export function SchoolDetail({
  entity,
  latestYear,
  plansByYear,
}: {
  entity: SchoolEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { t, fmt, locale, isEn, trSchoolType, trCity, trSchool, trMajor, trJuniorMajor, trAuthority, trTuition, trSingleCourseLine, trEvent } = useI18n();
  const { prefs } = useZsbPrefs();
  const availableYears = useMemo(
    () => Object.keys(plansByYear).map(Number).sort((a, b) => b - a),
    [plansByYear],
  );
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? latestYear);
  const [viewMode, setViewMode] = useState<'cards' | 'matrix'>('cards');
  const [matrixMetric, setMatrixMetric] = useState<MatrixMetric>('plan');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex().then((idx) => { if (alive) setVocIndex(idx); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const historyByMajor = useMemo(() => {
    const map = new Map<string, NonNullable<PlanRow['history']>>();
    const ys = Object.keys(plansByYear).map(Number).sort((a, b) => a - b);
    for (const y of ys) {
      for (const r of plansByYear[y] ?? []) {
        if (!map.has(r.majorId)) map.set(r.majorId, []);
        map.get(r.majorId)!.push({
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
        history: historyByMajor.get(row.majorId) ?? row.history ?? [],
        level: m?.level ?? null,
        reason: m?.reason ?? null,
        courses: [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)),
      };
    }),
    [plans, historyByMajor, resolvedJunior],
  );

  const eligibleCount = useMemo(
    () => annotated.filter((i) => i.level === 'yes' || i.level === 'category' || i.level === 'unrestricted').length,
    [annotated],
  );

  const visible = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return annotated.filter(({ row, level, courses }) => {
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      if (q) {
        const txt = [row.major, row.code, row.scope, row.majorCategory, ...courses].filter(Boolean).join(' ').toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }, [annotated, onlyEligible, resolvedJunior, keyword]);

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo<SchoolMatrixRow[]>(() => {
    const map = new Map<string, SchoolMatrixRow>();
    for (const y of availableYears) {
      for (const r of plansByYear[y] ?? []) {
        let entry = map.get(r.majorId);
        if (!entry) {
          entry = {
            majorId: r.majorId,
            major: r.major,
            code: r.code ?? null,
            category: r.majorCategory ?? null,
            activeInLatest: false,
            lastYear: y,
            byYear: {},
            latestVal: 0,
          };
          map.set(r.majorId, entry);
        }
        entry.byYear[y] = {
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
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

    const q = keyword.trim().toLowerCase();
    return [...map.values()]
      .filter((row) => !q || row.major.toLowerCase().includes(q) || (row.code ?? '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.activeInLatest !== b.activeInLatest) return a.activeInLatest ? -1 : 1;
        return b.latestVal - a.latestVal || b.lastYear - a.lastYear || a.major.localeCompare(b.major, 'zh-CN');
      });
  }, [plansByYear, availableYears, latestYear, keyword]);

  const matrixColumns: ColumnsType<SchoolMatrixRow> = useMemo(
    () => [
      {
        title: t('本科专业', 'Bachelor Major'),
        dataIndex: 'major',
        key: 'major',
        fixed: 'left',
        width: 136,
        render: (_, row) => (
          <Link href={`/majors/${row.majorId}`} className="inline-flex max-w-[120px] items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:max-w-none sm:gap-2">
            <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
            <span className="truncate">{trMajor(row.major)}</span>
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 78,
        render: (_: unknown, row: SchoolMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>;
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

  const discontinuedMajors = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  const latestMajorsSum = useMemo(
    () => (plansByYear[latestYear] ?? []).reduce((s, r) => s + (r.planTotalNum ?? 0), 0),
    [plansByYear, latestYear],
  );
  const unallocatedDiff = entity.latestPlan != null && latestMajorsSum > 0 && entity.latestPlan > latestMajorsSum
    ? entity.latestPlan - latestMajorsSum
    : 0;

  const yearEntries = useMemo(
    () => entity.years.map((y) => ({
      year: y,
      plan: entity.planByYear[String(y)] ?? null,
      applicants: entity.applicantsByYear[String(y)] ?? null,
    })),
    [entity],
  );
  const hasApplicantsSeries = yearEntries.some((e) => e.applicants != null);

  const trackParts = useMemo(() => {
    const list = [
      { label: t('普通', 'Regular'), value: entity.latestPlanRegular, stroke: 'var(--c-accent)' },
      { label: t('专项', 'Special'), value: entity.latestPlanSpecial, stroke: 'var(--c-amber)' },
      { label: t('退役', 'Veterans'), value: entity.latestPlanVeteran, stroke: 'var(--c-emerald)' },
      { label: t('技能', 'Skills'), value: entity.latestPlanSkill, stroke: 'var(--c-violet)' },
    ].filter((x) => typeof x.value === 'number' && x.value > 0) as { label: string; value: number; stroke: string }[];
    const sum = list.reduce((s, x) => s + x.value, 0);
    return { list, sum };
  }, [entity, t]);

  const changes = entity.latestChanges ?? null;

  return (
    <div>
      {/* 纯排版工具型院校头栏：以真实校徽、办学元信息与核心指标界定院校识别，摒弃复用风景头图 */}
      <section className="border-b border-[var(--c-border)] bg-[var(--c-card)]">
        <div className="w-wide soft-fade px-4 py-5 sm:px-6 sm:py-7">
          <nav aria-label={t('面包屑', 'Breadcrumb')} className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
            <Link href="/" className="transition-colors hover:text-[var(--c-accent)]">{t('首页', 'Home')}</Link>
            <span aria-hidden>/</span>
            <Link href="/schools" className="transition-colors hover:text-[var(--c-accent)]">{t('院校库', 'Schools')}</Link>
            <span aria-hidden>/</span>
            <span aria-current="page" className="text-[var(--c-fg)]">{trSchool(entity.name)}</span>
          </nav>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="shrink-0 rounded-full border border-[var(--c-border)] bg-white p-1">
                <SchoolEmblem
                  schoolId={entity.id}
                  badge={entity.badge}
                  name={entity.name}
                  type={entity.type}
                  size="lg"
                  className="sm:h-16 sm:w-16"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">
                    {trSchool(entity.name)}
                  </h1>
                  {entity.type && (
                    <span
                      className={cn(
                        'rounded-sm border px-2 py-0.5 text-xs font-medium',
                        entity.type === '公办'
                          ? 'border-[var(--c-emerald)]/30 bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
                          : 'border-[var(--c-border-strong)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
                      )}
                    >
                      {isEn ? `${trSchoolType(entity.type)} University` : `${entity.type}本科`}
                    </span>
                  )}
                  <span
                    className={cn(
                      'rounded-sm border px-2 py-0.5 text-xs font-medium',
                      entity.isActive2026
                        ? 'border-[var(--c-accent)]/25 bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                        : 'border-[var(--c-danger)]/25 bg-[var(--c-danger-soft)] text-[var(--c-danger)]',
                    )}
                  >
                    {isEn ? (entity.isActive2026 ? '2026 Active' : 'Discontinued') : entity.status}
                  </span>
                </div>

                <p className="text-xs leading-5 text-[var(--c-fg-sub)]">
                  {trCity(entity.location)} · {t('主管部门：', 'Authority: ')}{trAuthority(entity.authority)} ·{' '}
                  {t(
                    `在招 ${entity.years.length} 年（${entity.firstYear ?? '—'}—${entity.lastYear ?? '—'}）`,
                    `${entity.years.length} yrs (${entity.firstYear ?? '—'}–${entity.lastYear ?? '—'})`,
                  )}
                  {entity.aliases.length > 0 && t(` · 曾用名：${entity.aliases.join('、')}`, ` · Formerly: ${entity.aliases.map((a) => trSchool(a)).join(', ')}`)}
                </p>
                {entity.latestTuitionText && (
                  <p className="max-w-[66ch] text-pretty text-xs leading-5 text-[var(--c-muted-fg)]">
                    {t('学费说明：', 'Tuition: ')}{trTuition(entity.latestTuitionText)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:shrink-0">
              <StatTile variant="bordered" label={t(`${latestYear} 总计划`, `${latestYear} Total Quota`)} value={t(`${fmt(entity.latestPlan)} 人`, fmt(entity.latestPlan))} />
              <StatTile
                variant="bordered"
                label={t(`${latestYear} 报名人数`, `${latestYear} Applicants`)}
                value={entity.latestApplicants != null ? t(`${fmt(entity.latestApplicants)} 人`, fmt(entity.latestApplicants)) : t('未公布', 'N/A')}
              />
              <StatTile
                variant="bordered"
                label={t('计划/报名比', 'Quota/App Ratio')}
                value={entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
                valueClassName={getRateTextClass(entity.latestPlanRate)}
              />
              <StatTile variant="bordered" label={t(`${latestYear} 招生专业`, `${latestYear} Majors`)} value={t(`${entity.latestMajorCount} 个`, String(entity.latestMajorCount))} />
            </div>
          </div>
        </div>
      </section>

      <PageShell width="wide" className="space-y-4 py-5 sm:space-y-5 sm:py-8">
        {(trackParts.sum > 0 || entity.latestLine || changes) && (
          <Card size="small">
            <div className="space-y-3.5">
              {trackParts.sum > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--c-fg)]">{t(`${latestYear} 年四类计划结构`, `${latestYear} Quota Breakdown by Track`)}</span>
                    <span className="tnum text-[var(--c-muted-fg)]">
                      {trackParts.list.map((p) => `${p.label} ${fmt(p.value)}`).join(' · ')}
                    </span>
                  </div>
                  <div className="grid gap-x-5 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {trackParts.list.map((p) => {
                      const pct = Math.round((p.value / trackParts.sum) * 100);
                      return (
                        <div key={p.label} className="space-y-1">
                          <div className="tnum flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--c-fg-sub)]">{p.label}</span>
                            <span className="text-[var(--c-muted-fg)]">
                              <strong className="text-[var(--c-fg)]">{fmt(p.value)}</strong> {t('人', '')} · {pct}%
                            </span>
                          </div>
                          <Progress
                            percent={pct}
                            showInfo={false}
                            size={['100%', 6]}
                            strokeColor={p.stroke}
                            railColor="var(--c-surface)"
                            className="!m-0 !leading-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-xs text-[var(--c-muted-fg)]">
                      {t(
                        `注：全校总计划含校级统筹未分专业单列的退役士兵/技能免试计划 ${unallocatedDiff} 人。`,
                        `Note: Total quota includes ${unallocatedDiff} unallocated school-level Veteran/Skills seats.`,
                      )}
                    </p>
                  )}
                </div>
              )}

              {changes && (
                <div className="tnum flex flex-wrap items-center gap-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2 text-xs">
                  <span className="font-semibold text-[var(--c-fg)]">
                    {t(`较 ${changes.prevYear} 年招考异动：`, `Changes vs. ${changes.prevYear}:`)}
                  </span>
                  {changes.planDelta != null && (
                    <Tag color={changes.planDelta > 0 ? 'green' : changes.planDelta < 0 ? 'orange' : 'default'} className="m-0 font-mono text-xs font-semibold">
                      {t('总计划 ', 'Quota ')}
                      {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta}{t(' 人', '')}
                      {changes.planDeltaPct != null ? ` (${changes.planDeltaPct > 0 ? `+${changes.planDeltaPct}%` : `${changes.planDeltaPct}%`})` : ''}
                    </Tag>
                  )}
                  {(changes.expandedMajors > 0 || changes.shrunkMajors > 0) && (
                    <span className="text-[var(--c-fg-sub)]">
                      {t(
                        `普通扩招 ${changes.expandedMajors} 专业 · 缩招 ${changes.shrunkMajors} 专业`,
                        `Expanded ${changes.expandedMajors} · Shrunk ${changes.shrunkMajors}`,
                      )}
                    </span>
                  )}
                  {changes.addedMajors.length > 0 && (
                    <Tooltip title={changes.addedMajors.map((m) => trMajor(m)).join(isEn ? ', ' : '、')}>
                      <Tag color="blue" className="m-0 cursor-help text-xs">
                        {t('新增 ', 'Added ')}{changes.addedMajors.length} {t('专业', 'majors')}（{changes.addedMajors.slice(0, 2).map((m) => trMajor(m)).join(isEn ? ', ' : '、')}{changes.addedMajors.length > 2 ? '…' : ''}）
                      </Tag>
                    </Tooltip>
                  )}
                  {changes.removedMajors.length > 0 && (
                    <Tooltip title={changes.removedMajors.map((m) => trMajor(m)).join(isEn ? ', ' : '、')}>
                      <Tag color="red" className="m-0 cursor-help text-xs">
                        {t('停招 ', 'Removed ')}{changes.removedMajors.length} {t('专业', 'majors')}（{changes.removedMajors.slice(0, 2).map((m) => trMajor(m)).join(isEn ? ', ' : '、')}{changes.removedMajors.length > 2 ? '…' : ''}）
                      </Tag>
                    </Tooltip>
                  )}
                  {changes.examChangedMajors > 0 && (
                    <Tag color="gold" className="m-0 text-xs">
                      {t(`科目/教材调整 ${changes.examChangedMajors} 专业`, `${changes.examChangedMajors} exam/textbook updates`)}
                    </Tag>
                  )}
                </div>
              )}

              {entity.latestLine && (
                <Alert
                  type="warning"
                  showIcon
                  title={
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span>
                        <strong>{t(`${latestYear} 单科控线：`, `${latestYear} Subject Cutoff: `)}</strong>{trSingleCourseLine(entity.latestLine)}
                        {entity.scoreMinRange2026 && (
                          <Tag color="green" className="tnum ml-2 mr-0 font-semibold">
                            {t(
                              `${latestYear} 最低录取分 ${entity.scoreMinRange2026[0]}—${entity.scoreMinRange2026[1]} 分`,
                              `${latestYear} Min Score ${entity.scoreMinRange2026[0]}–${entity.scoreMinRange2026[1]}`,
                            )}
                          </Tag>
                        )}
                      </span>
                      {entity.scoreSourceUrl2026 && (
                        <ExternalActionLink href={entity.scoreSourceUrl2026}>{t('分数线/控线公告', 'Cutoff Notice')}</ExternalActionLink>
                      )}
                    </div>
                  }
                />
              )}
            </div>
          </Card>
        )}

        <div className={entity.transitions.length > 0 ? 'grid gap-5 lg:grid-cols-12' : ''}>
          {yearEntries.length > 1 && (
            <div className={entity.transitions.length > 0 ? 'lg:col-span-8' : ''}>
              <Card
                title={t('历年全校招生计划与报名走势', 'Historical Quota & Applicant Trend')}
                extra={
                  <span className="tnum text-xs text-[var(--c-muted-fg)]">
                    {t(
                      `累计总计划 ${fmt(entity.planTotal)} 人 · ${entity.firstYear}—${entity.lastYear}`,
                      `Cumulative ${fmt(entity.planTotal)} · ${entity.firstYear}–${entity.lastYear}`,
                    )}
                  </span>
                }
              >
                <SimpleChart
                  height={240}
                  markLines={getPolicyMarkLines(locale)}
                  xData={yearEntries.map((e) => e.year)}
                  series={
                    hasApplicantsSeries
                      ? [
                          { name: t('全校招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1c5bd6' },
                          { name: t('全校报名人数', 'Applicants'), data: yearEntries.map((e) => e.applicants), type: 'line', color: '#d46b17' },
                        ]
                      : [{ name: t('全校招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'line', color: '#1c5bd6' }]
                  }
                />
              </Card>
            </div>
          )}

          {entity.transitions.length > 0 && (
            <div className="lg:col-span-4">
              <Card title={t('院校沿革与招考变迁', 'Institutional History & Transitions')} className="h-full">
                <ul className="divide-y divide-[var(--c-border)]">
                  {entity.transitions.map((tr, idx) => (
                    <li key={`${tr.year}-${idx}`} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="tnum font-bold text-[var(--c-fg)]">{tr.year ?? '—'}{t(' 年', '')}</span>
                        <Tag
                          color={tr.event === '停招' ? 'red' : tr.event === '转设' || tr.event === '更名' ? 'orange' : 'blue'}
                          className="m-0 text-xs"
                        >
                          {trEvent(tr.event)}
                        </Tag>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--c-fg-sub)]">{tr.detail}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>

        <Card
          styles={{ body: { padding: 0 } }}
          title={
            <div className="space-y-0.5 py-0.5">
              <div>
                {viewMode === 'matrix'
                  ? t(
                      `各专业历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`,
                      `Yearly ${matrixMetric === 'plan' ? 'Quota' : matrixMetric === 'applicants' ? 'Applicants' : 'Quota/App Ratio'} Matrix (${matrixYears[0] ?? '—'}–${matrixYears[matrixYears.length - 1] ?? '—'})`,
                    )
                  : t(`${selectedYear} 年招生专业与考试科目`, `${selectedYear} Programs & Exam Subjects`)}
              </div>
              <p className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
                {viewMode === 'matrix'
                  ? t(`共 ${matrixRows.length} 个专业 · 固定首列横向对比`, `${matrixRows.length} majors · Sticky first column`)
                  : t(`显示 ${visible.length} / ${plans.length} 个专业`, `Showing ${visible.length} / ${plans.length} majors`)}
              </p>
            </div>
          }
          extra={
            <Segmented<'cards' | 'matrix'>
              size="small"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'cards', label: t('详细与科目', 'Details & Exams') },
                { value: 'matrix', label: t('历年总表', 'Yearly Matrix') },
              ]}
            />
          }
        >
          {/* 统一响应式工具带：移动端自然分组不拥挤 */}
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

                {viewMode === 'cards' && availableYears.length > 1 && (
                  <Select
                    size="small"
                    value={String(selectedYear)}
                    options={availableYears.map((y) => ({ value: String(y), label: isEn ? String(y) : `${y} 年` }))}
                    onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                    className="w-[108px]"
                  />
                )}

                {viewMode === 'cards' && juniorTerm.length >= 2 && (
                  <>
                    <Tag color="blue" className="m-0 text-xs">
                      {t(`「${juniorTerm}」可报 ${eligibleCount} 个`, `${eligibleCount} eligible for ${trJuniorMajor(juniorTerm)}`)}
                    </Tag>
                    <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                      <span className="text-xs">{t('仅看可报', 'Eligible Only')}</span>
                    </Checkbox>
                  </>
                )}
              </div>

              <Input
                size="small"
                allowClear
                prefix={<Search size={14} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                placeholder={t('搜专业或科目', 'Filter majors or exams')}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-full sm:w-[180px]"
              />
            </div>

            <RateLegend />
          </div>

          <div key={viewMode} className="soft-fade">
            {viewMode === 'matrix' ? (
              <>
                {/* 桌面端完整多列历年矩阵表 */}
                <div className="hidden md:block">
                  <DataTable<SchoolMatrixRow>
                    flush
                    rowKey="majorId"
                    columns={matrixColumns}
                    dataSource={matrixRows}
                  />
                </div>
                {/* 移动端纵向紧凑对比卡片：免横向拖表 */}
                <ul className="divide-y divide-[var(--c-border)] md:hidden">
                  {matrixRows.map((row) => (
                    <li key={row.majorId} className="space-y-2 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/majors/${row.majorId}`}
                          className="inline-flex min-w-0 items-center gap-2 text-sm font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                        >
                          <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
                          <span className="truncate">{trMajor(row.major)}</span>
                        </Link>
                        {row.activeInLatest ? (
                          <Tag color="green" className="m-0 shrink-0 text-xs">{t(`${latestYear}在招`, `${latestYear} Active`)}</Tag>
                        ) : (
                          <Tag className="m-0 shrink-0 text-xs">{t(`最近${row.lastYear}年`, `Last ${row.lastYear}`)}</Tag>
                        )}
                      </div>
                      <div className="tnum grid grid-cols-4 gap-1.5 text-center">
                        {matrixYears.slice(-4).map((y) => {
                          const cell = row.byYear[y];
                          const valNode = !cell
                            ? <span className="text-[var(--c-border-strong)]">—</span>
                            : matrixMetric === 'plan'
                              ? <span className={cn(y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>
                              : matrixMetric === 'applicants'
                                ? <span>{cell.applicants != null ? fmt(cell.applicants) : '—'}</span>
                                : cell.rate != null
                                  ? <span className={cn('font-semibold', getRateTextClass(cell.rate))}>{cell.rate}%</span>
                                  : <span className="text-[var(--c-border-strong)]">—</span>;
                          return (
                            <div key={y} className="rounded-sm bg-[var(--c-bg)] px-1.5 py-1">
                              <p className="font-mono text-xs text-[var(--c-muted-fg)]">{y}</p>
                              <p className="mt-0.5 font-mono text-xs text-[var(--c-fg-sub)]">{valNode}</p>
                            </div>
                          );
                        })}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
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
                    variant="major"
                    matchLevel={level}
                    matchReason={reason}
                    schoolDefaultLine={entity.latestLine}
                    showTrackBreakdownInline
                    metric={{
                      plan: row.planTotalNum,
                      planLabel: t(`${selectedYear} 计划`, `${selectedYear} Quota`),
                      applicants: row.applicantsNum,
                      ratePct: row.planRatePct,
                      subText: row.admittedNum != null
                        ? t(`录取 ${fmt(row.admittedNum)} 人`, `Admitted ${fmt(row.admittedNum)}`)
                        : t(`${selectedYear} 招生计划`, `${selectedYear} Quota`),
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

        {discontinuedMajors.length > 0 && (
          <Collapse
            items={[
              {
                key: 'disc',
                label: (
                  <span className="text-xs font-semibold text-[var(--c-amber)]">
                    {t(
                      `避坑提醒：该校近年曾招、${latestYear} 年未招生的专业（${discontinuedMajors.length} 个）`,
                      `Heads-up: Recently offered majors paused in ${latestYear} (${discontinuedMajors.length})`,
                    )}
                  </span>
                ),
                children: (
                  <div className="flex flex-wrap gap-2">
                    {discontinuedMajors.map((m) => (
                      <Link key={m.majorId} href={`/majors/${m.majorId}`}>
                        <Tag className="tnum m-0 cursor-pointer hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]">
                          <strong>{trMajor(m.major)}</strong> · {t(`最近 ${m.lastYear} 年招 ${fmt(m.byYear[m.lastYear]?.total)} 人`, `Last ${m.lastYear}: ${fmt(m.byYear[m.lastYear]?.total)}`)}
                        </Tag>
                      </Link>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        )}
      </PageShell>
    </div>
  );
}
