'use client';

// 全站统一的计划明细行（PlanRowItem）、详情侧滑抽屉（PlanDetailDrawer）与同考院校条目（CourseSchoolCard）：
// L1 列表行（72-80px）仅呈现 4 组硬核决策字段，严格网格列对齐以便横向扫视；
// L2/L3 报考范围、教材、分数线、分赛道计划、来源口径与历年走势收进右侧详情抽屉按需展开。

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ActionLink, ExternalActionLink } from '@/components/ui/action-link';
import { Drawer } from '@/components/ui/dialog';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { RateLegendTip } from '@/components/ui/rate-legend';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/components/ui/cn';
import { useI18n } from '@/lib/i18n';
import { getRateVisual, getStabilityMeta } from '@/lib/zsb/metrics';
import type { MatchKey, PlanHistoryPoint, PlanRow, QueryItem } from '@/lib/zsb/query';
import { getSchoolTheme } from '@/lib/zsb/school-themes';
import { ExamMetaTags, MatchLevelTag, SchoolTypeTag } from './plan-badges';

export const PLAN_ROW_GRID =
  'md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.25fr)_196px_124px] md:items-center md:gap-4';

export type PlanMetricInput = {
  plan: number | null | undefined;
  planLabel: string;
  applicants?: number | null;
  ratePct?: number | null;
  subText?: string | null;
  hideRateReason?: string | null;
  rateScopeNote?: string | null;
};

export type PlanRowItemProps = {
  row: PlanRow;
  year: number;
  courses: string[];
  history?: PlanHistoryPoint[];
  historyMode?: 'total' | 'regular';
  variant: 'school' | 'major';
  showMajor?: boolean;
  matchLevel?: MatchKey | 'no' | null;
  matchReason?: string | null;
  yoyPct?: number | null;
  schoolDefaultLine?: string | null;
  showSourceCaliber?: boolean;
  showTrackBreakdownInline?: boolean;
  metric: PlanMetricInput;
  onOpenDetail?: () => void;
};

/** 桌面端列表列头：与 PlanRowItem 4 列严格对齐，内置计划/报名比色阶 Tooltip。 */
export function PlanListHeader({
  primaryLabel,
  className,
}: {
  primaryLabel?: string;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div
      className={cn(
        'hidden border-b border-[var(--c-border)] bg-[var(--c-surface)]/45 px-5 py-2 text-xs font-medium text-[var(--c-muted-fg)]',
        PLAN_ROW_GRID,
        className,
      )}
    >
      <span>{primaryLabel ?? t('院校与专业', 'School & Major')}</span>
      <span>{t('考试科目与匹配', 'Exam & Match')}</span>
      <span className="inline-flex items-center justify-end gap-1">
        <span>{t('计划 / 报名 / 比例', 'Quota / Apps / Ratio')}</span>
        <RateLegendTip />
      </span>
      <span className="text-right">{t('学费与详情', 'Tuition & Info')}</span>
    </div>
  );
}

