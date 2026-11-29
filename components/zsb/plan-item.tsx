'use client';

// 全站统一的计划明细行（PlanRowItem）与同考院校小卡（CourseSchoolCard）：
// 供「查可报」「院校详情」「专业详情」「择校分析」共享，彻底统一视觉层级、信息口径与移动端布局。

import Link from 'next/link';
import { Collapse, Tag } from 'antd';
import { getRateVisual } from '@/lib/zsb/metrics';
import type { MatchKey, PlanHistoryPoint, PlanRow, QueryItem } from '@/lib/zsb/query';
import { ExternalActionLink } from '@/components/ui/action-link';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { cn } from '@/components/ui/cn';
import { ExamMetaTags, MatchLevelTag, SchoolTypeTag } from './plan-badges';

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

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
  /** school: 左侧展示校徽（查可报/专业详情）；major: 左侧展示专业图标（院校详情） */
  variant: 'school' | 'major';
  showMajor?: boolean;
  matchLevel?: MatchKey | 'no' | null;
  matchReason?: string | null;
  yoyPct?: number | null;
  /** 院校详情页传入全校统一控线，仅在专业控线与全校不同时展示 */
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
  const courseText = courses.length ? courses.join(' + ') : '科目未公布';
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
    row.scope ? '报考范围' : null,
    row.examBooks ? '参考教材' : null,
    effectiveLine || row.examQuestionLimit || row.scoreNote ? '分数线/单科线' : null,
    row.note ? '备注' : null,
    showSourceCaliber ? '来源口径' : null,
  ].filter(Boolean);

  const applicantsSourceLabel =
    row.applicantsSource === 'official'
      ? '官方公布'
      : row.applicantsSource === 'third_party'
        ? '第三方公开汇总（仅供热度参考）'
        : '未公布';

  return (
    <li className="px-4 py-3.5 transition-colors duration-150 hover:bg-[var(--c-accent-soft)]/30 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
          {variant === 'school' ? (
            <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
              <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
            </Link>
          ) : (
            <MajorCategoryBadge name={row.major} category={row.majorCategory} size="sm" className="mt-0.5" />
          )}

          <div className="min-w-0 flex-1 space-y-2">
            {/* 头部主标识行 */}
            <div className="flex flex-wrap items-center gap-1.5">
              {variant === 'school' ? (
                <>
                  <Link
                    href={`/schools/${row.schoolId}`}
                    className="text-base font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {row.school}
                  </Link>
                  {showMajor && (
                    <>
                      <span className="text-xs text-[var(--c-muted-fg)]">/</span>
                      <Link
                        href={`/majors/${row.majorId}`}
                        className="text-base font-semibold text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
                      >
                        {row.major}
                      </Link>
                    </>
                  )}
                  <SchoolTypeTag type={row.type} />
                </>
              ) : (
                <>
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="text-base font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {row.major}
                  </Link>
                  {row.code && <span className="tnum text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
                  {row.majorCategory && <Tag className="m-0 text-xs">{row.majorCategory}</Tag>}
                </>
              )}

              <MatchLevelTag level={matchLevel} reason={matchReason} />

              {variant === 'school' && showMajor && row.majorCategory && (
                <span className="text-xs text-[var(--c-muted-fg)]">{row.majorCategory}</span>
              )}
            </div>

            {/* 科目、稳定性、学费与分数线元信息行 */}
            <div className="tnum flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)]">
              <Tag color="blue" className="m-0 text-xs">
                {row.examPublicCourse ? '英语 + ' : ''}
                {courseText}
                {row.examTotalScoreNum ? ` · ${row.examTotalScoreNum}分` : ''}
              </Tag>
              <ExamMetaTags
                examStability={row.examStability}
                examStabilityNote={row.examStabilityNote}
                examTotalScoreNum={row.examTotalScoreNum}
                examPublicCourse={row.examPublicCourse}
              />
              {variant === 'school' && row.location && (
                <span className="text-[var(--c-muted-fg)]">{row.location}</span>
              )}
              <span className="text-[var(--c-muted-fg)]">
                {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
              </span>
              {showTrackBreakdownInline && (
                <span className="text-[var(--c-muted-fg)]">
                  普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)}
                  {row.planSkillNum != null && row.planSkillNum > 0 ? ` · 技能 ${fmt(row.planSkillNum)}` : ''}
                </span>
              )}
              {yoyPct != null && (
                <span
                  className={cn(
                    'font-semibold',
                    yoyPct > 0 ? 'text-[var(--c-emerald)]' : yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                  )}
                >
                  同比 {yoyPct > 0 ? `+${yoyPct}%` : `${yoyPct}%`}
                </span>
              )}
              {row.minScoreNum != null && (
                <Tag color="green" className="m-0 text-xs font-semibold">
                  最低 {row.minScoreNum} 分{row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}
                </Tag>
              )}
              {row.specialMinScoreNum != null && (
                <Tag color="orange" className="m-0 text-xs">
                  专项 {row.specialMinScoreNum} 分
                </Tag>
              )}
              {row.veteranMinScoreNum != null && (
                <Tag className="m-0 text-xs">退役 {row.veteranMinScoreNum} 分</Tag>
              )}
              {row.specialAdmittedNum != null && (
                <Tag color="blue" className="m-0 text-xs">专项实录 {row.specialAdmittedNum} 人</Tag>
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
                      <span className="block truncate text-xs text-[var(--c-fg-sub)]">
                        <span className="font-medium">{detailLabels.join(' · ') || '更多说明'}</span>
                        {row.scope && (
                          <span className="text-[var(--c-muted-fg)]">
                            {' '}— {row.scope.length > 42 ? `${row.scope.slice(0, 42)}…` : row.scope}
                          </span>
                        )}
                      </span>
                    ),
                    children: (
                      <div className="space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 text-xs leading-5">
                        {row.scope && (
                          <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">
                            <strong className="font-semibold">报考范围：</strong>{row.scope}
                          </p>
                        )}
                        {row.examBooks && (
                          <p className="break-words text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">参考教材：</strong>{row.examBooks}
                          </p>
                        )}
                        {effectiveLine && (
                          <p className="text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">
                              {schoolDefaultLine ? '专业单科线：' : '录取与单科线：'}
                            </strong>
                            {effectiveLine}
                          </p>
                        )}
                        {row.examQuestionLimit && (
                          <p className="text-[var(--c-amber)]">
                            <strong className="font-semibold">题型要求：</strong>{row.examQuestionLimit}
                          </p>
                        )}
                        {row.note && (
                          <p className="text-[var(--c-muted-fg)]">
                            <strong className="font-semibold text-[var(--c-fg-sub)]">备注：</strong>{row.note}
                          </p>
                        )}
                        {row.scoreNote && (
                          <p className="text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">分数线说明：</strong>{row.scoreNote}
                          </p>
                        )}
                        {showSourceCaliber && (
                          <p className="text-[var(--c-muted-fg)]">
                            <strong className="font-semibold text-[var(--c-fg-sub)]">数据来源：</strong>
                            招生计划（{row.sourceType ?? '公开简章'}） · 网报人数（{applicantsSourceLabel}）
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                          {showSourceCaliber && (
                            <span className="tnum text-[var(--c-muted-fg)]">
                              {year} 分项：普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)} · 技能 {fmt(row.planSkillNum)}
                            </span>
                          )}
                          {row.sourceUrl && (
                            <ExternalActionLink href={row.sourceUrl}>简章原文</ExternalActionLink>
                          )}
                          {row.scoreSourceUrl && (
                            <ExternalActionLink href={row.scoreSourceUrl}>分数线/控线公告</ExternalActionLink>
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

/** 同考专业课备选院校小卡（供「择校分析」与「专业详情按专业课聚类」复用）。 */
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
  const rv = getRateVisual(item.row.planRatePct);
  const planVal = showMajor ? item.plan : item.row.planTotalNum;

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-md border border-[var(--c-border)] px-3 py-2.5 transition-colors hover:border-[var(--c-border-strong)]',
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
              className="truncate text-sm font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
            >
              {item.row.school}
            </Link>
            <SchoolTypeTag type={item.row.type} />
            {showMajor && (
              <Link
                href={`/majors/${item.row.majorId}`}
                className="truncate text-xs text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
              >
                {item.row.major}
              </Link>
            )}
            {showMatch && <MatchLevelTag level={item.match} compact />}
          </div>
          <p className="tnum text-xs text-[var(--c-muted-fg)]">
            {item.courses.join(' + ')}
            {item.row.examTotalScoreNum ? ` · ${item.row.examTotalScoreNum}分` : ''}
            {' · '}
            {item.row.tuitionNum ? `¥${fmt(item.row.tuitionNum)}/年` : (item.row.tuition || '按本科标准')}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <ExamMetaTags
              examStability={item.row.examStability}
              examStabilityNote={item.row.examStabilityNote}
              examTotalScoreNum={item.row.examTotalScoreNum}
              examPublicCourse={item.row.examPublicCourse}
            />
          </div>
        </div>
      </div>

      <div className="tnum shrink-0 text-right text-xs">
        <p className="font-mono font-bold text-[var(--c-fg)]">{fmt(planVal)} 人</p>
        <p className={cn('font-mono font-semibold', rv.textClass)}>
          {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '未公布'}
        </p>
        {item.row.applicantsNum != null && (
          <p className="text-[var(--c-muted-fg)]">{fmt(item.row.applicantsNum)} 报</p>
        )}
      </div>
    </div>
  );
}
