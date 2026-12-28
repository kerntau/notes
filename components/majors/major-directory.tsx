'use client';

import { useMemo } from 'react';
import { DirectoryResults, DirectoryRow, DirectoryTools, directorySort, orderMetric } from '@/components/ui/directory-layout';
import { LoadingRows } from '@/components/ui/loading-rows';
import { formatNumber } from '@/lib/zsb/metrics';
import { HighlightText } from '@/components/ui/highlight-text';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import type { MajorEntity, SearchIndexEntry } from '@/lib/zsb/data';
import { fuzzyMatchFields, scoreSearchEntry } from '@/lib/zsb/search';
import { useDirectoryQuery } from '@/lib/zsb/use-eligible-summary';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';

const DEFAULTS = { q: '', category: '', status: 'active', sort: '', eligible: '', page: '', course: '' };
const PAGE_SIZE = 24;

type DirectoryMajor = Pick<MajorEntity,
  'id' | 'name' | 'code' | 'codes' | 'examCourses' | 'courseCounts' | 'majorCategory' | 'topCourses' | 'isActive2026' | 'latestPlan' | 'latestPlanRegular' |
  'latestApplicants' | 'latestPlanRate' | 'latestSchoolCount' | 'latestPublicSchools' | 'latestPublicPlan' |
  'latestPrivateSchools' | 'planTotal' | 'yearCount' | 'lastYear' | 'schoolCount'
> & { search?: SearchIndexEntry };

