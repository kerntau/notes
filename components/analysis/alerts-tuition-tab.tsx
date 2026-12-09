'use client';

// 择校分析 Tab 3「异动与避坑」：扩缩招异动 / 换课换教材预警 / 宽松机会 / 待核实清单 + 学费×竞争度梯度。

import { useState } from 'react';
import Link from 'next/link';
import { ActionLink } from '@/components/ui/action-link';
import { Banner } from '@/components/ui/banner';
import { Progress } from '@/components/ui/progress';
import { Segmented } from '@/components/ui/segmented';
import { cn } from '@/components/ui/cn';
import { SchoolTypeTag } from '@/components/zsb/plan-badges';
import { useI18n } from '@/lib/i18n';
import type { PlanDeltaItem, TuitionTierSummary, buildScopeVerificationList } from '@/lib/zsb/analysis';
import { getRateTextClass, getRateVisual, getStabilityMeta } from '@/lib/zsb/metrics';
import type { QueryItem } from '@/lib/zsb/query';

type AlertSubView = 'delta' | 'stability' | 'surplus' | 'verify';

export function AlertsTuitionTab({
  deltaLists,
  stabilityWarnings,
  lowCompOpportunities,
  scopeVerify,
  tuitionTiers,
  totalSeats,
  buildEligibleHref,
}: {
  deltaLists: { expanded: PlanDeltaItem[]; shrunk: PlanDeltaItem[] };
  stabilityWarnings: QueryItem[];
  lowCompOpportunities: QueryItem[];
  scopeVerify: ReturnType<typeof buildScopeVerificationList>;
  tuitionTiers: TuitionTierSummary[];
  totalSeats: number;
  buildEligibleHref: (extra?: Record<string, string>) => string;
}) {
  const { t, fmt, locale, isEn, trSchool, trMajor, trCourse, trTuition } = useI18n();
  const [subView, setSubView] = useState<AlertSubView>('delta');

  const deltaCount = deltaLists.expanded.length + deltaLists.shrunk.length;
  const verifyCount = scopeVerify.vague.length + scopeVerify.unavailable.length;

  return (
    <div className="mt-5 space-y-7">
      {/* 1. 异动与避坑清单（轻量分段切换，避免双层 Tabs 套娃） */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-[var(--c-fg)]">
            {t('异动、变动与待核实清单', 'Shifts, Changes & Verification')}
          </h3>
          {/* 移动端 2×2 清晰切换，4 项完整可读零裁切 */}
          <div className="grid grid-cols-2 gap-1.5 sm:hidden" role="tablist" aria-label={t('异动分类', 'Alert view')}>
            {(
              [
                { value: 'delta', label: t(`扩缩招 (${deltaCount})`, `Shifts (${deltaCount})`) },
                { value: 'stability', label: t(`换课/教材 (${stabilityWarnings.length})`, `Changes (${stabilityWarnings.length})`) },
                { value: 'surplus', label: t(`宽松机会 (${lowCompOpportunities.length})`, `Relaxed (${lowCompOpportunities.length})`) },
                { value: 'verify', label: t(`待核实 (${verifyCount})`, `Verify (${verifyCount})`) },
              ] as const
            ).map((opt) => {
              const active = subView === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubView(opt.value)}
                  className={cn(
                    'tnum min-h-[34px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                      : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg-sub)]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="hidden sm:block">
            <Segmented<AlertSubView>
              size="small"
              value={subView}
              onChange={setSubView}
              options={[
                { value: 'delta', label: t(`扩缩招 (${deltaCount})`, `Shifts (${deltaCount})`) },
                { value: 'stability', label: t(`换课/换教材 (${stabilityWarnings.length})`, `Changes (${stabilityWarnings.length})`) },
                { value: 'surplus', label: t(`宽松机会 (${lowCompOpportunities.length})`, `Relaxed (${lowCompOpportunities.length})`) },
                { value: 'verify', label: t(`待核实 (${verifyCount})`, `Verify (${verifyCount})`) },
              ]}
            />
          </div>
        </div>

        {subView === 'delta' && (
          <div className="civic-card grid divide-y divide-[var(--c-border)] overflow-hidden lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {[
              { title: t('2025 → 2026 扩招榜', '2025 → 2026 Expansions'), rows: deltaLists.expanded, isExpand: true },
              { title: t('2025 → 2026 缩招预警', '2025 → 2026 Contractions'), rows: deltaLists.shrunk, isExpand: false },
            ].map((col) => (
              <div key={col.title} className="min-w-0">
                <h4 className="border-b border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-2 text-xs font-semibold text-[var(--c-fg)]">
                  {col.title}
                </h4>
                {col.rows.length === 0 ? (
                  <p className="p-4 text-sm text-[var(--c-muted-fg)]">
                    {t('当前赛道无显著同比异动', 'No significant YoY shifts in this track')}
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--c-border)]">
                    {col.rows.map((d) => (
                      <li key={d.item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link href={`/schools/${d.item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                              {trSchool(d.item.row.school)}
                            </Link>
                            <span className="text-[var(--c-muted-fg)]">/</span>
                            <Link href={`/majors/${d.item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                              {trMajor(d.item.row.major)}
                            </Link>
                            <SchoolTypeTag type={d.item.row.type} />
                          </div>
                          <p className="tnum mt-0.5 text-xs text-[var(--c-muted-fg)]">
                            2025: {fmt(d.prevPlan)} → 2026: {fmt(d.curPlan)}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'tnum shrink-0 rounded-sm px-2 py-0.5 text-xs font-semibold',
                            col.isExpand
                              ? 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
                              : 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]',
                          )}
                        >
                          {d.delta > 0 ? `+${d.delta}` : d.delta}
                          {d.yoyPct != null ? ` (${d.yoyPct > 0 ? `+${d.yoyPct}%` : `${d.yoyPct}%`})` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {subView === 'stability' && (
          <div>
            {stabilityWarnings.length === 0 ? (
              <div className="civic-card p-6 text-center text-sm text-[var(--c-muted-fg)]">
                {t('近 2—3 年专业课与教材均保持稳定，暂无变动预警。', 'Exam subjects and textbooks have remained stable over the past 2–3 years.')}
              </div>
            ) : (
              <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
                {stabilityWarnings.slice(0, 40).map((item) => {
                  const meta = getStabilityMeta(item.row.examStability, item.row.examStabilityNote, locale);
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {trSchool(item.row.school)}
                          </Link>
                          <span className="text-[var(--c-muted-fg)]">/</span>
                          <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                            {trMajor(item.row.major)}
                          </Link>
                          {meta && (
                            <span className="inline-flex items-center rounded-sm bg-[var(--c-amber-soft)] px-1.5 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
                              {meta.label}
                            </span>
                          )}
                          <SchoolTypeTag type={item.row.type} />
                        </div>
                        <p className="text-xs text-[var(--c-fg-sub)]">
                          {isEn ? meta?.tip : (item.row.examStabilityNote ?? meta?.tip)}
                          {item.courses.length > 0 &&
                            t(
                              `（2026 科目：${item.courses.join(' + ')}）`,
                              ` (2026 Exam: ${item.courses.map((c) => trCourse(c)).join(' + ')})`,
                            )}
                        </p>
                      </div>
                      <span className="tnum shrink-0 font-semibold text-[var(--c-fg)]">
                        {t(`${fmt(item.plan)} 人`, fmt(item.plan))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {subView === 'surplus' && (
          <div className="space-y-3">
            <Banner
              type="success"
              description={
                <span className="text-sm">
                  {t(
                    '计划/报名比 ≥ 100% 表示网报人数少于计划数，过双单科 30% 控制线后首轮大概率录取。',
                    'Ratio ≥ 100% means fewer applicants than seats—passing the dual 30% floor gives strong first-round admission odds.',
                  )}
                </span>
              }
            />
            {lowCompOpportunities.length === 0 ? (
              <div className="civic-card p-6 text-center text-sm text-[var(--c-muted-fg)]">
                {t('当前筛选条件下暂无计划/报名比 ≥ 65% 的条目。', 'No programs with ratio ≥ 65% under current filters.')}
              </div>
            ) : (
              <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
                {lowCompOpportunities.slice(0, 40).map((item) => {
                  const rv = getRateVisual(item.row.planRatePct, locale);
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {trSchool(item.row.school)}
                          </Link>
                          <span className="text-[var(--c-muted-fg)]">/</span>
                          <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                            {trMajor(item.row.major)}
                          </Link>
                          <SchoolTypeTag type={item.row.type} />
                          <span className={cn('text-xs font-medium', rv.textClass)}>{rv.label}</span>
                        </div>
                        <p className="tnum text-xs text-[var(--c-muted-fg)]">
                          <span>{item.courses.length ? item.courses.map((c) => trCourse(c)).join(' + ') : t('科目未公布', 'Subjects N/A')}</span>
                          <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>·</span>
                          <span>
                            {item.row.tuitionNum
                              ? t(`¥${fmt(item.row.tuitionNum)}/年`, `¥${fmt(item.row.tuitionNum)}/yr`)
                              : trTuition(item.row.tuition) || t('学费见简章', 'See charter')}
                          </span>
                        </p>
                      </div>
                      <div className="tnum shrink-0 text-right">
                        <span className={cn('text-base font-semibold', rv.textClass)}>{item.row.planRatePct}%</span>
                        <p className="text-xs text-[var(--c-muted-fg)]">
                          {t(`${fmt(item.plan)} 招 / ${fmt(item.row.applicantsNum)} 报`, `${fmt(item.plan)} / ${fmt(item.row.applicantsNum)} apps`)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {subView === 'verify' && (
          <div className="space-y-3">
            <Banner
              type="warning"
              description={
                <span className="text-sm">
                  {t(
                    '以下简章使用「相同或相近专业」、附带前置条件或暂未公布范围，填报前请致电高校招办确认。',
                    'These charters use vague wording, extra prerequisites, or unpublished scope—verify with the university before applying.',
                  )}
                </span>
              }
            />
            {verifyCount === 0 ? (
              <div className="civic-card p-6 text-center text-sm text-[var(--c-muted-fg)]">
                {t('当前无模糊或未公布口径条目。', 'No ambiguous or unpublished scope entries.')}
              </div>
            ) : (
              <ul className="civic-card divide-y divide-[var(--c-border)] overflow-hidden">
                {[
                  ...scopeVerify.vague.map((item) => ({ item, isVague: true })),
                  ...scopeVerify.unavailable.map((item) => ({ item, isVague: false })),
                ]
                  .slice(0, 40)
                  .map(({ item, isVague }) => (
                    <li key={`${isVague ? 'v' : 'u'}-${item.id}`} className="space-y-1 px-4 py-3 text-sm sm:px-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {trSchool(item.row.school)}
                          </Link>
                          <span className="text-[var(--c-muted-fg)]">/</span>
                          <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                            {trMajor(item.row.major)}
                          </Link>
                          <span
                            className={cn(
                              'inline-flex items-center rounded-sm px-1.5 py-0.5 text-xs font-medium leading-4',
                              isVague
                                ? 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]'
                                : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]',
                            )}
                          >
                            {isVague ? t('模糊/前置条件', 'Ambiguous') : t('范围未公布', 'Unspecified')}
                          </span>
                        </div>
                        <span className="tnum font-semibold text-[var(--c-fg)]">{t(`${fmt(item.plan)} 人`, fmt(item.plan))}</span>
                      </div>
                      {item.row.scope && (
                        <p className="text-xs text-[var(--c-muted-fg)]">
                          {t('简章原文：', 'Charter text: ')}
                          {item.row.scope}
                        </p>
                      )}
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 2. 学费 × 竞争度梯度画像 */}
      <section className="space-y-3">
        <div className="section-head">
          <h3 className="text-base font-semibold text-[var(--c-fg)]">
            {t('学费 × 竞争度梯度画像', 'Tuition × Competition Tiers')}
          </h3>
          <span className="text-xs text-[var(--c-muted-fg)]">
            {t('按办学成本与录取宽松度划分三档志愿梯队', 'Three application tiers balancing tuition cost and admission odds')}
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {tuitionTiers.map((tier) => {
            const rv = getRateVisual(tier.weightedRatePct, locale);
            const share = totalSeats > 0 ? Math.round((tier.seats / totalSeats) * 100) : 0;
            return (
              <div key={tier.key} className="civic-card flex min-w-0 flex-col justify-between p-4 sm:p-5">
                <div className="min-w-0 space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="min-w-0 text-sm font-semibold text-[var(--c-fg)]">{tier.title}</h4>
                      <span className={cn('tnum shrink-0 text-base font-semibold', rv.textClass)}>
                        {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-xs text-[var(--c-muted-fg)]">{tier.subtitle}</p>
                  </div>

                  <div className="tnum space-y-1.5 border-y border-[var(--c-border)] py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[var(--c-muted-fg)]">{t('覆盖规模', 'Coverage')}</span>
                      <span className="font-medium text-[var(--c-fg)]">
                        {t(
                          `${tier.schools} 校 · ${tier.count} 条 · ${fmt(tier.seats)} 人`,
                          `${tier.schools} schools · ${tier.count} · ${fmt(tier.seats)}`,
                        )}
                      </span>
                    </div>
                    <Progress
                      percent={share}
                      stroke={tier.key === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)'}
                      trackColor="var(--c-surface)"
                      height={4}
                      aria-label={tier.title}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--c-muted-fg)]">
                      <span>
                        {tier.tuitionRange
                          ? t(`¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`, `¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`)
                          : tier.key === 'public'
                            ? t('公办标准 ¥4,000–5,850/年', 'Public ¥4,000–5,850/yr')
                            : t('民办见简章', 'See charters')}
                      </span>
                      {tier.surplusCount > 0 && (
                        <span className="font-medium text-[var(--c-emerald)]">
                          {t(`含 ${tier.surplusCount} 条 ≥100%`, `${tier.surplusCount} ≥100%`)}
                        </span>
                      )}
                    </div>
                  </div>

                  {tier.items.length > 0 ? (
                    <ul className="divide-y divide-[var(--c-border)]">
                      {tier.items.slice(0, 5).map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-2 py-2 text-sm first:pt-0">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/schools/${item.row.schoolId}`}
                              className="block truncate font-medium text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                            >
                              {trSchool(item.row.school)} · {trMajor(item.row.major)}
                            </Link>
                            <span className="tnum text-xs text-[var(--c-muted-fg)]">
                              {t(`${fmt(item.plan)} 人`, `${fmt(item.plan)} seats`)}
                              {item.row.tuitionNum ? ` · ¥${fmt(item.row.tuitionNum)}` : ''}
                            </span>
                          </div>
                          <span className={cn('tnum shrink-0 text-sm font-semibold', getRateTextClass(item.row.planRatePct))}>
                            {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-4 text-center text-xs text-[var(--c-muted-fg)]">
                      {t('当前赛道暂无该梯度条目', 'No programs in this tier')}
                    </p>
                  )}
                </div>

                {tier.count > 0 && (
                  <div className="mt-3.5 border-t border-[var(--c-border)] pt-2.5 text-right">
                    <ActionLink
                      href={buildEligibleHref(
                        tier.key === 'public'
                          ? { type: '公办' }
                          : tier.key === 'valuePrivate'
                            ? { type: '民办', maxTuition: '22000' }
                            : { sort: 'rate' },
                      )}
                    >
                      {t(`查看全部 ${tier.count} 条`, `View all ${tier.count}`)}
                    </ActionLink>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
