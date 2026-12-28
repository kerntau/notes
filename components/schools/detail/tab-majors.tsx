'use client';

import { formatNumber } from '@/lib/zsb/metrics';
import { useMemo } from 'react';
import Link from 'next/link';
import { AdmissionFilters, AdmissionList } from '@/components/ui/admission-details';
import { Details } from '@/components/ui/details';
import { Columns, BookOpen } from '@/components/ui/icons';
import { isInScope, SCOPE_LABELS, type PlanRow } from '@/lib/zsb/query';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { HistoryMatrix, useHistoryMatrix } from '@/components/zsb/history-matrix';
import { admissionOrder, type AdmissionView } from '@/lib/zsb/use-admission-view';
import { usePlanMatches } from '@/lib/zsb/use-plan-matches';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';

/** 在专业列表与历年矩阵之间切换，保留关键词、年份和考生偏好。 */
export function TabMajors({
  view,
  latestYear,
  plansByYear,
}: {
  view: AdmissionView;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { selectedYear, viewMode, setViewMode, matrixMetric, setMatrixMetric,
    onlyEligible, setOnlyEligible, keyword, setKeyword, reset } = view;
  const { plans, juniorTerm, track, trackLabel, scope, canMatch, loading, error, retry } = usePlanMatches(plansByYear, selectedYear, view.candidate);
  const filtered = useMemo(
    () => !keyword.trim() ? plans : plans.filter(({ row, courses }) =>
      fuzzyMatchFields([row.major, row.code, row.scope, row.majorCategory, view.withCourses ? row.examBooks : null, ...courses], keyword)),
    [plans, keyword, view.withCourses],
  );
  const eligible = useMemo(() => filtered.filter((item) => isInScope(item, scope)), [filtered, scope]);
  const order = admissionOrder(onlyEligible && juniorTerm ? eligible : filtered, view, track);
  const visible = order.items;

  const matrix = useHistoryMatrix(plansByYear, view, false);
  const discontinued = matrix.rows.filter(({ latest }) => latest.year < latestYear && latest.year >= latestYear - 4);

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <AdmissionFilters
          search={{
            label: '搜索招生专业',
            placeholder: viewMode === 'matrix' || !view.withCourses ? '专业或代码' : '专业或科目',
            value: viewMode === 'matrix' ? view.matrixKeyword : keyword,
            onChange: setKeyword,
          }}
          extra={
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'matrix' ? 'cards' : 'matrix')}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[var(--c-accent)] sm:pointer-fine:min-h-8"
            >
              {viewMode === 'matrix'
                ? <><BookOpen size={16} aria-hidden />{view.withCourses ? '专业与科目' : '招生专业'}</>
                : <><Columns size={16} aria-hidden />历年总表</>}
            </button>
          }
          matrix={viewMode === 'matrix'}
          metric={matrixMetric}
          setMetric={setMatrixMetric}
          view={view} order={order}
          eligible={canMatch ? {
            label: `${juniorTerm} · ${SCOPE_LABELS[scope]} · ${trackLabel}  ${eligible.length} 个专业`,
            count: eligible.length, value: onlyEligible, onChange: setOnlyEligible,
          } : undefined}
          count={viewMode === 'matrix' ? `共 ${matrix.rows.length} 个专业` : `共 ${visible.length} 个专业`}
        />
        {error && <ErrorState message={error} action={<Button onClick={retry} variant="outline" size="sm">重试</Button>} />}
        {viewMode !== 'matrix' && loading && <p role="status" className="px-4 py-2 text-sm">正在核对报考范围…</p>}
        {viewMode !== 'matrix' && onlyEligible && juniorTerm && !canMatch ? null : viewMode === 'matrix' && !matrix.years.length ? (
          <p role="status" className="p-5 text-sm text-[var(--c-fg-sub)]">该校没有可比的普通报名数据，请切换到总计划。</p>
        ) : viewMode === 'matrix' ? (
          <HistoryMatrix {...matrix} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={order.missing || order.zero ? `暂无已列明${trackLabel}名额的专业` : '没有符合条件的专业'}
            description={onlyEligible && juniorTerm && filtered.length
              ? `未找到与${juniorTerm}匹配且有${trackLabel}名额的专业。未公布的名额请向学校核实。`
              : order.missing ? '部分名额由学校统一分配，具体情况请查阅当年招生简章。' : '请尝试调整年份或筛选条件。'}
            action={<Button onClick={reset} variant="outline">查看全部专业</Button>}
          />
        ) : (
          <AdmissionList order={order} context={view} items={visible} bySchool={false} track={track} trackLabel={trackLabel} />
        )}
      </div>

      {discontinued.length > 0 && (
        <Details
          trigger={
            <span className="text-base font-semibold text-[var(--c-amber)]">
              近年曾招但 {latestYear} 年未招生的专业（{discontinued.length} 个）
            </span>
          }
        >
          <div className="grid gap-x-6 sm:grid-cols-2">
            {discontinued.map(({ id, name, latest }) => (
              <Link prefetch={false} key={id} href={`/majors/${id}/?year=${latest.year}`} className="tnum flex min-h-11 flex-wrap items-center justify-between gap-x-2 text-sm hover:text-primary">
                <strong>{name}</strong>
                <span>最近 {latest.year} 年 · {formatNumber(latest.planTotalNum)} 人</span>
              </Link>
            ))}
          </div>
        </Details>
      )}
    </div>
  );
}
