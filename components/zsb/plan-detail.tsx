'use client';

import { usePlanContext } from '@/lib/zsb/use-candidate';
import { displayExamLine, scoreSourceLabel } from '@/lib/zsb/score-lines';
import { CompareButton } from '@/components/schools/compare/provider';

import Link from 'next/link';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { cn } from '@/components/ui/cn';
import { ExternalLink } from '@/components/ui/icons';
import { AdmissionsPhone } from './admissions-phone';
import { Button } from '@/components/ui/button';
import { Details } from '@/components/ui/details';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { ExamMetaTags, buildRateScopeNote } from './plan-badges';
import { MatchStatus } from './match-status';
import { PlanNotes } from './plan-notes';
import type { SchoolContact } from '@/lib/zsb/data';
import { formatNumber as fmt, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { planOf, schoolCategoryOf, supportsCourses, trackExamNote, TRACKS, type QueryItem, type Track, type PlanHistoryPoint } from '@/lib/zsb/query';

export type PlanEntry = QueryItem & { history?: PlanHistoryPoint[] };

function PlanFigures({ item, track, trackShort }: { item: PlanEntry; track: Track; trackShort: string }) {
  const { row } = item;
  const showRegular = track === 'regular' && row.applicantsNum != null;
  const primary = track === 'all' ? '总计划' : trackShort + '计划';
  const totals = [{ label: primary, value: item.plan }];
  if (track === 'all') totals.push({ label: '普通计划', value: row.planRegularNum ?? null });
  if (showRegular || track === 'all') {
    totals.push({ label: '普通报名', value: row.applicantsNum ?? null });
  } else {
    totals.push({ label: '总计划', value: row.planTotalNum ?? null });
  }
  const details = [
    { label: '总计划', value: row.planTotalNum },
    ...TRACKS.filter(({ value }) => value !== 'all').map(({ short, value }) => ({
      label: short + '计划', value: planOf(row, value),
    })),
  ].filter(({ label, value }) => value != null && !totals.some((entry) => entry.label === label));
  return (
    <div className="tnum space-y-2">
      <dl className="flex flex-wrap justify-between gap-x-2 gap-y-3 max-[359px]:gap-x-1">
        {totals.map(({ label, value }, index) => (
          <div key={label}>
            <dt className="text-caption text-muted-foreground">{label}</dt>
            <dd className={cn('mt-1 text-xl leading-tight font-semibold max-[359px]:text-lg', index === 0 ? 'text-primary' : 'text-foreground')}>
              {fmt(value)}{value != null && <span className="ml-0.5 text-xs font-normal text-muted-foreground">人</span>}
            </dd>
          </div>
        ))}
        {showRegular && (
          <div>
            <dt className="text-caption text-muted-foreground">计划报名比</dt>
            <dd className={cn('mt-1 text-xl leading-tight font-semibold max-[359px]:text-lg', getRateTextClass(row.planRatePct))}>{formatPercent(row.planRatePct)}</dd>
          </div>
        )}
      </dl>
      {details.length > 0 && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-secondary-foreground">
          {details.map(({ label, value }) => (
            <div key={label} className="inline-flex gap-1"><dt>{label}</dt><dd>{fmt(value)} 人</dd></div>
          ))}
        </dl>
      )}
      {track === 'all' && row.planRatePct != null && (
        <p className="text-caption">普通计划报名比 <strong className={getRateTextClass(row.planRatePct)}>{formatPercent(row.planRatePct)}</strong></p>
      )}
    </div>
  );
}

