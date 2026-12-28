'use client';

import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { useState } from 'react';
import Link from 'next/link';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { ArrowRight, Check, LayoutGrid, Search, X } from '@/components/ui/icons';
import { SearchField } from '@/components/ui/search-field';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { confirmedNoMath, type PlanRow, type QueryDiagnostics, type QueryItem, type Track } from '@/lib/zsb/query';
import type { MajorSummaryItem } from './major-summary-grid';

/** 桌面侧栏和手机专业选择面板均按当前报考条件列出目标专业。 */
export function MajorNavigator({ summaries, selected, choose }: {
  summaries: MajorSummaryItem[];
  selected?: string;
  choose: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const term = query.trim();
  const visible = term ? summaries.filter((m) => fuzzyMatchFields([m.major, m.items[0].row.code], term)) : summaries;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <SearchField value={query} onChange={setQuery} isLabelHidden hasClear label="搜索本科专业"
        startIcon={<Search size={17} aria-hidden />} placeholder="搜索专业名称或代码" />
      <div className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {(!term || selected) && (
          <button type="button" className="major-option" aria-pressed={!selected} onClick={() => { setQuery(''); choose(''); }}>
            <LayoutGrid size={20} className="mx-0.5 shrink-0" />
            <span className="flex-1">全部专业</span>
            {!selected && <Check size={17} aria-hidden />}
          </button>
        )}
        {visible.map((m) => (
          <button key={m.majorId} type="button" aria-pressed={selected === m.majorId}
            className="major-option" onClick={() => choose(m.majorId)}>
            <MajorCategoryBadge majorId={m.majorId} category={m.category} size="xs" />
            <span className="min-w-0 flex-1 break-words">{m.major}</span>
            <span className="tnum shrink-0 text-xs font-normal">{m.schoolCount} 所</span>
          </button>
        ))}
        {!visible.length && <p className="py-5 text-center text-sm text-muted-foreground">{term ? '没有找到这个专业' : '当前条件下暂无专业'}</p>}
      </div>
    </div>
  );
}

/** 仅在普通报名数据完整时给出合计，科目按钮直接筛出同考院校。 */
export function MajorOverview({ target, items, diagnostics, track, context, course, selectCourse }: {
  context: Record<string, string>;
  target: PlanRow;
  items: QueryItem[];
  diagnostics: QueryDiagnostics;
  track: Track;
  course: string;
  selectCourse: (name: string) => void;
}) {
  const comparable = (track === 'regular' || track === 'all') && diagnostics.weightedRateSampleRows === items.length;
  const applicants = comparable ? items.reduce((sum, item) => sum + (item.row.applicantsNum ?? 0), 0) : null;
  const noMath = items.filter(confirmedNoMath).length;
  const courses = diagnostics.topCourses;
  return (
    <section className="space-y-2 border-t border-border pt-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-md font-bold">
          <MajorCategoryBadge majorId={target.majorId} category={target.majorCategory} size="sm" />
          {target.major}
        </h2>
        <Link prefetch={false} href={`/majors/${target.majorId}/?year=${target.year}&${new URLSearchParams(context)}`}
          className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium text-primary">
          专业档案<ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      {items.length > 0 && (
        <dl className="tnum flex justify-between gap-3 text-sm text-muted-foreground sm:justify-start sm:gap-12">
          {applicants != null && (
            <>
              <div><dt>普通报名</dt><dd className="mt-0.5 text-title font-semibold text-foreground">{formatNumber(applicants)} 人</dd></div>
              <div><dt>计划报名比</dt><dd className="mt-0.5 text-title font-semibold text-foreground">{formatPercent(diagnostics.weightedRatePct)}</dd></div>
            </>
          )}
          {noMath > 0 && <div><dt>不考数学</dt><dd className="mt-0.5 text-title font-semibold text-foreground">{noMath} 所</dd></div>}
        </dl>
      )}
      {courses.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 pt-1 sm:gap-x-3">
          <span className="w-full text-sm text-muted-foreground sm:w-auto">常考专业课</span>
          {courses.map(({ course: name, schools }) => (
            <button type="button" key={name} aria-pressed={course === name}
              className="group flex min-h-11 min-w-0 items-center text-left text-sm hover:text-primary aria-pressed:text-primary"
              onClick={() => selectCourse(name === course ? '' : name)}>
              <span className="flex items-center gap-2 rounded-md bg-background px-2.5 py-1.5 group-aria-pressed:bg-accent">
                {name}<span className="shrink-0 text-xs text-muted-foreground">{schools} 所</span>
                {course === name && <X size={14} aria-hidden />}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