/** L2/L3 计划完整详情侧滑抽屉：渐进披露历年走势、分赛道拆分、报考范围、教材、控线与数据来源。 */
export function PlanDetailDrawer({
  open,
  onOpenChange,
  row,
  year,
  courses,
  history,
  historyMode = 'regular',
  matchLevel,
  matchReason,
  yoyPct,
  schoolDefaultLine,
  showSourceCaliber = true,
  metric,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: PlanRow;
  year: number;
  courses: string[];
  history?: PlanHistoryPoint[];
  historyMode?: 'total' | 'regular';
  matchLevel?: MatchKey | 'no' | null;
  matchReason?: string | null;
  yoyPct?: number | null;
  schoolDefaultLine?: string | null;
  showSourceCaliber?: boolean;
  metric: PlanMetricInput;
}) {
  const {
    t,
    fmt,
    locale,
    isEn,
    trCategory,
    trCity,
    trSchool,
    trMajor,
    trCourse,
    trSourceType,
    trTuition,
    trSingleCourseLine,
  } = useI18n();

  const rv = getRateVisual(metric.ratePct, locale);
  const courseText = courses.length ? courses.map((c) => trCourse(c)).join(' + ') : t('科目未公布', 'Subjects N/A');
  const effectiveLine =
    row.examLine && (!schoolDefaultLine || row.examLine !== schoolDefaultLine) ? row.examLine : null;

  const applicantsSourceLabel =
    row.applicantsSource === 'official'
      ? t('官方公布', 'Official notice')
      : row.applicantsSource === 'third_party'
        ? t('第三方公开汇总（仅供热度参考）', 'Public 3rd-party aggregation (reference only)')
        : t('未公布', 'N/A');

  const scoreItems = [
    row.minScoreNum != null
      ? t(
          `普通最低 ${row.minScoreNum} 分${row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}`,
          `Regular min ${row.minScoreNum}${row.minEnglishNum != null ? ` (Eng ${row.minEnglishNum})` : ''}`,
        )
      : null,
    row.specialMinScoreNum != null ? t(`专项最低 ${row.specialMinScoreNum} 分`, `Special min ${row.specialMinScoreNum}`) : null,
    row.veteranMinScoreNum != null ? t(`退役最低 ${row.veteranMinScoreNum} 分`, `Vet min ${row.veteranMinScoreNum}`) : null,
    row.specialAdmittedNum != null ? t(`专项实录 ${row.specialAdmittedNum} 人`, `Special admitted ${row.specialAdmittedNum}`) : null,
  ].filter((x): x is string => Boolean(x));

  const tuitionLabel = row.tuitionNum
    ? t(`¥${fmt(row.tuitionNum)}/年`, `¥${fmt(row.tuitionNum)}/yr`)
    : trTuition(row.tuition) || t('按本科标准', 'Standard tuition');

  const showDemand = !metric.hideRateReason && metric.applicants != null;
  const schoolTheme = getSchoolTheme(row.schoolId, row.type);

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      placement="right"
      width="min(520px, 94vw)"
      title={
        <div className="flex min-w-0 items-center gap-2.5">
          <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[var(--c-fg)]">
              {trSchool(row.school)} · {trMajor(row.major)}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 pb-[env(safe-area-inset-bottom)] text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <ActionLink href={`/schools/${row.schoolId}`}>{t('院校主页', 'School Profile')}</ActionLink>
            <ActionLink href={`/majors/${row.majorId}`}>{t('专业全景', 'Major Profile')}</ActionLink>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {row.sourceUrl && (
              <ExternalActionLink href={row.sourceUrl}>{t('简章原文', 'Charter')}</ExternalActionLink>
            )}
            {row.scoreSourceUrl && (
              <ExternalActionLink href={row.scoreSourceUrl}>{t('控线公告', 'Cutoff Notice')}</ExternalActionLink>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-sm">
        {/* 校色顶条 + 清爽核心指标 3 格 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <SchoolTypeTag type={row.type} />
            <MatchLevelTag level={matchLevel} reason={matchReason} />
            {row.location && (
              <span className="rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs text-[var(--c-fg-sub)]">
                {trCity(row.location)}
              </span>
            )}
            {row.majorCategory && (
              <span className="rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs text-[var(--c-fg-sub)]">
                {trCategory(row.majorCategory)}
              </span>
            )}
            {row.code && <span className="tnum ml-auto font-mono text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
          </div>

          <div className="relative overflow-hidden rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)]">
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{ background: `linear-gradient(90deg, ${schoolTheme.primary}, ${schoolTheme.secondary})` }}
            />
            <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] pt-3.5 pb-3">
              <div className="px-3">
                <p className="text-xs text-[var(--c-muted-fg)]">{metric.planLabel}</p>
                <p className="mt-0.5 text-lg font-bold leading-tight text-[var(--c-fg)]">
                  {fmt(metric.plan)}
                  {yoyPct != null && (
                    <span
                      className={cn(
                        'ml-1 text-xs font-semibold',
                        yoyPct > 0 ? 'text-[var(--c-emerald)]' : yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                      )}
                    >
                      {yoyPct > 0 ? `+${yoyPct}%` : `${yoyPct}%`}
                    </span>
                  )}
                </p>
                {metric.subText && <p className="mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">{metric.subText}</p>}
              </div>
              <div className="px-3">
                <p className="text-xs text-[var(--c-muted-fg)]">
                  {metric.hideRateReason ? t('报名口径', 'Track Scope') : t('普通网报', 'Applicants')}
                </p>
                <p className="mt-0.5 text-lg font-bold leading-tight text-[var(--c-fg)]">
                  {showDemand ? fmt(metric.applicants) : '—'}
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">
                  {metric.hideRateReason ? metric.hideRateReason : applicantsSourceLabel.split('（')[0]}
                </p>
              </div>
              <div className="px-3">
                <p className="text-xs text-[var(--c-muted-fg)]">{t('计划/报名比', 'Quota/App')}</p>
                <p className={cn('mt-0.5 text-lg font-bold leading-tight', showDemand ? rv.textClass : 'text-[var(--c-muted-fg)]')}>
                  {showDemand && metric.ratePct != null ? `${metric.ratePct}%` : '—'}
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--c-muted-fg)]">{tuitionLabel}</p>
              </div>
            </div>
          </div>
        </div>

        {/* 考试结构与稳定性 */}
        <section className="space-y-2 border-t border-[var(--c-border)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
            {t('考试科目与结构', 'Exam Subjects & Structure')}
          </h3>
          <div className="tnum rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5">
            <p className="font-medium text-[var(--c-fg)]">
              {row.examPublicCourse ? t('英语 + ', 'English + ') : ''}
              {courseText}
              {row.examTotalScoreNum ? (
                <span className="ml-2 text-xs font-normal text-[var(--c-muted-fg)]">
                  {t(`总分 ${row.examTotalScoreNum} 分`, `Total ${row.examTotalScoreNum} pts`)}
                </span>
              ) : null}
            </p>
            <div className="mt-1.5">
              <ExamMetaTags
                examStability={row.examStability}
                examStabilityNote={row.examStabilityNote}
                examTotalScoreNum={row.examTotalScoreNum}
                examPublicCourse={row.examPublicCourse}
              />
            </div>
          </div>
          {row.examQuestionLimit && (
            <p className="text-sm text-[var(--c-amber)]">
              <strong className="font-semibold">{t('题型要求：', 'Exam Format: ')}</strong>
              {row.examQuestionLimit}
            </p>
          )}
        </section>

        {/* 分赛道计划与分数线 */}
        <section className="space-y-2 border-t border-[var(--c-border)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
            {t(`${year} 分赛道计划与录取线`, `${year} Track Split & Cutoffs`)}
          </h3>
          <div className="tnum grid grid-cols-4 gap-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2.5 text-center text-xs">
            <div>
              <p className="text-[var(--c-muted-fg)]">{t('普通', 'Regular')}</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--c-fg)]">{fmt(row.planRegularNum)}</p>
            </div>
            <div>
              <p className="text-[var(--c-muted-fg)]">{t('专项', 'Special')}</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--c-fg)]">{fmt(row.planSpecialNum)}</p>
            </div>
            <div>
              <p className="text-[var(--c-muted-fg)]">{t('退役', 'Veteran')}</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--c-fg)]">{fmt(row.planVeteranNum)}</p>
            </div>
            <div>
              <p className="text-[var(--c-muted-fg)]">{t('技能', 'Skills')}</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--c-fg)]">{fmt(row.planSkillNum)}</p>
            </div>
          </div>
          {scoreItems.length > 0 && (
            <p className="tnum text-sm font-medium text-[var(--c-fg)]">
              {scoreItems.join(isEn ? ', ' : '，')}
            </p>
          )}
          {effectiveLine && (
            <p className="text-sm text-[var(--c-fg-sub)]">
              <strong className="font-semibold text-[var(--c-fg)]">
                {schoolDefaultLine
                  ? t('专业单科线：', 'Program Floor: ')
                  : t('录取与单科线：', 'Admission & Subject Floor: ')}
              </strong>
              {trSingleCourseLine(effectiveLine)}
            </p>
          )}
          {row.scoreNote && (
            <p className="text-sm text-[var(--c-fg-sub)]">
              <strong className="font-semibold text-[var(--c-fg)]">{t('分数线说明：', 'Cutoff Note: ')}</strong>
              {row.scoreNote}
            </p>
          )}
        </section>

        {/* 历年走势与明细 */}
        {(history ?? row.history)?.length ? (
          <section className="space-y-2 border-t border-[var(--c-border)] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('历年计划与报录走势', 'Historical Trend')}
            </h3>
            <PlanHistoryStrip
              history={history ?? row.history}
              activeYear={year}
              mode={historyMode}
              maxRecent={6}
            />
          </section>
        ) : null}

        {/* 报考范围、教材与备注 */}
        {(row.scope || row.examBooks || row.note) && (
          <section className="space-y-2.5 border-t border-[var(--c-border)] pt-4 leading-relaxed">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('报考范围与参考教材', 'Eligibility Scope & Textbooks')}
            </h3>
            {row.scope && (
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
                <p className="mb-1 text-xs font-semibold text-[var(--c-fg-sub)]">{t('可报专科范围原文', 'Official Scope')}</p>
                <p className="whitespace-pre-wrap break-words text-sm text-[var(--c-fg)]">{row.scope}</p>
              </div>
            )}
            {row.examBooks && (
              <div>
                <p className="mb-0.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('参考教材', 'Reference Textbooks')}</p>
                <p className="break-words text-sm text-[var(--c-fg)]">{row.examBooks}</p>
              </div>
            )}
            {row.note && (
              <p className="text-xs text-[var(--c-muted-fg)]">
                <strong className="font-semibold text-[var(--c-fg-sub)]">{t('备注：', 'Note: ')}</strong>
                {row.note}
              </p>
            )}
          </section>
        )}

        {/* 数据口径说明 */}
        {(showSourceCaliber || metric.rateScopeNote) && (
          <section className="space-y-1 border-t border-[var(--c-border)] pt-4 text-xs text-[var(--c-muted-fg)]">
            {showSourceCaliber && (
              <p>
                <strong className="font-semibold text-[var(--c-fg-sub)]">{t('数据来源：', 'Source: ')}</strong>
                {t(
                  `招生计划（${row.sourceType ?? '公开简章'}），网报人数（${applicantsSourceLabel}）`,
                  `Quota (${trSourceType(row.sourceType)}), Applicants (${applicantsSourceLabel})`,
                )}
              </p>
            )}
            {metric.rateScopeNote && <p>{metric.rateScopeNote}</p>}
          </section>
        )}
      </div>
    </Drawer>
  );
}

