'use client';

// 择校分析 Tab 2「同考备选池」：同考专业课矩阵表（默认精简前 8 项，点击展开同考院校）+ 考试结构杠杆。

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { Button } from '@/components/ui/button';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/components/ui/cn';
import { CourseSchoolCard } from '@/components/zsb/plan-item';
import { useI18n } from '@/lib/i18n';
import type { CourseCluster, buildExamStructureStats } from '@/lib/zsb/analysis';
import { getRateVisual } from '@/lib/zsb/metrics';

const DEFAULT_VISIBLE_COURSES = 8;

export function CoursePoolTab({
  courseClusters,
  structureStats,
  trackShort,
  buildEligibleHref,
}: {
  courseClusters: CourseCluster[];
  structureStats: ReturnType<typeof buildExamStructureStats>;
  trackShort: string;
  buildEligibleHref: (extra?: Record<string, string>) => string;
}) {
  const { t, fmt, locale, isEn, trCourse } = useI18n();
  const [expandedCourses, setExpandedCourses] = useState<string[]>([]);
  const [showAllCourses, setShowAllCourses] = useState(false);

  const toggleCourseExpand = (course: string) => {
    setExpandedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course],
    );
  };

  const visibleClusters = showAllCourses ? courseClusters : courseClusters.slice(0, DEFAULT_VISIBLE_COURSES);

  const courseColumns: DataTableColumn<CourseCluster>[] = [
    {
      title: t('专业课科目', 'Major Exam Subject'),
      dataIndex: 'course',
      key: 'course',
      width: 190,
      render: (_: unknown, c: CourseCluster) => (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCourseExpand(c.course)}
            className="cursor-pointer text-left text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {trCourse(c.course)}
          </button>
          {c.hasMath && (
            <span className="inline-flex items-center rounded-sm bg-[var(--c-amber-soft)] px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
              {t('高数类', 'Math')}
            </span>
          )}
        </div>
      ),
    },
    {
      title: t('覆盖院校', 'Schools'),
      key: 'schools',
      width: 180,
      render: (_: unknown, c: CourseCluster) => (
        <span className="tnum whitespace-nowrap text-sm">
          <strong className="font-semibold text-[var(--c-fg)]">{t(`${c.schools} 校`, `${c.schools}`)}</strong>
          <span className="ml-1.5 hidden text-xs text-[var(--c-muted-fg)] sm:inline">
            {t(`（公 ${c.publicSchools} / 民 ${c.privateSchools}）`, `(${c.publicSchools}P / ${c.privateSchools}V)`)}
          </span>
        </span>
      ),
    },
    {
      title: t(`${trackShort}计划`, `${trackShort} Quota`),
      key: 'seats',
      align: 'right',
      width: 108,
      render: (_: unknown, c: CourseCluster) => (
        <span className="tnum whitespace-nowrap text-sm">
          <strong className="font-semibold text-[var(--c-fg)]">{fmt(c.seats)}</strong>
          {!isEn && <span className="ml-1 text-xs text-[var(--c-muted-fg)]">人</span>}
        </span>
      ),
    },
    {
      title: t('计划/报名', 'Ratio'),
      key: 'rate',
      align: 'right',
      width: 96,
      render: (_: unknown, c: CourseCluster) => {
        const rv = getRateVisual(c.weightedRatePct, locale);
        return (
          <Tooltip content={rv.hint}>
            <span className={cn('tnum cursor-help whitespace-nowrap text-sm font-semibold', rv.textClass)}>
              {c.weightedRatePct != null ? `${c.weightedRatePct}%` : '—'}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: t('稳定性', 'Stability'),
      key: 'stable',
      align: 'right',
      width: 150,
      render: (_: unknown, c: CourseCluster) => (
        <span className="tnum inline-flex items-center justify-end gap-1.5 whitespace-nowrap text-sm text-[var(--c-fg-sub)]">
          <span>{t(`稳定 ${c.stableCount}/${c.rows}`, `${c.stableCount}/${c.rows}`)}</span>
          {c.changedCount > 0 && (
            <span className="inline-flex items-center rounded-sm bg-[var(--c-amber-soft)] px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
              {t(`变 ${c.changedCount}`, `Δ${c.changedCount}`)}
            </span>
          )}
        </span>
      ),
    },
    {
      title: t('操作', 'Actions'),
      key: 'act',
      align: 'right',
      width: 148,
      render: (_: unknown, c: CourseCluster) => {
        const expanded = expandedCourses.includes(c.course);
        return (
          <div className="flex items-center justify-end gap-2.5 whitespace-nowrap">
            <Button
              variant="ghost"
              size="small"
              onClick={() => toggleCourseExpand(c.course)}
              icon={
                expanded ? (
                  <ChevronUp size={13} strokeWidth={1.85} aria-hidden />
                ) : (
                  <ChevronDown size={13} strokeWidth={1.85} aria-hidden />
                )
              }
              className="whitespace-nowrap px-1.5"
            >
              {expanded ? t('收起', 'Hide') : t('梯度', 'Schools')}
            </Button>
            <Link
              href={buildEligibleHref({ course: c.course })}
              className="hidden whitespace-nowrap text-xs font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)] sm:inline"
            >
              {t('查可报', 'Filter')}
            </Link>
          </div>
        );
      },
    },
  ];

  return (
    <div className="mt-5 space-y-7">
      {/* 1. 同考专业课矩阵 */}
      <section className="space-y-3">
        <div className="section-head">
          <div className="flex items-baseline gap-2">
            <h3 className="text-base font-semibold text-[var(--c-fg)]">
              {t('同考专业课备选矩阵', 'Shared-Exam Backup Matrix')}
            </h3>
            <span className="tnum text-xs text-[var(--c-muted-fg)]">
              {t(`共 ${courseClusters.length} 门专业课`, `${courseClusters.length} subjects`)}
            </span>
          </div>
          <span className="text-xs text-[var(--c-muted-fg)]">
            {t('优先复习覆盖多校的通用专业课，网报期可低成本切换冲刺/保底校', 'Prioritize widely shared subjects to pivot smoothly during registration')}
          </span>
        </div>

        <div className="civic-card overflow-hidden">
          {courseClusters.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--c-muted-fg)]">
              {t('当前筛选条目暂未采集到具体专业课名称。', 'No specific major exam subjects found for current filters.')}
            </div>
          ) : (
            <>
              {/* 移动端堆叠列表 */}
              <ul className="divide-y divide-[var(--c-border)] md:hidden">
                {visibleClusters.map((c) => {
                  const rv = getRateVisual(c.weightedRatePct, locale);
                  const expanded = expandedCourses.includes(c.course);
                  return (
                    <li key={c.course} className="space-y-2 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleCourseExpand(c.course)}
                              className="cursor-pointer text-left text-sm font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                            >
                              {trCourse(c.course)}
                            </button>
                            {c.hasMath && (
                              <span className="inline-flex items-center rounded-sm bg-[var(--c-amber-soft)] px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
                                {t('高数类', 'Math')}
                              </span>
                            )}
                          </div>
                          <p className="tnum text-xs text-[var(--c-muted-fg)]">
                            {t(
                              `${c.schools} 校（公 ${c.publicSchools} / 民 ${c.privateSchools}）· ${trackShort} ${fmt(c.seats)} 人`,
                              `${c.schools} schools (${c.publicSchools}P / ${c.privateSchools}V) · ${fmt(c.seats)} seats`,
                            )}
                          </p>
                        </div>
                        <div className="tnum shrink-0 text-right">
                          <span className={cn('text-sm font-semibold', rv.textClass)}>
                            {c.weightedRatePct != null ? `${c.weightedRatePct}%` : '—'}
                          </span>
                          <p className="text-xs text-[var(--c-muted-fg)]">{t('计划/报名', 'Ratio')}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="tnum text-[var(--c-fg-sub)]">
                          {t(`稳定 ${c.stableCount}/${c.rows}`, `Stable ${c.stableCount}/${c.rows}`)}
                          {c.changedCount > 0 && (
                            <span className="ml-1.5 font-medium text-[var(--c-amber)]">
                              {t(`变 ${c.changedCount}`, `Δ${c.changedCount}`)}
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleCourseExpand(c.course)}
                            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 font-medium text-[var(--c-accent)]"
                          >
                            {expanded ? <ChevronUp size={13} strokeWidth={2} aria-hidden /> : <ChevronDown size={13} strokeWidth={2} aria-hidden />}
                            {expanded ? t('收起梯度', 'Hide') : t('看院校梯度', 'Schools')}
                          </button>
                          <Link
                            href={buildEligibleHref({ course: c.course })}
                            className="inline-flex min-h-[32px] items-center font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]"
                          >
                            {t('查可报', 'Filter')}
                          </Link>
                        </div>
                      </div>

                      {expanded && (
                        <div className="soft-fade space-y-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[var(--c-fg)]">
                              {t(
                                `同考「${c.course}」共 ${c.items.length} 条`,
                                `${c.items.length} plans sharing "${trCourse(c.course)}"`,
                              )}
                            </span>
                            <ActionLink href={buildEligibleHref({ course: c.course })}>
                              {t('在「查可报」查看', 'Eligibility')}
                            </ActionLink>
                          </div>
                          <div className="space-y-2">
                            {c.items.map((item) => (
                              <CourseSchoolCard key={item.id} item={item} showMajor surface="card" />
                            ))}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* 桌面端数据表 */}
              <div className="hidden md:block">
                <DataTable<CourseCluster>
                  flush
                  rowKey="course"
                  columns={courseColumns}
                  dataSource={visibleClusters}
                  expandedRowKeys={expandedCourses}
                  hideExpandedColumn
                  expandedRowRender={(cluster) => {
                    if (!cluster) return null;
                    return (
                      <div className="soft-fade space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-[var(--c-fg)]">
                            {t(
                              `同考「${cluster.course}」院校梯度（公办优先，共 ${cluster.items.length} 条）`,
                              `Schools sharing "${trCourse(cluster.course)}" (Public first, ${cluster.items.length} plans)`,
                            )}
                          </span>
                          <ActionLink href={buildEligibleHref({ course: cluster.course })}>
                            {t('在「查可报」查看', 'View in Eligibility')}
                          </ActionLink>
                        </div>
                        <div className="grid gap-2.5 md:grid-cols-2">
                          {cluster.items.map((item) => (
                            <CourseSchoolCard key={item.id} item={item} showMajor surface="card" />
                          ))}
                        </div>
                      </div>
                    );
                  }}
                />
              </div>

              {courseClusters.length > DEFAULT_VISIBLE_COURSES && (
                <div className="flex justify-center border-t border-[var(--c-border)] py-2.5">
                  <Button variant="ghost" size="small" onClick={() => setShowAllCourses((v) => !v)}>
                    {showAllCourses
                      ? t(`收起至前 ${DEFAULT_VISIBLE_COURSES} 门`, `Show top ${DEFAULT_VISIBLE_COURSES}`)
                      : t(`展开全部 ${courseClusters.length} 门专业课`, `Show all ${courseClusters.length} subjects`)}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* 2. 考试结构杠杆 */}
      <section className="space-y-3">
        <div className="section-head">
          <h3 className="text-base font-semibold text-[var(--c-fg)]">
            {t('考试结构杠杆', 'Exam Structure Leverage')}
          </h3>
          <span className="text-xs text-[var(--c-muted-fg)]">
            {t('按英语权重 / 专业课门数 / 是否考高数挑出最契合自身强项的组合', 'Match your strengths by English weight, subject count, and Advanced Math')}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            { title: t('卷面总分与英语权重', 'English Score Weight'), items: structureStats.scoreTiers },
            { title: t('专业课门数分层', 'Major Exam Count'), items: structureStats.courseCountTiers },
            { title: t('高等数学维度', 'Advanced Math'), items: structureStats.mathTiers },
          ].map((group, gi) => (
            <div key={group.title} className={cn('civic-card min-w-0 p-4 sm:p-5', gi === 2 && 'md:col-span-2 lg:col-span-1')}>
              <h4 className="border-b border-[var(--c-border)] pb-2 text-sm font-semibold text-[var(--c-fg)]">
                {group.title}
              </h4>
              <ul className="divide-y divide-[var(--c-border)]">
                {group.items.map((b) => {
                  const rv = getRateVisual(b.weightedRatePct, locale);
                  return (
                    <li key={b.key} className="py-3 text-sm last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-[var(--c-fg)]">{b.label}</span>
                        <span className={cn('tnum shrink-0 font-semibold', rv.textClass)}>
                          {b.weightedRatePct != null ? `${b.weightedRatePct}%` : '—'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">{b.hint}</p>
                      <div className="tnum mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--c-fg-sub)]">
                          {t(
                            `${b.schools} 校 · ${fmt(b.seats)} 人（公 ${b.publicCount} / 民 ${b.privateCount}）`,
                            `${b.schools} schools · ${fmt(b.seats)} (${b.publicCount}P / ${b.privateCount}V)`,
                          )}
                        </span>
                        {b.count > 0 && (
                          <ActionLink href={buildEligibleHref(b.eligibleParams)}>
                            {t('筛选', 'Filter')}
                          </ActionLink>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