/** 按学科门类、考试科目和可报范围浏览本科专业。 */
export function MajorDirectory({ rows }: { rows: DirectoryMajor[] }) {
  const { params, write, onlyEligible, detailQuery, summary } = useDirectoryQuery(DEFAULTS);
  const update = (patch: Partial<typeof DEFAULTS>) => write({ ...patch, page: '' });
  const { juniorMajor, enabled: hasJunior, readySummary, trackLabel, scopeLabel, error: summaryError, retry, byMajor } = summary;

  const poolByStatus = useMemo(
    () => params.status === 'all' ? rows : rows.filter((r) => r.isActive2026 === (params.status !== 'stopped')),
    [rows, params.status],
  );

  const activeTotal = useMemo(() => rows.filter((r) => r.isActive2026).length, [rows]);
  const eligibleByCourse = useMemo(() => {
    const result = new Map<string, { count: number; seats: number }>();
    for (const { row, courses, plan } of summary.items) {
      for (const course of new Set(courses)) {
        const key = row.majorId + '|' + course;
        const hit = result.get(key) ?? { count: 0, seats: 0 };
        hit.count++;
        hit.seats += plan;
        result.set(key, hit);
      }
    }
    return result;
  }, [summary.items]);
  function eligibleFor(id: string, course?: string) {
    return course ? eligibleByCourse.get(id + '|' + course) : byMajor.get(id);
  }
  const { searched, hits } = useMemo(() => {
    const needle = params.q.trim();
    const hits = new Map<string, { score: number; indices?: number[]; course?: string }>();
    const searched = !needle ? poolByStatus : poolByStatus.filter((row) => {
      if (!row.search) return fuzzyMatchFields([row.name, ...row.codes, row.majorCategory, ...row.examCourses], needle);
      const hit = scoreSearchEntry(row.search, needle);
      if (!hit) return false;
      const course = hit.matchedTerm && row.examCourses.includes(hit.matchedTerm) ? hit.matchedTerm : undefined;
      hits.set(row.id, { score: hit.score, indices: hit.matchIndices, course });
      return true;
    });
    return { searched, hits };
  }, [poolByStatus, params.q]);

  // 筛选抽屉与列表采用相同的交集，避免将甲校的可报名额和乙校的考试科目拼在一起。
  function resultsFor(values: { category?: string; course?: string; eligible: string }) {
    const { category, course } = values;
    const matched = values.eligible === '1' && hasJunior && readySummary;
    const counts = new Map<string, number>();
    const subjects = new Map<string, number>();
    let available = 0;
    const filtered = searched.filter((row) => {
      const exam = course || hits.get(row.id)?.course;
      const inCategory = !category || row.majorCategory === category;
      if (inCategory) {
        for (const subject of row.examCourses) {
          if (!matched || eligibleFor(row.id, subject)) subjects.set(subject, (subjects.get(subject) ?? 0) + 1);
        }
      }
      if (course && !row.examCourses.includes(course)) return false;
      if (matched && !eligibleFor(row.id, exam)) return false;
      available++;
      const name = row.majorCategory;
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      return inCategory;
    });
    if (category && !counts.has(category)) counts.set(category, 0);
    if (course && !subjects.has(course)) subjects.set(course, 0);
    const byFrequency = ([a, first]: [string, number], [b, second]: [string, number]) =>
      second - first || a.localeCompare(b, 'zh-CN');
    const fields = [{
      key: 'category' as const, label: '学科门类', placeholder: '全部学科',
      options: [{ value: '', label: '全部学科', count: available },
        ...[...counts].sort(byFrequency).map(([name, count]) => ({ value: name, label: name, count }))],
    }, {
      key: 'course' as const, label: '专业课', placeholder: '全部专业课',
      options: [...subjects].sort(byFrequency).map(([value, count]) => ({ value, label: value, description: count + ' 个专业' })),
    }];
    return { filtered, fields };
  }
  const { filtered, fields } = resultsFor(params);
  const sort = directorySort(params);
  filtered.sort((a, b) => {
    if (sort === 'relevance') {
      const diff = (hits.get(b.id)?.score ?? 0) - (hits.get(a.id)?.score ?? 0);
      if (diff !== 0) return diff;
    }
    if (sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
    if (sort.startsWith('applicants')) return orderMetric(a.latestApplicants, b.latestApplicants, sort);
    if (sort.startsWith('regular')) return orderMetric(a.latestPlanRegular, b.latestPlanRegular, sort);
    if (sort.startsWith('rate')) return orderMetric(a.latestPlanRate, b.latestPlanRate, sort);
    if (sort === 'schools') return b.latestSchoolCount - a.latestSchoolCount || orderMetric(a.latestPlan, b.latestPlan, sort);
    if (sort === 'publicSchools') return b.latestPublicSchools - a.latestPublicSchools || orderMetric(a.latestPublicPlan, b.latestPublicPlan, sort);
    if (sort === 'total') return b.planTotal - a.planTotal;
    return orderMetric(a.latestPlan, b.latestPlan, sort);
  });

  const page = Math.min(Math.max(1, Number.parseInt(params.page, 10) || 1), Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));

  const maximum = Math.max(0, ...filtered.map((row) => row.latestPlan ?? 0));
  const waitingForSummary = hasJunior && onlyEligible && !readySummary;
  const dirty =
    params.q !== '' || params.course !== '' ||
    params.category !== '' ||
    params.status !== 'active' ||
    params.sort !== '' ||
    onlyEligible;

  return (
    <div className="directory directory-majors" aria-busy={summary.matching}>
      <DirectoryTools
        title="本科专业库"
        placeholder="搜专业、代码或科目"
        params={params}
        update={update}
        total={rows.length}
        activeCount={activeTotal}
        sorts={[
          { value: 'schools', label: '招生院校最多' },
          { value: 'publicSchools', label: '公办院校最多' },
          { value: 'total', label: '累计计划最多' },
          { value: 'name', label: '按专业名称' },
        ]}
        fields={fields} draftFields={(values) => resultsFor(values).fields}
        match={hasJunior ? {
          label: `${juniorMajor} · 2026 ${trackLabel} · ${scopeLabel}${readySummary || summaryError ? '' : ' · 正在匹配…'}`,
          ready: readySummary,
        } : undefined}
        count={waitingForSummary ? (summaryError ? '匹配失败' : '正在匹配…') : `共 ${filtered.length} 个专业${params.course || [...hits.values()].some((item) => item.course) ? ' · 按专业汇总' : ''}`}
        onReset={dirty ? () => update(DEFAULTS) : undefined}
      />

      {summaryError && <ErrorState message={summaryError} action={<Button onClick={retry} variant="outline" size="sm">重试</Button>} />}
      {readySummary && byMajor.size === 0 && (
        <p role="status" className="text-sm text-[var(--c-fg-sub)]">暂无匹配且已公布的{trackLabel}名额。未公布的专业请向学校核实。</p>
      )}

      {waitingForSummary && summaryError ? null : waitingForSummary ? (
        <LoadingRows rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的专业"
          description="请调整招生状态、学科门类或关键词。"
          action={<Button onClick={() => update(DEFAULTS)} variant="secondary">重置筛选</Button>}
        />
      ) : (
        <DirectoryResults sort={directorySort(params)} onOrder={(sort) => update({ sort })} entity="本科专业" detail="招生院校与专业课">
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((major) => {
            const course = params.course || hits.get(major.id)?.course;
            const eligible = readySummary ? eligibleFor(major.id, course) : undefined;
            const courses = major.topCourses;
            const examNote = course && (
              <span className="text-primary">{major.courseCounts[major.examCourses.indexOf(course)]} 校考 {course}</span>
            );
            const detail = new URLSearchParams(eligible ? detailQuery : undefined);
            if (course) detail.set('course', course);
            return (
              <DirectoryRow
                key={major.id}
                href={`/majors/${major.id}/${detail.size ? '?' + detail : ''}`}
                emblem={<MajorCategoryBadge majorId={major.id} name={major.name} category={major.majorCategory} size="lg" />}
                name={<HighlightText text={major.name} indices={hits.get(major.id)?.indices} />}
                meta={
                  <>
                    {major.majorCategory && <span>{major.majorCategory}</span>}
                    {major.code && <span className="hidden sm:inline">{major.codes.length > 1 ? major.codes.join(' / ') : major.code}</span>}
                    <span className="lg:hidden">{major.latestSchoolCount} 校 · 公办 {major.latestPublicSchools} · 民办 {major.latestPrivateSchools}</span>
                    <span className="hidden lg:inline">招生 {major.yearCount} 年</span>
                  </>
                }
                eligible={eligible ? `可报 ${eligible.count} 校 · ${trackLabel} ${formatNumber(eligible.seats)} 人` : undefined}
                note={
                  <>
                    <p className="hidden lg:block">
                      {major.latestSchoolCount} 所院校 · 公办 {major.latestPublicSchools} 所 · 民办 {major.latestPrivateSchools} 所
                    </p>
                    <p className="mt-0.5 text-caption text-muted-foreground" title={course || courses.join('、')}>
                      {examNote || (courses.length > 0 ? `专业课　${courses.join('、')}` : '专业课未公布')}
                    </p>
                    {(!major.isActive2026 || params.sort === 'total') && (
                      <p className="text-xs text-[var(--c-muted-fg)]">
                        历年累计计划 {formatNumber(major.planTotal)} 人 · 共 {major.schoolCount} 所院校
                      </p>
                    )}
                  </>
                }
                mobileMetric={params.sort === 'total' ? { label: '累计计划', value: major.planTotal }
                  : params.sort === 'schools' ? { label: '招生院校', value: major.latestSchoolCount }
                  : params.sort === 'publicSchools' ? { label: '公办院校', value: major.latestPublicSchools } : undefined}
                mobileNote={examNote || (courses.length > 0 && !eligible
                  ? <><span className="text-muted-foreground">专业课　</span>{courses.slice(0, 2).join('、')}</>
                  : undefined)}
                year={major.lastYear}
                plan={major.latestPlan}
                regular={major.latestPlanRegular}
                maximum={maximum}
                sort={params.sort}
                applicants={major.latestApplicants}
                rate={major.latestPlanRate}
              />
            );
          })}
        </DirectoryResults>
      )}
      {!waitingForSummary && (
        <Pagination label="本科专业分页" totalItems={filtered.length} page={page} pageSize={PAGE_SIZE}
          onPageChange={(next) => {
            write({ page: next === 1 ? '' : String(next) });
            window.scrollTo({ top: 0 });
          }} />
      )}
    </div>
  );
}