/** L1 精简高扫视密度计划行：4 列网格对齐，点击行或「详情」呼出 L2/L3 抽屉。 */
export function PlanRowItem(props: PlanRowItemProps) {
  const {
    row,
    year,
    courses,
    history,
    historyMode = 'regular',
    variant,
    showMajor = true,
    matchLevel,
    matchReason,
    yoyPct,
    schoolDefaultLine,
    showSourceCaliber = false,
    metric,
    onOpenDetail,
  } = props;

  const { t, fmt, locale, isEn, trCategory, trCity, trSchool, trMajor, trCourse, trTuition } = useI18n();
  const [localOpen, setLocalOpen] = useState(false);

  const openDetail = () => {
    if (onOpenDetail) onOpenDetail();
    else setLocalOpen(true);
  };

  const handleRowClick = (e: MouseEvent<HTMLLIElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    openDetail();
  };

  const courseText = courses.length ? courses.map((c) => trCourse(c)).join(' + ') : t('科目未公布', 'Subjects N/A');
  const rv = getRateVisual(metric.ratePct, locale);
  const stability = getStabilityMeta(row.examStability, row.examStabilityNote, locale);
  const isStabilityWarn = row.examStability === 'book_changed' || row.examStability === 'course_changed';
  const showDemand = !metric.hideRateReason && metric.applicants != null;
  const tooltipText = [rv.hint, metric.rateScopeNote].filter(Boolean).join(isEn ? '; ' : '；');

  const tuitionShort = row.tuitionNum
    ? `¥${fmt(row.tuitionNum)}`
    : trTuition(row.tuition) || t('本科标准', 'Standard');
  const rowSchoolTheme = getSchoolTheme(row.schoolId, row.type);

  return (
    <>
      <li
        onClick={handleRowClick}
        className="group relative cursor-pointer px-4 py-3 transition-colors duration-150 hover:bg-[var(--c-surface)]/45 sm:px-5"
      >
        {variant === 'school' && (
          <span
            aria-hidden
            className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full opacity-55 transition-opacity group-hover:opacity-100"
            style={{ backgroundColor: rowSchoolTheme.primary }}
          />
        )}
        <div className={cn('flex flex-col gap-2.5', PLAN_ROW_GRID)}>
          {/* 列 1：主标识（校徽/门类 + 院校/专业 + 公办标 + 城市） */}
          <div className="flex min-w-0 items-center gap-2.5">
            {variant === 'school' ? (
              <Link href={`/schools/${row.schoolId}`} className="shrink-0">
                <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="sm" />
              </Link>
            ) : (
              <MajorCategoryBadge name={row.major} category={row.majorCategory} size="xs" className="shrink-0" />
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                {variant === 'school' ? (
                  <>
                    <Link
                      href={`/schools/${row.schoolId}`}
                      className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                    >
                      {trSchool(row.school)}
                    </Link>
                    <SchoolTypeTag type={row.type} />
                  </>
                ) : (
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {trMajor(row.major)}
                  </Link>
                )}

                {/* 移动端首行右侧直出详情入口（扩大触控热区至 32px 易点击） */}
                <button
                  type="button"
                  onClick={openDetail}
                  className="ml-auto inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-2.5 text-xs font-medium text-[var(--c-accent)] active:bg-[var(--c-surface)] md:hidden"
                >
                  <span>{t('详情', 'Info')}</span>
                  <ChevronRight size={13} strokeWidth={2} aria-hidden />
                </button>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--c-muted-fg)]">
                {variant === 'school' && showMajor && (
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="truncate font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {trMajor(row.major)}
                  </Link>
                )}
                {variant === 'school' && row.location && (
                  <span className="shrink-0">{trCity(row.location)}</span>
                )}
                {variant === 'major' && row.code && <span className="tnum shrink-0">{row.code}</span>}
                {variant === 'major' && row.majorCategory && (
                  <span className="truncate">{trCategory(row.majorCategory)}</span>
                )}
                {row.minScoreNum != null && (
                  <span className="tnum shrink-0 text-[var(--c-fg-sub)]">
                    {t(`最低 ${row.minScoreNum} 分`, `Min ${row.minScoreNum}`)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 列 2：考试科目 + 匹配度轻标 + 变动提示 */}
          <div className="min-w-0 space-y-1">
            <p className="tnum truncate text-sm text-[var(--c-fg)]" title={`${row.examPublicCourse ? '英语 + ' : ''}${courseText}`}>
              <span className="font-medium">
                {row.examPublicCourse ? t('英语 + ', 'Eng + ') : ''}
                {courseText}
              </span>
              {row.examTotalScoreNum ? (
                <span className="ml-1.5 text-xs text-[var(--c-muted-fg)]">
                  {t(`${row.examTotalScoreNum}分`, `${row.examTotalScoreNum}pts`)}
                </span>
              ) : null}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <MatchLevelTag level={matchLevel} compact />
              {stability && isStabilityWarn && (
                <Tooltip content={stability.tip}>
                  <span className="inline-flex cursor-help items-center gap-1 font-medium text-[var(--c-amber)]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--c-amber)]" aria-hidden />
                    <span>{stability.label}</span>
                  </span>
                </Tooltip>
              )}
              {row.examStability === 'new' && stability && (
                <span className="font-medium text-[var(--c-accent)]">{stability.label}</span>
              )}
            </div>
          </div>

          {/* 列 3：核心数字（计划 / 网报 / 比例），桌面端右对齐等宽，移动端紧凑横条 */}
          <div className="tnum">
            {/* 移动端紧凑 3 格 + 学费 */}
            <div className="flex items-center justify-between gap-2 rounded-md bg-[var(--c-bg)] px-3 py-1.5 text-xs md:hidden">
              <div className="flex items-baseline gap-1">
                <span className="text-[var(--c-muted-fg)]">{t('计划', 'Quota')}</span>
                <strong className="text-sm font-semibold text-[var(--c-fg)]">{fmt(metric.plan)}</strong>
                {yoyPct != null && (
                  <span
                    className={cn(
                      'font-medium',
                      yoyPct > 0 ? 'text-[var(--c-emerald)]' : yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                    )}
                  >
                    {yoyPct > 0 ? `+${yoyPct}%` : `${yoyPct}%`}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-[var(--c-muted-fg)]">{t('报名', 'Apps')}</span>
                <span className="font-medium text-[var(--c-fg-sub)]">{showDemand ? fmt(metric.applicants) : '—'}</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className={cn('font-semibold', showDemand ? rv.textClass : 'text-[var(--c-muted-fg)]')}>
                  {showDemand && metric.ratePct != null ? `${metric.ratePct}%` : '—'}
                </span>
              </div>
              <span className="text-[var(--c-muted-fg)]">{tuitionShort}</span>
            </div>

            {/* 桌面端严格右对齐等宽两行 */}
            <div className="hidden md:block md:text-right">
              <div className="flex items-baseline justify-end gap-2">
                <span className="text-sm font-semibold text-[var(--c-fg)]">
                  {fmt(metric.plan)}
                  <span className="ml-0.5 text-xs font-normal text-[var(--c-muted-fg)]">{t('人', '')}</span>
                </span>
                {yoyPct != null && (
                  <span
                    className={cn(
                      'text-xs font-medium',
                      yoyPct > 0 ? 'text-[var(--c-emerald)]' : yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                    )}
                  >
                    {yoyPct > 0 ? `+${yoyPct}%` : `${yoyPct}%`}
                  </span>
                )}
                {showDemand && metric.ratePct != null ? (
                  <Tooltip content={tooltipText}>
                    <span className={cn('cursor-help text-sm font-semibold', rv.textClass)}>
                      {metric.ratePct}%
                    </span>
                  </Tooltip>
                ) : (
                  <span className="text-xs text-[var(--c-muted-fg)]">—</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                {metric.hideRateReason ? (
                  <Tooltip
                    content={t(
                      '全省网报人数按普通考生分专业统计，专项/退役/技能赛道无对应分专业网报明细',
                      'Applicants are reported for the Regular track only.',
                    )}
                  >
                    <span className="cursor-help">{metric.hideRateReason}</span>
                  </Tooltip>
                ) : showDemand ? (
                  t(`网报 ${fmt(metric.applicants)} 人`, `${fmt(metric.applicants)} apps`)
                ) : (
                  t('网报未公布', 'Apps N/A')
                )}
              </p>
            </div>
          </div>

          {/* 列 4：桌面端学费 + 详情展开按钮 */}
          <div className="hidden items-center justify-end gap-2.5 md:flex">
            <span className="tnum truncate text-xs text-[var(--c-fg-sub)]">{tuitionShort}</span>
            <button
              type="button"
              onClick={openDetail}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-2 text-xs font-medium text-[var(--c-fg-sub)] transition-colors group-hover:border-[var(--c-border-strong)] group-hover:text-[var(--c-fg)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
            >
              <span>{t('详情', 'Info')}</span>
              <ChevronRight size={12} strokeWidth={2} aria-hidden />
            </button>
          </div>
        </div>
      </li>

      {!onOpenDetail && localOpen && (
        <PlanDetailDrawer
          open={localOpen}
          onOpenChange={setLocalOpen}
          row={row}
          year={year}
          courses={courses}
          history={history}
          historyMode={historyMode}
          matchLevel={matchLevel}
          matchReason={matchReason}
          yoyPct={yoyPct}
          schoolDefaultLine={schoolDefaultLine}
          showSourceCaliber={showSourceCaliber}
          metric={metric}
        />
      )}
    </>
  );
}

/** 同考专业课备选院校条目（供「择校分析」与「专业详情按专业课聚类」复用）。 */
export function CourseSchoolCard({
  item,
  showMajor = false,
  showMatch = false,
  surface = 'card',
}: {
  item: QueryItem;
  showMajor?: boolean;
  showMatch?: boolean;
  surface?: 'card' | 'bg';
}) {
  const { t, fmt, locale, trSchool, trMajor, trCourse, trTuition } = useI18n();
  const rv = getRateVisual(item.row.planRatePct, locale);
  const planVal = showMajor ? item.plan : item.row.planTotalNum;

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-lg border border-[var(--c-border)] px-3.5 py-3 transition-colors hover:border-[var(--c-border-strong)]',
        surface === 'card' ? 'bg-[var(--c-card)]' : 'bg-[var(--c-bg)]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <SchoolEmblem
          schoolId={item.row.schoolId}
          badge={item.row.schoolBadge}
          name={item.row.school}
          type={item.row.type}
          size="sm"
          className="mt-0.5"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/schools/${item.row.schoolId}`}
              className="truncate text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
            >
              {trSchool(item.row.school)}
            </Link>
            <SchoolTypeTag type={item.row.type} />
            {showMajor && (
              <Link
                href={`/majors/${item.row.majorId}`}
                className="truncate text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                {trMajor(item.row.major)}
              </Link>
            )}
            {showMatch && <MatchLevelTag level={item.match} compact />}
          </div>
          <p className="tnum text-xs text-[var(--c-fg-sub)]">
            <span>{item.courses.map((c) => trCourse(c)).join(' + ')}</span>
            {item.row.examTotalScoreNum ? (
              <span className="ml-1.5 text-[var(--c-muted-fg)]">
                {t(`${item.row.examTotalScoreNum}分`, `${item.row.examTotalScoreNum}pts`)}
              </span>
            ) : null}
            <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>·</span>
            <span className="text-[var(--c-muted-fg)]">
              {item.row.tuitionNum
                ? t(`¥${fmt(item.row.tuitionNum)}/年`, `¥${fmt(item.row.tuitionNum)}/yr`)
                : trTuition(item.row.tuition) || t('按本科标准', 'Standard')}
            </span>
          </p>
        </div>
      </div>

      <div className="tnum shrink-0 space-y-0.5 text-right text-xs">
        <p className="text-sm font-semibold leading-tight text-[var(--c-fg)]">{t(`${fmt(planVal)} 人`, `${fmt(planVal)}`)}</p>
        <p className={cn('font-semibold', rv.textClass)}>
          {item.row.planRatePct != null ? `${item.row.planRatePct}%` : t('未公布', 'N/A')}
        </p>
        {item.row.applicantsNum != null && (
          <p className="text-[var(--c-muted-fg)]">{t(`报名 ${fmt(item.row.applicantsNum)}`, `${fmt(item.row.applicantsNum)} apps`)}</p>
        )}
      </div>
    </div>
  );
}