/** 只挂载当前选中的计划，退出面板后保留原列表和滚动位置。 */
export function PlanDetail({ open, item, school, track, trackShort, mode, context: provided, close }: {
  context?: Record<string, string>;
  open: boolean;
  mode: 'school' | 'major' | 'both';
  item: PlanEntry;
  school?: SchoolContact;
  track: Track;
  trackShort: string;
  close: () => void;
}) {
  const context = usePlanContext(track, provided);
  const { row, prevPlan, yoyPct } = item;
  const { year } = row;
  const history = item.history ?? row.history;
  const search = new URLSearchParams({ year: String(year), ...context });
  const rateNote = buildRateScopeNote({ track, applicantsSource: row.applicantsSource });
  const hasRegistration = track === 'regular' || track === 'all';
  const planLabel = track === 'all' ? '总计划' : trackShort + '计划';
  const withCourses = supportsCourses(track, year);
  const note = trackExamNote(track, year);
  const courses = [row.examPublicCourse, row.examCourse1, row.examCourse2].filter(Boolean);

  return (
    <AdaptiveDialog open={open} close={close} fitContent title={<>{year} 年<span className="inline-block">招生详情</span></>}
      extra={<CompareButton schoolId={row.schoolId} majorId={row.majorId} year={year} label="同专业对比" className="h-11 text-primary max-[399px]:px-1 max-[374px]:[&_svg]:hidden" />}
      footer={
        <div className="flex items-center gap-2">
          {mode !== 'major' && (
            <Button asChild className="h-11 flex-1" variant="outline">
              <Link prefetch={false} href={`/schools/${row.schoolId}/?${search}`}>查看院校</Link>
            </Button>
          )}
          {mode !== 'school' && (
            <Button asChild className="h-11 flex-1">
              <Link prefetch={false} href={`/majors/${row.majorId}/?${search}`}>查看专业</Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="plan-detail flex min-w-0 flex-col gap-4 sm:gap-5 break-words text-sm leading-6 text-secondary-foreground">
        <div className="flex items-center gap-3">
          <SchoolEmblem schoolId={row.schoolId} name={row.school} badge={row.schoolBadge} type={row.type}
            size="lg" className="border-0 p-0" />
          <div className="min-w-0 flex-1">
            <h3 className="text-title font-bold text-foreground">{row.school}</h3>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-pretty">
              <span>{row.major}</span>
              <span className="text-caption text-muted-foreground">{[row.location, schoolCategoryOf(row)].filter(Boolean).join(' · ')}</span>
            </p>
          </div>
        </div>
        <PlanFigures item={item} track={track} trackShort={trackShort} />
        <section className="space-y-2 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-bold text-foreground">报考范围</h4>
            <MatchStatus item={item} trackLabel={trackShort} />
          </div>
          <p className="whitespace-pre-wrap">{row.scope || '未公布，请向院校核实'}</p>
          {year === 2026 && !!school?.topWarnings?.length && (
            <Details inline trigger={<span className="font-medium text-[var(--c-amber)]">院校报考提醒（{school.topWarnings.length} 条）</span>}>
              <ul className="list-disc space-y-2 pl-4">
                {school.topWarnings.map((text) => <li key={text}>{text}</li>)}
              </ul>
            </Details>
          )}
        </section>
        <section className="space-y-2 border-t border-border pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <h4 className="text-base font-bold text-foreground">{track === 'skill' ? '免试资格' : track === 'veteran' ? '考查要求' : '考试与分数线'}</h4>
            {withCourses && row.examTotalScoreNum != null && <span className="tnum text-sm">总分 {row.examTotalScoreNum} 分{row.examLine?.includes('推导') && '（推算）'}</span>}
          </div>
          {note && <p>{note}</p>}
          {!withCourses && <Link prefetch={false} href={`/trends/?tab=policy2026&year=${year}&part=eligibility`}
            className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">
            查阅 {year} 年报考条件
          </Link>}
          {withCourses && (courses.length ? (
            <ul className="list-disc pl-5 marker:text-muted-foreground">
              {courses.map((course, index) => <li key={index}>{course}</li>)}
              {item.courseCount > item.courses.length && <li>部分专业课未收录具体名称，请核对当年考试大纲。</li>}
            </ul>
          ) : <p>科目未公布</p>)}
          {withCourses && <div className="flex flex-wrap gap-2 empty:hidden">
            <ExamMetaTags
              examStability={row.examStability}
              examStabilityNote={row.examStabilityNote}
              examTotalScoreNum={row.examTotalScoreNum}
              examPublicCourse={row.examPublicCourse}
            />
          </div>}
          {hasRegistration && row.minScoreNum != null && (
            <p>普通考生专业最低录取分 {row.minScoreNum} 分{row.minEnglishNum != null && `（末位英语 ${row.minEnglishNum} 分）`}</p>
          )}
          {hasRegistration && row.suppMinScoreNum != null && <p>补录最低分 {row.suppMinScoreNum} 分</p>}
          {hasRegistration && row.regularAdmittedNum != null && <p>普通预录取 {fmt(row.regularAdmittedNum)} 人</p>}
          {(track === 'special' || track === 'all') && row.specialAdmittedNum != null && <p>专项录取 {fmt(row.specialAdmittedNum)} 人</p>}
          {hasRegistration && row.minMajorCourseNum != null && <p>末位专业课 {row.minMajorCourseNum} 分</p>}
          {(track === 'veteran' || track === 'all') && row.veteranMinScoreNum != null && <p>全校退役综合考查线 {row.veteranMinScoreNum} 分</p>}
          {(track === 'special' || track === 'all') && row.specialMinScoreNum != null && <p>专项最低 {row.specialMinScoreNum} 分</p>}
          {withCourses && row.examLine && <p><strong className="block font-medium text-foreground">单科控制线与录取要求</strong>{displayExamLine(row.examLine)}</p>}
          {withCourses && row.examBooks && <p><strong className="block font-medium text-foreground">参考教材</strong>{row.examBooks}</p>}
          {withCourses && row.examQuestionLimit && <p><strong className="block font-medium text-foreground">题型要求</strong>{row.examQuestionLimit}</p>}
        </section>
        {(prevPlan != null || row.admittedNum != null || (row.finalReviewNum != null && !row.note?.includes('终审'))) && (
          <div className="tnum space-y-1 border-t border-border pt-4 text-caption">
            {prevPlan != null && (
              <p>上年{planLabel} {fmt(prevPlan)} 人{yoyPct != null && `，同比 ${yoyPct > 0 ? '+' : ''}${formatPercent(yoyPct)}`}</p>
            )}
            {row.admittedNum != null && (
              <p>公示录取人数 {fmt(row.admittedNum)} 人。各校可能合列多类考生或包含补录，不与普通报名人数相除。</p>
            )}
            {row.finalReviewNum != null && !row.note?.includes('终审') && (
              <p>终审人数 {fmt(row.finalReviewNum)} 人，与网报人数分列。</p>
            )}
          </div>
        )}
        {!hasRegistration && (history?.length ?? 0) < 2 && row.applicantsNum != null && (
          <Details inline trigger="普通考生报名情况">
            <p className="tnum">普通报名 {fmt(row.applicantsNum)} 人{row.planRatePct != null && <span>，计划报名比 {formatPercent(row.planRatePct)}</span>}</p>
            {row.minScoreNum != null && <p>普通考生专业最低录取分 {fmt(row.minScoreNum)} 分</p>}
          </Details>
        )}
        <PlanHistoryStrip history={history} activeYear={year} mode={track === 'all' ? 'total' : track} />
        <PlanNotes row={row} track={track} />

        <section className="space-y-2 border-t border-border pt-4">
          <h4 className="text-base font-bold text-foreground">资料来源与联系</h4>
          {row.code ? <p>专业代码　{row.code}</p> : row.majorCategory && (
            <p>当年未列专业代码，按同专业历年记录归入{row.majorCategory}。</p>
          )}
          <p>计划来源 · {row.sourceType ?? '院校招生资料'}</p>
          {hasRegistration && rateNote && <p className="text-xs text-muted-foreground">{rateNote}</p>}
          {school?.admissionsPhone && (
            <AdmissionsPhone phone={school.admissionsPhone} hours={school.phoneHours} />
          )}
          <div className="flex flex-wrap gap-x-5 font-medium text-primary [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
            {school?.zsbWebsite && (
              <a href={school.zsbWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
                专升本工作网 <ExternalLink size={14} />
              </a>
            )}
            {row.sourceUrl && (
              <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
                简章来源 <ExternalLink size={14} />
              </a>
            )}
            {row.scoreSourceUrl && track !== 'skill' && (
              <a href={row.scoreSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
                考试与分数{scoreSourceLabel(row.scoreSourceUrl) === '转载' ? '转载' : '依据'} <ExternalLink size={14} />
              </a>
            )}
          </div>
        </section>
      </div>
    </AdaptiveDialog>
  );
}
