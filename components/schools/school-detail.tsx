'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ChevronRight, Search } from 'lucide-react';
import { ActionLink, ExternalActionLink } from '@/components/ui/action-link';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleItem } from '@/components/ui/collapsible';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
import { getPolicyMarkLines, getRateTextClass } from '@/lib/zsb/metrics';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { getSchoolTheme, type SchoolMotif } from '@/lib/zsb/school-themes';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { PageShell } from '@/components/ui/page-shell';
import { cn } from '@/components/ui/cn';
import { SchoolTypeTag, buildRateScopeNote } from '@/components/zsb/plan-badges';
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

export type RelatedSchoolLink = {
  id: string;
  name: string;
  badge: string | null;
  type: string | null;
  location: string | null;
  latestMajorCount: number;
  latestPlan: number | null;
  latestPlanRate: number | null;
};

/** 高校专属气质 SVG 底纹 + 右侧极淡真实校徽水印（纯视觉装饰，零交互干扰）。 */
function SchoolHeroBackdrop({
  schoolId,
  badge,
  motif,
}: {
  schoolId: string;
  badge?: string | null;
  motif: SchoolMotif;
}) {
  const badgeSrc = badge ? withBase(badge) : withBase(`/badges/${schoolId}.jpg`);
  const patternId = `school-motif-${schoolId}`;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* 书香校园图书馆实景肌理，与该校专属深彩主题色自然叠加融合 */}
      <picture className="block h-full w-full">
        <source srcSet={withBase('/images/school-header-bg.webp')} type="image/webp" />
        <img
          src={withBase('/images/school-header-bg.jpg')}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center opacity-25 mix-blend-luminosity"
        />
      </picture>

      {/* 按院校基因定制的极轻白色几何底纹 */}
      <svg className="absolute inset-0 h-full w-full text-white opacity-[0.065]">
        <defs>
          {motif === 'waves' && (
            <pattern id={patternId} width="120" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M0 18 Q 30 6, 60 18 T 120 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </pattern>
          )}
          {motif === 'grid' && (
            <pattern id={patternId} width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </pattern>
          )}
          {motif === 'diagonal' && (
            <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="24" stroke="currentColor" strokeWidth="1" />
            </pattern>
          )}
          {motif === 'dots' && (
            <pattern id={patternId} width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.4" fill="currentColor" />
            </pattern>
          )}
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* 右侧放大极淡校徽艺术水印（桌面端可见） */}
      <img
        src={badgeSrc}
        alt=""
        loading="lazy"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="absolute -top-6 right-10 hidden h-64 w-64 rounded-full object-contain opacity-[0.11] mix-blend-luminosity md:block lg:right-20"
      />
    </div>
  );
}

