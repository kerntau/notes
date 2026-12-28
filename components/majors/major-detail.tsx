'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CompareButton } from '@/components/schools/compare/provider';
import { MajorProfile } from './major-profile';
import { FilterOptions } from '@/components/ui/filter-options';
import { AdmissionContext, AdmissionFilters, AdmissionList, AdmissionNavigation } from '@/components/ui/admission-details';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { SectionTabs } from '@/components/ui/section-tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Banknote, ChartNoAxesCombined, Check, ChevronDown } from '@/components/ui/icons';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { Details } from '@/components/ui/details';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type MajorEntity } from '@/lib/zsb/data';
import { buildCourseClusters, buildTuitionCompetitionTiers } from '@/lib/zsb/analysis';
import { formatNumber as fmt, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { isInScope, SCOPE_LABELS, schoolCategoryOf, type PlanRow, type QueryItem } from '@/lib/zsb/query';
import { HistoryMatrix, useHistoryMatrix } from '@/components/zsb/history-matrix';
import { admissionOrder, useAdmissionView } from '@/lib/zsb/use-admission-view';
import { usePlanMatches } from '@/lib/zsb/use-plan-matches';
import { unpackYears, type packPlans } from '@/lib/zsb/plan-archive.mjs';
import { Button } from '@/components/ui/button';
import { CourseSummary } from '@/components/analysis/course-summary';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { MajorTrends } from './major-trends';

const schoolTypes = [
  { value: 'all', label: '全部' },
  { value: '公办', label: '公办' },
  { value: '民办', label: '民办' },
];

function pricedPlans(items: QueryItem[]) {
  return items.flatMap(({ id, row, plan }) => row.tuitionNum == null ? [] : [{ id, row, plan, price: row.tuitionNum }])
    .sort((a, b) => a.price - b.price || a.row.school.localeCompare(b.row.school, 'zh-CN'));
}

/** 按年学费升序比较有金额记录的院校，分组统计仍按当前筛选的全部计划计算。 */
function TuitionComparison({ items, priced, trackLabel, track }: {
  items: QueryItem[];
  priced: ReturnType<typeof pricedPlans>;
  trackLabel: string;
  track: ReturnType<typeof usePlanMatches>['track'];
}) {
  const ordinary = track === 'regular' || track === 'all';
  const tiers = buildTuitionCompetitionTiers(items).filter((tier) => tier.count > 0);
  return (
    <div className="tnum space-y-3">
      <p className="text-caption leading-5 text-muted-foreground">
        {items.length} 条计划中有 {priced.length} 条收录了学费金额，不含住宿费。{ordinary && '计划报名比仅统计普通考生。'}
      </p>
      <Table className="table-fixed text-sm" aria-label="按学费从低到高排列的院校">
        <TableHeader>
          <TableRow className="bg-muted text-xs">
            <TableHead scope="col">院校</TableHead>
            <TableHead scope="col" className="w-20 px-1 text-right sm:w-28">年学费（元）</TableHead>
            <TableHead scope="col" className="w-22 pl-1 text-right sm:w-28">{ordinary ? '计划报名比' : trackLabel + '计划'}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {priced.map(({ id, row, price, plan }) => (
            <TableRow key={id}>
              <TableCell className="whitespace-normal">
                <Link prefetch={false} href={`/schools/${row.schoolId}/?tab=cost&year=${row.year}&track=${track}`} className="flex min-h-11 items-center text-balance font-medium hover:text-primary">
                  {row.school}
                </Link>
              </TableCell>
              <TableCell className="px-1 text-right font-semibold">{fmt(price)}</TableCell>
              <TableCell className={'pl-1 text-right font-medium ' + (ordinary ? getRateTextClass(row.planRatePct) : '')}>
                {ordinary ? formatPercent(row.planRatePct) : plan == null ? '—' : fmt(plan) + ' 人'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {ordinary && items.length > 1 && tiers.length > 0 && (
        <Details inline trigger="全部筛选结果的分组统计">
          <ul className="divide-y divide-border">
            {tiers.map((tier) => (
              <li key={tier.key} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm text-secondary-foreground">
                <div>
                  <p className="font-semibold text-foreground">{tier.title}</p>
                  <p>{tier.schools} 所 · {track === 'all' ? '总' : trackLabel}计划 {fmt(tier.seats)} 人</p>
                </div>
                <div>
                  <p className={getRateTextClass(tier.weightedRatePct)}>计划报名比 {formatPercent(tier.weightedRatePct)}</p>
                  {tier.surplusCount > 0 && <p>{tier.surplusCount} 条计划达到或超过 100%</p>}
                </div>
              </li>
            ))}
          </ul>
        </Details>
      )}
    </div>
  );
}

/** 专业档案按院校、专业课和历年计划查询，同一组院校筛选条件跨视图保留。 */
export function MajorDetail({
  entity,
  latestYear,
  archive,
}: {
  entity: MajorEntity;
  latestYear: number;
  archive: ReturnType<typeof packPlans>;
}) {
  const plansByYear = useMemo<Record<number, PlanRow[]>>(() => unpackYears(archive), [archive]);
  const view = useAdmissionView(plansByYear, latestYear);
  const { selectedYear, viewMode, setViewMode, matrixMetric, setMatrixMetric,
    onlyEligible, setOnlyEligible, keyword, setKeyword, typeFilter, setTypeFilter, reset } = view;
  const [dialog, setDialog] = useState<'trends' | 'tuition' | null>(null);
  const { plans, juniorTerm, track, trackLabel, scope, canMatch, loading, error, retry } = usePlanMatches(plansByYear, selectedYear, view.candidate);
  const candidates = useMemo(() => plans.filter(({ row }) =>
    typeFilter === 'all' || schoolCategoryOf(row) === typeFilter,
  ), [plans, typeFilter]);
  const commonCourses = useMemo(() => buildCourseClusters(
    candidates.filter((item) => onlyEligible && juniorTerm ? isInScope(item, scope) : view.includeEmpty || (item.plan ?? 0) > 0),
  ), [onlyEligible, juniorTerm, candidates, scope, view.includeEmpty]);
  const filtered = useMemo(() => candidates.filter(({ row, courses }) =>
    (!view.course || courses.includes(view.course)) &&
    (!keyword.trim() || fuzzyMatchFields([row.school, row.location, ...courses], keyword)),
  ), [candidates, keyword, view.course]);
  const eligible = useMemo(() => filtered.filter((item) => isInScope(item, scope)), [filtered, scope]);
  const order = admissionOrder(onlyEligible && juniorTerm ? eligible : filtered, view, track);
  const visible = order.items;

  const priced = useMemo(() => pricedPlans(visible), [visible]);
  const courseClusters = useMemo(() => viewMode === 'courses' ? buildCourseClusters(visible) : [], [visible, viewMode]);

  const matrix = useHistoryMatrix(plansByYear, view, true);
  const discontinued = matrix.rows.filter(({ latest }) => latest.year < latestYear && latest.year >= latestYear - 4);

  const total = viewMode === 'matrix' ? matrix.rows.length : viewMode === 'courses' ? courseClusters.length : visible.length;
  const unit = viewMode === 'courses' ? '门' : '所';
  const trendTitle = entity.years.length > 1 ? '专业趋势' : '专业概况';

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:gap-5">
      <header>
        <AdmissionNavigation directory="majors" title={entity.name}>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <CompareButton majorId={entity.id} year={selectedYear} candidates={visible.map(({ row }) => row.schoolId)} label="对比" />
            <Button variant="ghost" className="text-primary" aria-haspopup="dialog" onClick={() => setDialog('trends')}>
              <ChartNoAxesCombined size={17} aria-hidden />
              {trendTitle}
            </Button>
          </div>
        </AdmissionNavigation>
        <AdmissionContext view={view} />
        <MajorProfile entity={entity} track={track} plans={plans} year={selectedYear} chooseYear={view.selectBar}
          courses={commonCourses} activeCourse={view.course} chooseCourse={view.selectCourse} />
      </header>

      <AdaptiveDialog
        title={entity.name + ' · ' + trendTitle}
        open={dialog === 'trends'}
        close={() => setDialog(null)}
        fitContent
      >
        <MajorTrends entity={entity} plansByYear={plansByYear} initialYear={selectedYear} onVisit={(year) => {
          setDialog(null);
          view.selectBar(year);
        }} />
      </AdaptiveDialog>
      <AdaptiveDialog
        title={`${selectedYear} 年学费与${track === 'all' || track === 'regular' ? '竞争情况' : trackLabel + '计划'}`}
        open={dialog === 'tuition'}
        close={() => setDialog(null)}
        fitContent
      >
        <TuitionComparison items={visible} priced={priced} track={track} trackLabel={trackLabel} />
      </AdaptiveDialog>

      <SectionTabs
        ariaLabel="招生院校展示方式"
        className="sticky top-[var(--header-h)] z-20 border-border bg-background/95 backdrop-blur-md"
        panelClassName="pt-3 sm:pt-4"
        activeKey={viewMode}
        onChange={setViewMode}
        items={[
          { key: 'cards', label: '招生院校' },
          ...(view.withCourses ? [{ key: 'courses' as const, label: '按专业课' }] : []),
          { key: 'matrix', label: '历年总表' },
        ]}
      >
        <div className="min-w-0">
          <AdmissionFilters
            search={{
              label: '搜索招生院校',
              placeholder: viewMode === 'matrix' || !view.withCourses ? '院校或城市' : '院校或科目',
              value: viewMode === 'matrix' ? view.matrixKeyword : view.course || keyword,
              onChange: setKeyword,
            }}
            extra={viewMode !== 'matrix' && priced.length > 0 && (
              <button
                type="button"
                aria-haspopup="dialog"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 text-sm font-medium text-[var(--c-accent)] sm:pointer-fine:min-h-8"
                onClick={() => setDialog('tuition')}
              >
                <Banknote size={16} aria-hidden className="max-[365px]:hidden" />
                <span>学费{priced.length > 1 && <span className={canMatch ? 'max-sm:sr-only' : undefined}>对比</span>}</span>
              </button>
            )}
            matrix={viewMode === 'matrix'}
            metric={matrixMetric}
            setMetric={setMatrixMetric}
            view={view} order={order}
            eligible={canMatch ? {
              label: `${juniorTerm} · ${SCOPE_LABELS[scope]} · ${trackLabel}  ${eligible.length} 所`,
              count: eligible.length, value: onlyEligible, onChange: setOnlyEligible,
            } : undefined}
            count={`共 ${total} ${unit}${viewMode === 'courses' ? '专业课' : '院校'}`}
            mobileFilter={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="tnum gap-1 px-1">
                    <span className="sr-only">院校性质</span>
                    {typeFilter === 'all' ? '全部' : typeFilter} · {total}<span className="max-[365px]:sr-only">{unit}</span>
                    <ChevronDown size={15} aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" aria-label="院校性质">
                  {schoolTypes.map(({ value, label }) => (
                    <DropdownMenuItem key={value} onSelect={() => setTypeFilter(value)}>
                      {value === 'all' ? '全部院校' : label}
                      {typeFilter === value && <Check className="ml-auto" size={16} aria-label="已选" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            }
          >
            <div className="hidden sm:block">
              <FilterOptions label="院校性质" size="sm" value={typeFilter} onChange={setTypeFilter} options={schoolTypes} />
            </div>
          </AdmissionFilters>
          {error && <ErrorState message={error} action={<Button size="sm" onClick={retry}>重试</Button>} />}
          {viewMode !== 'matrix' && loading && <p role="status" className="px-4 py-2 text-sm">正在核对报考范围…</p>}
          {viewMode !== 'matrix' && onlyEligible && juniorTerm && !canMatch ? null : viewMode === 'matrix' && !matrix.years.length ? (
            <p role="status" className="p-5 text-sm text-[var(--c-fg-sub)]">该专业没有可比的普通报名数据，请切换到总计划。</p>
          ) : viewMode === 'matrix' ? (
            <HistoryMatrix {...matrix} />
          ) : visible.length === 0 ? (
            <EmptyState
              title={order.missing || order.zero ? `暂无已列明${trackLabel}名额的院校` : '没有符合条件的院校'}
              description={onlyEligible && juniorTerm && filtered.length
                ? `未找到与${juniorTerm}匹配且有${trackLabel}名额的院校。未公布的名额请向学校核实。`
                : order.missing ? '部分名额由学校统一分配，具体情况请查阅当年招生简章。' : '请尝试调整年份或筛选条件。'}
              action={<Button onClick={reset}>查看全部院校</Button>}
            />
          ) : viewMode === 'courses' ? (
            courseClusters.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--c-muted-fg)]">暂无专业课分类信息</div>
            ) : (
              <div className="divide-y divide-[var(--c-border)] px-3 sm:px-5">
                {courseClusters.map((cluster, index) => (
                  <Details
                    inline
                    key={`${selectedYear}-${cluster.course}`}
                    defaultIsOpen={index === 0}
                    trigger={<CourseSummary cluster={cluster} trackLabel={trackLabel} />}
                  >
                    <AdmissionList order={order} context={view} items={cluster.items} bySchool track={track} trackLabel={trackLabel} />
                  </Details>
                ))}
              </div>
            )
          ) : (
            <AdmissionList order={order} context={view} items={visible} bySchool={true} track={track} trackLabel={trackLabel} />
          )}
        </div>
      </SectionTabs>

      {discontinued.length > 0 && (
        <Details
          trigger={
            <span className="text-base font-semibold text-[var(--c-amber)]">
              近年曾招但 {latestYear} 年未招生的院校（{discontinued.length} 所）
            </span>
          }
        >
          <div className="grid gap-x-6 sm:grid-cols-2">
            {discontinued.map(({ id, name, latest }) => (
              <Link prefetch={false} key={id} href={`/schools/${id}/?year=${latest.year}`} className="tnum flex min-h-11 flex-wrap items-center justify-between gap-x-2 text-sm hover:text-primary">
                <strong>{name}</strong>
                <span>最近 {latest.year} 年 · {fmt(latest.planTotalNum)} 人</span>
              </Link>
            ))}
          </div>
        </Details>
      )}
    </div>
  );
}
