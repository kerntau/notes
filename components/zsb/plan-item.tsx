'use client';

// 全站统一的计划明细行（PlanRowItem）与同考院校条目（CourseSchoolCard）：
// 三层清晰排版（主标识 → 考试科目与变动 → 结构化元信息与历年走势），14-15px 可读字号，去中点串与淡彩胶囊墙。

import Link from 'next/link';
import { Collapse } from 'antd';
import { useI18n } from '@/lib/i18n';
import { getRateVisual } from '@/lib/zsb/metrics';
import type { MatchKey, PlanHistoryPoint, PlanRow, QueryItem } from '@/lib/zsb/query';
import { ExternalActionLink } from '@/components/ui/action-link';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { cn } from '@/components/ui/cn';
import { ExamMetaTags, MatchLevelTag, SchoolTypeTag } from './plan-badges';

export function PlanRowItem({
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
  showTrackBreakdownInline = false,
  metric,
}: {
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
  metric: {
    plan: number | null | undefined;
    planLabel: string;
    applicants?: number | null;
    ratePct?: number | null;
    subText?: string | null;
    hideRateReason?: string | null;
    rateScopeNote?: string | null;
  };
}) {
  const { t, fmt, isEn, trCategory, trCity, trSchool, trMajor, trCourse, trSourceType, trTuition, trSingleCourseLine } = useI18n();
  const courseText = courses.length ? courses.map((c) => trCourse(c)).join(' + ') : t('科目未公布', 'Subjects N/A');
  const effectiveLine =
    row.examLine && (!schoolDefaultLine || row.examLine !== schoolDefaultLine) ? row.examLine : null;

  const hasDetails = Boolean(
    row.scope ||
      row.examBooks ||
      effectiveLine ||
      row.examQuestionLimit ||
      row.note ||
      row.scoreNote ||
      row.sourceUrl ||
      row.scoreSourceUrl ||
      (showSourceCaliber && (row.sourceType || row.applicantsSource)),
  );

  const detailLabels = [
    row.scope ? t('报考范围', 'Eligibility') : null,
    row.examBooks ? t('参考教材', 'Textbooks') : null,
    effectiveLine || row.examQuestionLimit || row.scoreNote ? t('分数线/单科线', 'Cutoffs') : null,
    row.note ? t('备注', 'Notes') : null,
    showSourceCaliber ? t('来源口径', 'Data Source') : null,
  ].filter(Boolean);

  const applicantsSourceLabel =
    row.applicantsSource === 'official'
      ? t('官方公布', 'Official notice')
      : row.applicantsSource === 'third_party'
        ? t('第三方公开汇总（仅供热度参考）', 'Public 3rd-party aggregation (reference only)')
        : t('未公布', 'N/A');

  const scoreItems = [
    row.minScoreNum != null
      ? t(
          `最低 ${row.minScoreNum} 分${row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}`,
          `Min ${row.minScoreNum}${row.minEnglishNum != null ? ` (Eng ${row.minEnglishNum})` : ''}`,
        )
      : null,
    row.specialMinScoreNum != null ? t(`专项 ${row.specialMinScoreNum} 分`, `Special ${row.specialMinScoreNum}`) : null,
    row.veteranMinScoreNum != null ? t(`退役 ${row.veteranMinScoreNum} 分`, `Vet ${row.veteranMinScoreNum}`) : null,
    row.specialAdmittedNum != null ? t(`专项实录 ${row.specialAdmittedNum} 人`, `Spec Admitted ${row.specialAdmittedNum}`) : null,
  ].filter((x): x is string => Boolean(x));

  return (
    <li className="px-4 py-4 transition-colors duration-150 hover:bg-[var(--c-surface)]/45 sm:px-5 sm:py-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-1 items-start sm:gap-3">
          {/* 桌面端校徽/门类标置左，移动端嵌入首行标题释放 48px 完整宽度给历年明细与说明 */}
          {variant === 'school' ? (
            <Link href={`/schools/${row.schoolId}`} className="mt-0.5 hidden shrink-0 sm:inline-flex">
              <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
            </Link>
          ) : (
            <MajorCategoryBadge name={row.major} category={row.majorCategory} size="sm" className="mt-0.5 hidden sm:block" />
          )}

          <div className="min-w-0 flex-1 space-y-2">
            {/* 第一层：主标识与核心匹配状态 */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-2.5">
              {variant === 'school' ? (
                <>
                  <Link href={`/schools/${row.schoolId}`} className="inline-flex shrink-0 sm:hidden">
                    <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="sm" />
                  </Link>
                  <Link
                    href={`/schools/${row.schoolId}`}
                    className="text-base font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {trSchool(row.school)}
                  </Link>
                  {showMajor && (
                    <>
                      <span className="text-sm text-[var(--c-border-strong)]" aria-hidden>/</span>
                      <Link
                        href={`/majors/${row.majorId}`}
                        className="text-base font-medium text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
                      >
                        {trMajor(row.major)}
                      </Link>
                    </>
                  )}
                  <SchoolTypeTag type={row.type} />
                </>
              ) : (
                <>
                  <MajorCategoryBadge name={row.major} category={row.majorCategory} size="xs" className="shrink-0 sm:hidden" />
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="text-base font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {trMajor(row.major)}
                  </Link>
                  {row.code && <span className="tnum text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
                  {row.majorCategory && (
                    <span className="text-xs text-[var(--c-muted-fg)]">{trCategory(row.majorCategory)}</span>
                  )}
                </>
              )}

              <MatchLevelTag level={matchLevel} reason={matchReason} />

              {variant === 'school' && showMajor && row.majorCategory && (
                <span className="text-xs text-[var(--c-muted-fg)]">{trCategory(row.majorCategory)}</span>
              )}
            </div>

            {/* 第二层：考试科目与权重/稳定性（14px 结构化行） */}
            <div className="tnum flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
              <span className="rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-2 py-0.5 font-medium text-[var(--c-fg)]">
                {row.examPublicCourse ? t('英语 + ', 'English + ') : ''}
                {courseText}
                {row.examTotalScoreNum ? (
                  <span className="ml-1.5 font-normal text-[var(--c-muted-fg)]">
                    {t(`${row.examTotalScoreNum} 分`, `${row.examTotalScoreNum} pts`)}
                  </span>
                ) : null}
              </span>
              <ExamMetaTags
                examStability={row.examStability}
                examStabilityNote={row.examStabilityNote}
                examTotalScoreNum={row.examTotalScoreNum}
                examPublicCourse={row.examPublicCourse}
              />
            </div>

            {/* 第三层：地域、学费、分项、同比与分数线（结构化间距，去中点串） */}
            <div className="tnum flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--c-fg-sub)]">
              {variant === 'school' && row.location && (
                <span>
                  <span className="text-[var(--c-muted-fg)]">{t('城市：', 'City: ')}</span>
                  {trCity(row.location)}
                </span>
              )}
              <span>
                <span className="text-[var(--c-muted-fg)]">{t('学费：', 'Tuition: ')}</span>
                {row.tuitionNum
                  ? t(`¥${fmt(row.tuitionNum)}/年`, `¥${fmt(row.tuitionNum)}/yr`)
                  : (trTuition(row.tuition) || t('按本科标准', 'Standard tuition'))}
              </span>
              {showTrackBreakdownInline && (
                <span className="text-[var(--c-muted-fg)]">
                  {t(
                    `普通 ${fmt(row.planRegularNum)} / 专项 ${fmt(row.planSpecialNum)} / 退役 ${fmt(row.planVeteranNum)}${row.planSkillNum != null && row.planSkillNum > 0 ? ` / 技能 ${fmt(row.planSkillNum)}` : ''}`,
                    `Reg ${fmt(row.planRegularNum)} / Spec ${fmt(row.planSpecialNum)} / Vet ${fmt(row.planVeteranNum)}${row.planSkillNum != null && row.planSkillNum > 0 ? ` / Skills ${fmt(row.planSkillNum)}` : ''}`,
                  )}
                </span>
              )}
              {yoyPct != null && (
                <span
                  className={cn(
                    'font-medium',
                    yoyPct > 0 ? 'text-[var(--c-emerald)]' : yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                  )}
                >
                  {t('同比 ', 'YoY ')}{yoyPct > 0 ? `+${yoyPct}%` : `${yoyPct}%`}
                </span>
              )}
              {scoreItems.length > 0 && (
                <span className="font-medium text-[var(--c-fg)]">{scoreItems.join(isEn ? ', ' : '，')}</span>
              )}
            </div>

            {/* 历年走势条 + 历年明细表 */}
            <PlanHistoryStrip
              history={history ?? row.history}
              activeYear={year}
              mode={historyMode}
              maxRecent={5}
            />

            {/* 报考范围、教材、分数线与来源口径折叠区 */}
            {hasDetails && (
              <Collapse
                ghost
                size="small"
                destroyOnHidden
                className="inline-collapse"
                items={[
                  {
                    key: 'detail',
                    label: (
                      <span className="block truncate text-sm text-[var(--c-fg-sub)]">
                        <span className="font-medium text-[var(--c-fg)]">{detailLabels.join(isEn ? ', ' : '、') || t('更多说明', 'More details')}</span>
                        {row.scope && (
                          <span className="text-[var(--c-muted-fg)]">
                            {' '}— {row.scope.length > 42 ? `${row.scope.slice(0, 42)}…` : row.scope}
                          </span>
                        )}
                      </span>
                    ),
                    children: (
                      <div className="space-y-2 rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5 text-sm leading-relaxed">
                        {row.scope && (
                          <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">
                            <strong className="font-semibold">{t('报考范围：', 'Eligibility Scope: ')}</strong>{row.scope}
                          </p>
                        )}
                        {row.examBooks && (
                          <p className="break-words text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">{t('参考教材：', 'Reference Textbooks: ')}</strong>{row.examBooks}
                          </p>
                        )}
                        {effectiveLine && (
                          <p className="text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">
                              {schoolDefaultLine
                                ? t('专业单科线：', 'Program Floor: ')
                                : t('录取与单科线：', 'Admission & Subject Floor: ')}
                            </strong>
                            {trSingleCourseLine(effectiveLine)}
                          </p>
                        )}
                        {row.examQuestionLimit && (
                          <p className="text-[var(--c-amber)]">
                            <strong className="font-semibold">{t('题型要求：', 'Exam Format: ')}</strong>{row.examQuestionLimit}
                          </p>
                        )}
                        {row.note && (
                          <p className="text-[var(--c-muted-fg)]">
                            <strong className="font-semibold text-[var(--c-fg-sub)]">{t('备注：', 'Note: ')}</strong>{row.note}
                          </p>
                        )}
                        {row.scoreNote && (
                          <p className="text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">{t('分数线说明：', 'Cutoff Note: ')}</strong>{row.scoreNote}
                          </p>
                        )}
                        {showSourceCaliber && (
                          <p className="text-[var(--c-muted-fg)]">
                            <strong className="font-semibold text-[var(--c-fg-sub)]">{t('数据来源：', 'Source: ')}</strong>
                            {t(
                              `招生计划（${row.sourceType ?? '公开简章'}），网报人数（${applicantsSourceLabel}）`,
                              `Quota (${trSourceType(row.sourceType)}), Applicants (${applicantsSourceLabel})`,
                            )}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                          {showSourceCaliber && (
                            <span className="tnum text-xs text-[var(--c-muted-fg)]">
                              {t(
                                `${year} 分项：普通 ${fmt(row.planRegularNum)} / 专项 ${fmt(row.planSpecialNum)} / 退役 ${fmt(row.planVeteranNum)} / 技能 ${fmt(row.planSkillNum)}`,
                                `${year} Split: Reg ${fmt(row.planRegularNum)} / Spec ${fmt(row.planSpecialNum)} / Vet ${fmt(row.planVeteranNum)} / Skills ${fmt(row.planSkillNum)}`,
                              )}
                            </span>
                          )}
                          {row.sourceUrl && (
                            <ExternalActionLink href={row.sourceUrl}>{t('简章原文', 'Official Charter')}</ExternalActionLink>
                          )}
                          {row.scoreSourceUrl && (
                            <ExternalActionLink href={row.scoreSourceUrl}>{t('分数线/控线公告', 'Cutoff Notice')}</ExternalActionLink>
                          )}
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </div>
        </div>

        <PlanMetric
          plan={metric.plan}
          planLabel={metric.planLabel}
          applicants={metric.applicants}
          ratePct={metric.ratePct}
          subText={metric.subText}
          hideRateReason={metric.hideRateReason}
          rateScopeNote={metric.rateScopeNote}
        />
      </div>
    </li>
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
        'flex items-start justify-between gap-3 rounded-sm border border-[var(--c-border)] px-3.5 py-3 transition-colors hover:border-[var(--c-border-strong)]',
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
          <div className="flex flex-wrap items-center gap-2">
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
                className="truncate text-sm text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                {trMajor(item.row.major)}
              </Link>
            )}
            {showMatch && <MatchLevelTag level={item.match} compact />}
          </div>
          <p className="tnum text-sm text-[var(--c-fg-sub)]">
            <span>{item.courses.map((c) => trCourse(c)).join(' + ')}</span>
            {item.row.examTotalScoreNum ? (
              <span className="ml-2 text-xs text-[var(--c-muted-fg)]">
                {t(`${item.row.examTotalScoreNum} 分`, `${item.row.examTotalScoreNum} pts`)}
              </span>
            ) : null}
            <span className="mx-2 text-[var(--c-border-strong)]" aria-hidden>/</span>
            <span className="text-[var(--c-muted-fg)]">
              {item.row.tuitionNum
                ? t(`¥${fmt(item.row.tuitionNum)}/年`, `¥${fmt(item.row.tuitionNum)}/yr`)
                : (trTuition(item.row.tuition) || t('按本科标准', 'Standard tuition'))}
            </span>
          </p>
          <ExamMetaTags
            examStability={item.row.examStability}
            examStabilityNote={item.row.examStabilityNote}
            examTotalScoreNum={item.row.examTotalScoreNum}
            examPublicCourse={item.row.examPublicCourse}
          />
        </div>
      </div>

      <div className="tnum shrink-0 space-y-0.5 text-right text-xs">
        <p className="text-base font-semibold leading-tight text-[var(--c-fg)]">{t(`${fmt(planVal)} 人`, `${fmt(planVal)}`)}</p>
        <p className={cn('text-sm font-semibold', rv.textClass)}>
          {item.row.planRatePct != null ? `${item.row.planRatePct}%` : t('未公布', 'N/A')}
        </p>
        {item.row.applicantsNum != null && (
          <p className="text-[var(--c-muted-fg)]">{t(`报名 ${fmt(item.row.applicantsNum)}`, `${fmt(item.row.applicantsNum)} apps`)}</p>
        )}
      </div>
    </div>
  );
}