export function SchoolDetail({
  entity,
  latestYear,
  plansByYear,
  relatedSchools = [],
}: {
  entity: SchoolEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
  relatedSchools?: RelatedSchoolLink[];
}) {
  const { t, fmt, locale, isEn, trCity, trSchool, trMajor, trJuniorMajor, trAuthority, trTuition, trSingleCourseLine, trEvent } = useI18n();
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

  const matrixColumns: DataTableColumn<SchoolMatrixRow>[] = useMemo(
    () => [
      {
        title: t('本科专业', 'Bachelor Major'),
        dataIndex: 'major',
        key: 'major',
        fixed: 'left',
        width: 152,
        render: (_: unknown, row: SchoolMatrixRow) => (
          <Link href={`/majors/${row.majorId}`} className="inline-flex max-w-[144px] items-center gap-2 font-medium text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] lg:max-w-[200px]">
            <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
            <span className="truncate">{trMajor(row.major)}</span>
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 80,
        render: (_: unknown, row: SchoolMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return <span className={cn('tnum', y === latestYear && 'font-semibold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>;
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
        render: (_: unknown, row: SchoolMatrixRow) =>
          row.activeInLatest ? (
            <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--c-emerald-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-emerald)]">
              {t(`${latestYear}在招`, `${latestYear} Active`)}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs text-[var(--c-muted-fg)]">
              {t(`最近${row.lastYear}年`, `Last ${row.lastYear}`)}
            </span>
          ),
      },
    ],
    [matrixYears, matrixMetric, latestYear, t, fmt, trMajor],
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

  const theme = useMemo(() => getSchoolTheme(entity.id, entity.type), [entity.id, entity.type]);
  const schoolThemeStyle = useMemo(
    () =>
      ({
        '--hero-primary': theme.primary,
        '--hero-secondary': theme.secondary,
        '--school-primary': theme.primary,
        '--school-secondary': theme.secondary,
      }) as CSSProperties,
    [theme.primary, theme.secondary],
  );

  const trackParts = useMemo(() => {
    const list = [
      { label: t('普通', 'Regular'), value: entity.latestPlanRegular, stroke: theme.primary },
      { label: t('专项', 'Special'), value: entity.latestPlanSpecial, stroke: theme.secondary },
      { label: t('退役', 'Veterans'), value: entity.latestPlanVeteran, stroke: 'var(--c-fg-sub)' },
      { label: t('技能', 'Skills'), value: entity.latestPlanSkill, stroke: 'var(--c-muted-fg)' },
    ].filter((x) => typeof x.value === 'number' && x.value > 0) as { label: string; value: number; stroke: string }[];
    const sum = list.reduce((s, x) => s + x.value, 0);
    return { list, sum };
  }, [entity, t, theme.primary, theme.secondary]);

  const changes = entity.latestChanges ?? null;

  return (
    <div style={schoolThemeStyle}>
      {/* 一校一色深彩沉浸主题横幅：书香实景肌理 + 校色优雅染色 + 校徽水印 */}
      <section className="entity-hero-band">
        <SchoolHeroBackdrop schoolId={entity.id} badge={entity.badge} motif={theme.motif} />
        <div className="w-wide px-page soft-fade relative z-10 pt-5 pb-12 sm:pt-7 sm:pb-14 lg:pt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <nav aria-label={t('当前位置', 'Breadcrumb')}>
              <ol className="flex flex-wrap items-center gap-1 text-xs text-white/75">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    {t('首页', 'Home')}
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1">
                  <ChevronRight size={12} strokeWidth={2} className="opacity-55" aria-hidden />
                  <Link href="/schools" className="transition-colors hover:text-white">
                    {t('院校库', 'Schools')}
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1">
                  <ChevronRight size={12} strokeWidth={2} className="opacity-55" aria-hidden />
                  <span className="font-semibold text-white" aria-current="page">{trSchool(entity.name)}</span>
                </li>
              </ol>
            </nav>

            <span className="glass-pill hidden items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs text-white/90 sm:inline-flex">
              <span className="inline-block h-2 w-2 rounded-full ring-1 ring-white/50" style={{ backgroundColor: theme.secondary }} aria-hidden />
              <span>{t(theme.toneName, 'Campus Palette')}</span>
            </span>
          </div>

          <div className="flex items-start gap-4">
            <div className="shrink-0 rounded-full bg-white p-1 shadow-[var(--shadow-md)] ring-2 ring-white/30">
              <SchoolEmblem
                schoolId={entity.id}
                badge={entity.badge}
                name={entity.name}
                type={entity.type}
                size="xl"
                className="h-14 w-14 border-0 p-0.5 sm:h-16 sm:w-16"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl lg:text-3xl">
                  {trSchool(entity.name)}
                </h1>
                <span className="glass-pill inline-flex shrink-0 items-center rounded-sm px-2 py-0.5 text-xs font-medium text-white">
                  {entity.type === '公办' ? t('公办本科', 'Public') : t('民办本科', 'Private')}
                </span>
                <span className="glass-pill inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-medium text-white">
                  <span
                    aria-hidden
                    className={cn(
                      'inline-block h-1.5 w-1.5 rounded-full',
                      entity.isActive2026 ? 'bg-emerald-300' : 'bg-rose-300',
                    )}
                  />
                  {isEn ? (entity.isActive2026 ? '2026 Active' : 'Discontinued') : entity.status}
                </span>
              </div>

              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-relaxed text-white/85 sm:text-sm">
                <span className="whitespace-nowrap">{trCity(entity.location)}</span>
                <span className="opacity-45" aria-hidden>·</span>
                <span className="whitespace-nowrap">{t('主管部门：', 'Authority: ')}{trAuthority(entity.authority)}</span>
                <span className="opacity-45" aria-hidden>·</span>
                <span className="tnum whitespace-nowrap">
                  {t(
                    `在招 ${entity.years.length} 年（${entity.firstYear ?? '—'}—${entity.lastYear ?? '—'}）`,
                    `${entity.years.length} yrs (${entity.firstYear ?? '—'}–${entity.lastYear ?? '—'})`,
                  )}
                </span>
                {entity.aliases.length > 0 && (
                  <>
                    <span className="opacity-45" aria-hidden>·</span>
                    <span>
                      {t(`曾用名：${entity.aliases.join('、')}`, `Formerly: ${entity.aliases.map((a) => trSchool(a)).join(', ')}`)}
                    </span>
                  </>
                )}
              </p>

              {entity.latestTuitionText && (
                <p className="max-w-[70ch] text-pretty text-xs leading-relaxed text-white/80 sm:text-sm">
                  <span className="font-medium text-white">{t('学费说明：', 'Tuition: ')}</span>
                  {trTuition(entity.latestTuitionText)}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 叠层浮于横幅下沿的纯白 4 格核心数据卡（清澈锐利，零脏灰玻璃） */}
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
            <p className="text-xs text-[var(--c-muted-fg)]">{t('计划/报名比', 'Quota/App Ratio')}</p>
            <p className={cn('mt-1 text-xl font-bold leading-tight sm:text-2xl', getRateTextClass(entity.latestPlanRate))}>
              {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
            </p>
          </div>
          <div className="px-4 py-3.5 sm:px-5">
            <p className="text-xs text-[var(--c-muted-fg)]">{t(`${latestYear} 招生专业`, `${latestYear} Majors`)}</p>
            <p className="mt-1 text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">
              {entity.latestMajorCount}
              {!isEn && <span className="ml-1 text-xs font-normal text-[var(--c-muted-fg)]">个</span>}
            </p>
          </div>
        </div>
      </div>

      <PageShell width="wide" className="space-y-6 pt-4 pb-8 sm:space-y-8 sm:pt-6 sm:pb-10">
        {(trackParts.sum > 0 || entity.latestLine || changes) && (
          <section aria-labelledby="school-overview-heading" className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
              <h2 id="school-overview-heading" className="text-lg font-semibold text-[var(--c-fg)]">
                {t(`${latestYear} 年计划结构与控线要点`, `${latestYear} Quota Breakdown & Cutoff Summary`)}
              </h2>
              {trackParts.sum > 0 && (
                <span className="tnum text-sm text-[var(--c-muted-fg)]">
                  {trackParts.list.map((p) => `${p.label} ${fmt(p.value)}`).join(' / ')}
                </span>
              )}
            </div>

            <div className="space-y-5">
              {trackParts.sum > 0 && (
                <div className="space-y-2.5">
                  <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                    {trackParts.list.map((p) => {
                      const pct = Math.round((p.value / trackParts.sum) * 100);
                      return (
                        <div key={p.label} className="space-y-1.5">
                          <div className="tnum flex items-center justify-between text-sm">
                            <span className="font-medium text-[var(--c-fg-sub)]">{p.label}</span>
                            <span className="text-[var(--c-muted-fg)]">
                              <strong className="font-semibold text-[var(--c-fg)]">{fmt(p.value)}</strong>
                              {isEn ? ` (${pct}%)` : ` 人（${pct}%）`}
                            </span>
                          </div>
                          <Progress
                            percent={pct}
                            stroke={p.stroke}
                            trackColor="var(--c-surface)"
                            height={6}
                            aria-label={p.label}
                          />
                        </div>
                      );
                    })}
                  </div>
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-sm text-[var(--c-muted-fg)]">
                      {t(
                        `注：全校总计划含校级统筹未分专业单列的退役士兵/技能免试计划 ${unallocatedDiff} 人。`,
                        `Note: Total quota includes ${unallocatedDiff} unallocated school-level Veteran/Skills seats.`,
                      )}
                    </p>
                  )}
                </div>
              )}

              {changes && (
                <div className="civic-card tnum flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm">
                  <span className="font-semibold text-[var(--c-fg)]">
                    {t(`较 ${changes.prevYear} 年招考异动：`, `Changes vs. ${changes.prevYear}:`)}
                  </span>
                  {changes.planDelta != null && (
                    <span
                      className={cn(
                        'inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-semibold',
                        changes.planDelta > 0
                          ? 'border-[var(--c-emerald)]/50 text-[var(--c-emerald)]'
                          : changes.planDelta < 0
                            ? 'border-[var(--c-amber)]/50 text-[var(--c-amber)]'
                            : 'border-[var(--c-border-strong)] text-[var(--c-fg-sub)]',
                      )}
                    >
                      {t('总计划 ', 'Quota ')}
                      {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta}{t(' 人', '')}
                      {changes.planDeltaPct != null ? ` (${changes.planDeltaPct > 0 ? `+${changes.planDeltaPct}%` : `${changes.planDeltaPct}%`})` : ''}
                    </span>
                  )}
                  {(changes.expandedMajors > 0 || changes.shrunkMajors > 0) && (
                    <span className="text-[var(--c-fg-sub)]">
                      {t(
                        `普通扩招 ${changes.expandedMajors} 专业，缩招 ${changes.shrunkMajors} 专业`,
                        `Expanded ${changes.expandedMajors}, Shrunk ${changes.shrunkMajors}`,
                      )}
                    </span>
                  )}
                  {changes.addedMajors.length > 0 && (
                    <Tooltip content={changes.addedMajors.map((m) => trMajor(m)).join(isEn ? ', ' : '、')}>
                      <span className="inline-flex cursor-help items-center rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                        {isEn
                          ? `Added ${changes.addedMajors.length} ${changes.addedMajors.length === 1 ? 'major' : 'majors'} (${changes.addedMajors.slice(0, 2).map((m) => trMajor(m)).join(', ')}${changes.addedMajors.length > 2 ? '…' : ''})`
                          : `新增 ${changes.addedMajors.length} 专业（${changes.addedMajors.slice(0, 2).map((m) => trMajor(m)).join('、')}${changes.addedMajors.length > 2 ? '…' : ''}）`}
                      </span>
                    </Tooltip>
                  )}
                  {changes.removedMajors.length > 0 && (
                    <Tooltip content={changes.removedMajors.map((m) => trMajor(m)).join(isEn ? ', ' : '、')}>
                      <span className="inline-flex cursor-help items-center rounded-sm bg-[var(--c-danger-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-danger)]">
                        {isEn
                          ? `Removed ${changes.removedMajors.length} ${changes.removedMajors.length === 1 ? 'major' : 'majors'} (${changes.removedMajors.slice(0, 2).map((m) => trMajor(m)).join(', ')}${changes.removedMajors.length > 2 ? '…' : ''})`
                          : `停招 ${changes.removedMajors.length} 专业（${changes.removedMajors.slice(0, 2).map((m) => trMajor(m)).join('、')}${changes.removedMajors.length > 2 ? '…' : ''}）`}
                      </span>
                    </Tooltip>
                  )}
                  {changes.examChangedMajors > 0 && (
                    <span className="inline-flex items-center rounded-sm bg-[var(--c-amber-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-amber)]">
                      {t(`科目/教材调整 ${changes.examChangedMajors} 专业`, `${changes.examChangedMajors} exam/textbook updates`)}
                    </span>
                  )}
                </div>
              )}

              {entity.latestLine && (
                <Banner
                  type="warning"
                  description={
                    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>
                        <strong className="font-semibold text-[var(--c-fg)]">{t(`${latestYear} 单科控线：`, `${latestYear} Subject Cutoff: `)}</strong>
                        {trSingleCourseLine(entity.latestLine)}
                      </span>
                      {entity.scoreMinRange2026 && (
                        <span className="tnum inline-flex items-center rounded-sm bg-[var(--c-emerald-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-emerald)]">
                          {t(
                            `${latestYear} 最低录取分 ${entity.scoreMinRange2026[0]}—${entity.scoreMinRange2026[1]} 分`,
                            `${latestYear} Min Score ${entity.scoreMinRange2026[0]}–${entity.scoreMinRange2026[1]}`,
                          )}
                        </span>
                      )}
                    </span>
                  }
                  action={
                    entity.scoreSourceUrl2026 ? (
                      <ExternalActionLink href={entity.scoreSourceUrl2026}>
                        {t('分数线/控线公告', 'Cutoff Notice')}
                      </ExternalActionLink>
                    ) : undefined
                  }
                />
              )}
            </div>
          </section>
        )}

        {(yearEntries.length > 1 || entity.transitions.length > 0) && (
          <div className={entity.transitions.length > 0 ? 'grid gap-5 lg:grid-cols-12 lg:gap-6' : ''}>
            {yearEntries.length > 1 && (
              <section
                aria-labelledby="school-trend-heading"
                className={cn('space-y-4', entity.transitions.length > 0 ? 'lg:col-span-8' : '')}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
                  <h2 id="school-trend-heading" className="text-lg font-semibold text-[var(--c-fg)]">
                    {t('历年全校招生计划与报名走势', 'Historical Quota & Applicant Trend')}
                  </h2>
                  <span className="tnum text-sm text-[var(--c-muted-fg)]">
                    {t(
                      `累计总计划 ${fmt(entity.planTotal)} 人（${entity.firstYear}—${entity.lastYear}）`,
                      `Cumulative ${fmt(entity.planTotal)} (${entity.firstYear}–${entity.lastYear})`,
                    )}
                  </span>
                </div>
                <div className="civic-card p-4 sm:p-5">
                  <SimpleChart
                    height={250}
                    markLines={getPolicyMarkLines(locale)}
                    xData={yearEntries.map((e) => e.year)}
                    series={
                      hasApplicantsSeries
                        ? [
                            { name: t('全校招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'bar', color: theme.primary },
                            { name: t('全校报名人数', 'Applicants'), data: yearEntries.map((e) => e.applicants), type: 'line', color: '#cc7e0d' },
                          ]
                        : [{ name: t('全校招生计划', 'Total Quota'), data: yearEntries.map((e) => e.plan), type: 'line', color: theme.primary }]
                    }
                  />
                </div>
              </section>
            )}

            {entity.transitions.length > 0 && (
              <section aria-labelledby="school-history-heading" className="space-y-4 lg:col-span-4">
                <div className="border-b border-[var(--c-border)] pb-2.5">
                  <h2 id="school-history-heading" className="text-lg font-semibold text-[var(--c-fg)]">
                    {t('院校沿革与招考变迁', 'Institutional History & Transitions')}
                  </h2>
                </div>
                <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
                  {entity.transitions.map((tr, idx) => (
                    <li key={`${tr.year}-${idx}`} className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="tnum font-semibold text-[var(--c-fg)]">{tr.year ?? '—'}{t(' 年', '')}</span>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs font-medium leading-4',
                            tr.event === '停招'
                              ? 'border-[var(--c-danger)]/50 text-[var(--c-danger)]'
                              : tr.event === '转设' || tr.event === '更名'
                                ? 'border-[var(--c-amber)]/50 text-[var(--c-amber)]'
                                : 'border-[var(--c-accent)]/50 text-[var(--c-accent)]',
                          )}
                        >
                          {trEvent(tr.event)}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--c-fg-sub)]">{tr.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <section aria-labelledby="school-programs-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--c-border)] pb-3">
            <div>
              <h2 id="school-programs-heading" className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold text-[var(--c-fg)]">
                {viewMode === 'matrix' ? (
                  <>
                    <span>
                      {t(
                        `各专业历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表`,
                        `Yearly ${matrixMetric === 'plan' ? 'Quota' : matrixMetric === 'applicants' ? 'Applicants' : 'Quota/App Ratio'} Matrix`,
                      )}
                    </span>
                    <span className="tnum whitespace-nowrap text-sm font-medium text-[var(--c-muted-fg)]">
                      {matrixYears[0] ?? '—'}—{matrixYears[matrixYears.length - 1] ?? '—'}
                    </span>
                  </>
                ) : (
                  t(`${selectedYear} 年招生专业与考试科目`, `${selectedYear} Programs & Exam Subjects`)
                )}
              </h2>
              <p className="tnum mt-1 text-sm text-[var(--c-muted-fg)]">
                {viewMode === 'matrix' ? (
                  <>
                    <span className="hidden md:inline">
                      {t(`共 ${matrixRows.length} 个专业，首列固定便于横向对比`, `${matrixRows.length} majors, sticky first column`)}
                    </span>
                    <span className="md:hidden">
                      {t(`共 ${matrixRows.length} 个专业，按专业卡片展示历年走势`, `${matrixRows.length} majors, yearly card view`)}
                    </span>
                  </>
                ) : (
                  t(`当前显示 ${visible.length} / ${plans.length} 个专业`, `Showing ${visible.length} / ${plans.length} majors`)
                )}
              </p>
            </div>

            <div className="w-full sm:w-auto">
              <Segmented<'cards' | 'matrix'>
                size="small"
                value={viewMode}
                onChange={setViewMode}
                mobileBlock
                options={[
                  { value: 'cards', label: t('详细与科目', 'Details & Exams') },
                  { value: 'matrix', label: t('历年总表', 'Yearly Matrix') },
                ]}
              />
            </div>
          </div>

          <div className="civic-card overflow-hidden">
            <div className="space-y-2.5 border-b border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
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

                  {viewMode === 'cards' && availableYears.length > 1 && (
                    <Select
                      size="small"
                      value={String(selectedYear)}
                      optionList={availableYears.map((y) => ({ value: String(y), label: isEn ? String(y) : `${y} 年` }))}
                      onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                      className="w-[108px]"
                    />
                  )}

                  {viewMode === 'cards' && juniorTerm.length >= 2 && (
                    <>
                      <span className="inline-flex min-h-[30px] max-w-full items-center truncate rounded-sm bg-[var(--c-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                        {t(`「${juniorTerm}」可报 ${eligibleCount} 个`, `${eligibleCount} eligible for ${trJuniorMajor(juniorTerm)}`)}
                      </span>
                      <Checkbox checked={onlyEligible} onChange={(checked) => setOnlyEligible(checked)}>
                        <span className="text-sm">{t('仅看可报', 'Eligible Only')}</span>
                      </Checkbox>
                    </>
                  )}
                </div>

                <Input
                  size="small"
                  showClear
                  prefix={<Search size={14} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                  placeholder={t('搜专业或科目', 'Filter majors or exams')}
                  value={keyword}
                  onChange={(val) => setKeyword(val)}
                  className="w-full sm:w-[200px]"
                />
              </div>

              <RateLegend />
            </div>

            <div key={viewMode} className="soft-fade">
              {viewMode === 'matrix' ? (
                matrixRows.length === 0 ? (
                  <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-sm text-[var(--c-muted-fg)]">
                    <p>{t('没有匹配当前关键词的招生专业', 'No majors match the current keyword')}</p>
                    {keyword && (
                      <Button variant="secondary" size="small" onClick={() => setKeyword('')}>
                        {t('清空搜索词', 'Clear Filter')}
                      </Button>
                    )}
                  </div>
                ) : (
                <>
                  <div className="hidden md:block">
                    <DataTable<SchoolMatrixRow>
                      flush
                      rowKey="majorId"
                      columns={matrixColumns}
                      dataSource={matrixRows}
                    />
                  </div>
                  <ul className="divide-y divide-[var(--c-border)] md:hidden">
                    {matrixRows.map((row) => (
                      <li key={row.majorId} className="space-y-2.5 px-4 py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/majors/${row.majorId}`}
                            className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                          >
                            <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
                            <span className="truncate">{trMajor(row.major)}</span>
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
                                ? <span className={cn(y === latestYear && 'font-semibold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>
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
              ) : visible.length === 0 ? (
                <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-sm text-[var(--c-muted-fg)]">
                  <p>{t('当前筛选条件下暂无匹配的招生专业', 'No majors match the current filters')}</p>
                  {(keyword || onlyEligible) && (
                    <Button
                      variant="secondary"
                      size="small"
                      onClick={() => {
                        setKeyword('');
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
          </div>
        </section>

        {discontinuedMajors.length > 0 && (
          <div className="civic-card overflow-hidden">
            <CollapsibleItem
              variant="card"
              header={
                <span className="text-sm font-semibold text-[var(--c-amber)]">
                  {t(
                    `避坑提醒：该校近年曾招、${latestYear} 年未招生的专业（${discontinuedMajors.length} 个）`,
                    `Heads-up: Recently offered majors paused in ${latestYear} (${discontinuedMajors.length})`,
                  )}
                </span>
              }
            >
              <div className="flex flex-wrap gap-2">
                {discontinuedMajors.map((m) => (
                  <Link
                    key={m.majorId}
                    href={`/majors/${m.majorId}`}
                    className="tnum inline-flex items-center gap-1.5 rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-1 text-sm text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                  >
                    <strong className="font-medium text-[var(--c-fg)]">{trMajor(m.major)}</strong>
                    <span>{t(`（最近 ${m.lastYear} 年招 ${fmt(m.byYear[m.lastYear]?.total)} 人）`, `(Last ${m.lastYear}: ${fmt(m.byYear[m.lastYear]?.total)})`)}</span>
                  </Link>
                ))}
              </div>
            </CollapsibleItem>
          </div>
        )}
        {relatedSchools.length > 0 && (
          <section aria-labelledby="school-related-heading" className="space-y-4 border-t border-[var(--c-border)] pt-7 sm:pt-9">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--c-border)] pb-2.5">
              <h2 id="school-related-heading" className="text-lg font-semibold text-[var(--c-fg)]">
                {t(
                  `同城 / 同类在招高校推荐${entity.location ? `（${entity.location}优先）` : ''}`,
                  `Related Active Universities${entity.location ? ` (${trCity(entity.location)} & Peer)` : ''}`,
                )}
              </h2>
              <ActionLink href="/schools">{t('全部招生院校', 'All Universities')}</ActionLink>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedSchools.map((s) => (
                <Link
                  key={s.id}
                  href={`/schools/${s.id}`}
                  className="civic-card civic-card-hover group flex min-w-0 flex-col justify-between gap-2.5 p-4 text-[var(--c-fg)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--c-fg)] group-hover:text-[var(--c-accent)]">
                        {trSchool(s.name)}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
                        <SchoolTypeTag type={s.type} />
                        {s.location && <span className="truncate">{trCity(s.location)}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="tnum flex items-center justify-between gap-2 border-t border-[var(--c-border)] pt-2 text-xs text-[var(--c-muted-fg)]">
                    <span>{t(`${s.latestMajorCount} 专业 · 计划 ${fmt(s.latestPlan)}`, `${s.latestMajorCount} maj · ${fmt(s.latestPlan)}`)}</span>
                    {s.latestPlanRate != null && (
                      <strong className={getRateTextClass(s.latestPlanRate)}>{s.latestPlanRate}%</strong>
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
