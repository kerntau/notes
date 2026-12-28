'use client';

import { displayExamLine, scoreSourceLabel } from '@/lib/zsb/score-lines';
import { formatAnnualFee, formatNumber, formatPercent, formatRange } from '@/lib/zsb/metrics';
import { useMemo } from 'react';
import { Details } from '@/components/ui/details';
import { Panel } from '@/components/ui/panel';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, Building2, ExternalLink, GraduationCap } from '@/components/ui/icons';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { RichLine } from '@/components/ui/rich-text';

/** 优先展示报考限制和当年名额构成，学校介绍与基础信息按屏幕宽度重排。 */
export function TabOverview({
  entity,
  profile,
  latestYear,
  selectedYear,
  onLatest,
  unallocatedDiff,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  latestYear: number;
  selectedYear: number;
  onLatest: () => void;
  unallocatedDiff: number;
}) {
  const trackParts = useMemo(() => {
    const list = [
      { label: '普通考生', value: entity.latestPlanRegular, stroke: 'var(--c-accent)' },
      { label: '专项计划', value: entity.latestPlanSpecial, stroke: 'var(--c-amber)' },
      { label: '退役士兵', value: entity.latestPlanVeteran, stroke: 'var(--c-emerald)' },
      { label: '技能免试', value: entity.latestPlanSkill, stroke: 'var(--c-violet)' },
    ].filter((x) => typeof x.value === 'number' && x.value > 0) as { label: string; value: number; stroke: string }[];
    const sum = list.reduce((s, x) => s + x.value, 0);
    return { list, sum };
  }, [entity]);

  const changes = entity.latestChanges ?? null;
  const recent = selectedYear === latestYear;
  const tips = profile?.sections.tips ?? [];
  const restrictions = profile?.sections.extraRestrictions ?? [];
  const overview = profile?.sections.overview ?? [];
  const disciplines = profile?.sections.disciplines ?? [];
  const highlights = profile?.highlights ?? entity.highlights ?? [];

  const tuitionBrief = formatAnnualFee(entity.tuitionRange) || entity.latestTuitionText || '简章未单列金额';

  return (
    <div className="school-columns grid min-w-0 items-start lg:grid-cols-12">
      <div className="contents min-w-0 lg:col-span-8 lg:block lg:space-y-5">
        {recent && (tips.length > 0 || restrictions.length > 0) && (
          <Panel
            className="order-2"
            title={
              <span className="inline-flex items-center gap-2 text-md font-bold text-[var(--c-fg)]">
                <AlertTriangle size={19} className="text-[var(--c-amber)]" aria-hidden />
                报考提醒
              </span>
            }
          >
            <div className="space-y-4">
              {tips.length > 0 && (
                <ul className="divide-y divide-border">
                  {tips.map((tip, idx) => {
                    const parts = tip.match(/^([^：:。]{2,25})[：:](.+)$/);
                    return (
                      <li key={idx} className="text-base leading-7">
                        {parts ? (
                          <Details inline defaultIsOpen={idx === 0} trigger={parts[1]}>
                            <p className="text-pretty text-secondary-foreground"><RichLine text={parts[2]} /></p>
                          </Details>
                        ) : <p className="py-3 text-secondary-foreground"><RichLine text={tip} /></p>}
                      </li>
                    );
                  })}
                </ul>
              )}

              {restrictions.length > 0 && (
                <div className="border-t border-[var(--c-border)] pt-3.5 text-base leading-6">
                  <p className="mb-1.5 text-base font-semibold text-[var(--c-fg)]">其他报考限制</p>
                  <ul className="list-disc space-y-1 pl-4 text-base leading-6 text-[var(--c-fg-sub)]">
                    {restrictions.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Panel>
        )}

        {(profile?.tagline || overview.length > 0 || disciplines.length > 0) && (
          <Panel
            className="order-3"
            title={
              <span className="inline-flex items-center gap-2 text-md font-bold text-[var(--c-fg)]">
                <Building2 size={19} className="text-[var(--c-accent)]" aria-hidden />
                学校与学科
              </span>
            }
            extra={
              highlights.length > 0 ? (
                <p className="text-sm text-[var(--c-fg-sub)]">{highlights.slice(0, 4).join(' · ')}</p>
              ) : undefined
            }
          >
            <div className="space-y-5">
              {profile?.tagline && (
                <div className="border-l-2 border-[var(--c-accent)] pl-3.5 text-sm font-medium leading-7 text-[var(--c-fg)]">
                  {profile.tagline}
                </div>
              )}

              {overview.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-base font-semibold tracking-wide text-[var(--c-muted-fg)]">学校概况</h3>
                  <div className="space-y-2.5 text-base leading-7 text-[var(--c-fg-sub)]">
                    {overview.map((p, i) => (
                      <p key={i}><RichLine text={p} /></p>
                    ))}
                  </div>
                </section>
              )}

              {disciplines.length > 0 && (
                <section className="space-y-2.5 border-t border-[var(--c-border)] pt-4">
                  <h3 className="inline-flex items-center gap-1.5 text-base font-semibold tracking-wide text-[var(--c-muted-fg)]">
                    <GraduationCap size={16} aria-hidden />
                    学科实力与专升本对应
                  </h3>
                  <div className="space-y-2.5 text-base leading-7 text-[var(--c-fg-sub)]">
                    {disciplines.map((p, i) => (
                      <p key={i}><RichLine text={p} /></p>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </Panel>
        )}
      </div>

      <aside className="contents min-w-0 lg:col-span-4 lg:block lg:space-y-5">
        {!recent && (
          <Panel className="order-1" title={selectedYear + ' 年招生档案'}>
            <p className="mb-3 text-sm leading-relaxed text-secondary-foreground">该年度招生人数见页首，具体考试要求见专业清单。学校介绍采用最近收录的院校资料。</p>
            <button type="button" onClick={onLatest} className="min-h-11 text-sm font-semibold text-primary">查看 {latestYear} 年名额与分数线</button>
          </Panel>
        )}
        {recent && (trackParts.sum > 0 || entity.latestLine || changes) && (
          <Panel className="order-1" title={`${latestYear} 年名额与分数线`}>
            <div className="space-y-4">
              {trackParts.sum > 0 && (
                <div className="space-y-3">
                  {trackParts.sum !== entity.latestPlan && <p className="text-caption text-muted-foreground">以下占比按已分列的 {formatNumber(trackParts.sum)} 个名额计算。</p>}
                  {trackParts.list.map((p) => {
                    const pct = p.value / trackParts.sum * 100;
                    return (
                      <div key={p.label} className="space-y-1">
                        <div className="tnum flex items-center justify-between text-base">
                          <span className="font-medium text-[var(--c-fg-sub)]">{p.label}</span>
                          <span className="text-[var(--c-muted-fg)]">
                            <strong className="text-[var(--c-fg)]">{formatNumber(p.value)}</strong> 人 · {formatPercent(pct)}
                          </span>
                        </div>
                        <Progress
                          aria-label={p.label}
                          value={pct}
                          style={{ '--metric-fill': p.stroke } as React.CSSProperties}
                        />
                      </div>
                    );
                  })}
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-base leading-5 text-[var(--c-muted-fg)]">
                      校级计划比分专业合计多 {formatNumber(unallocatedDiff)} 人。
                    </p>
                  )}
                </div>
              )}

              {changes && (
                <div className="tnum space-y-2 border-t border-[var(--c-border)] pt-3.5 text-base">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--c-fg)]">较 {changes.prevYear} 年招考变化</span>
                    {changes.planDelta != null && (
                      <span
                        className={
                          changes.planDelta > 0
                            ? 'font-semibold text-[var(--c-emerald)]'
                            : changes.planDelta < 0
                              ? 'font-semibold text-[var(--c-amber)]'
                              : 'text-[var(--c-muted-fg)]'
                        }
                      >
                        {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta} 人
                        {changes.planDeltaPct != null ? ` （${changes.planDeltaPct > 0 ? '+' : ''}${formatPercent(changes.planDeltaPct)}）` : ''}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 text-[var(--c-fg-sub)]">
                    {(changes.expandedMajors > 0 || changes.shrunkMajors > 0) && (
                      <p>普通计划扩招 {changes.expandedMajors} 专业 · 缩招 {changes.shrunkMajors} 专业</p>
                    )}
                    {changes.addedMajors.length > 0 && (
                      <p>新增 {changes.addedMajors.length} 个专业 · {changes.addedMajors.join('、')}</p>
                    )}
                    {changes.removedMajors.length > 0 && (
                      <p className="text-[var(--c-amber)]">停招 {changes.removedMajors.length} 个专业 · {changes.removedMajors.join('、')}</p>
                    )}
                    {changes.examChangedMajors > 0 && (
                      <p>{changes.examChangedMajors} 个专业调整了科目或教材</p>
                    )}
                  </div>
                </div>
              )}

              {entity.latestLine && (
                <div className="space-y-1.5 border-t border-[var(--c-border)] pt-2 text-base leading-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--c-warn-fg)]">{latestYear} {latestYear === 2026 && entity.scoreSourceUrl2026 ? '单科控制线' : '录取要求'}</span>
                    {entity.scoreSourceUrl2026 && (
                      <a
                        href={entity.scoreSourceUrl2026}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 shrink-0 items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                      >
                        {scoreSourceLabel(entity.scoreSourceUrl2026)} <ExternalLink size={15} aria-hidden />
                      </a>
                    )}
                  </div>
                  <p className="text-[var(--c-fg)]">{displayExamLine(entity.latestLine)}</p>
                  {entity.scoreMinRange2026 && (
                    <p className="tnum font-medium text-[var(--c-emerald)]">
                      已公布专业最低录取分　{formatRange(entity.scoreMinRange2026)} 分
                    </p>
                  )}
                </div>
              )}
            </div>
          </Panel>
        )}

        <Panel className="order-4" title="学校信息">
          <dl className="tnum divide-y divide-[var(--c-border)] text-base">
            <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
              <dt className="shrink-0 text-[var(--c-muted-fg)]">招生年份</dt>
              <dd>{entity.firstYear ?? '—'}—{entity.lastYear ?? '—'} 年 · 共 {entity.years.length} 年</dd>
            </div>
            {entity.authority && (
              <div className="flex items-start justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--c-muted-fg)]">主管部门</dt>
                <dd>{entity.authority}</dd>
              </div>
            )}
            {entity.aliases.length > 0 && (
              <div className="flex items-start justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--c-muted-fg)]">曾用名</dt>
                <dd className="text-right">{entity.aliases.join('、')}</dd>
              </div>
            )}
            {(profile?.address || entity.address) && (
              <div className="flex items-start justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--c-muted-fg)]">学校地址</dt>
                <dd className="text-right">{profile?.address || entity.address}</dd>
              </div>
            )}
            {recent && <>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--c-muted-fg)]">学费参考</dt>
                <dd className="text-right font-medium text-[var(--c-fg)]">{tuitionBrief}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-[var(--c-muted-fg)]">住宿标准</dt>
                <dd className="text-right font-medium text-[var(--c-fg)]">{profile?.dormSummary ?? entity.dormSummary ?? '简章未单列'}</dd>
              </div>
              {profile?.applicationFee && (
                <div className="space-y-1 py-2.5">
                  <dt className="shrink-0 text-[var(--c-muted-fg)]">报名考试费</dt>
                  <dd className="leading-5 text-[var(--c-fg-sub)]">{profile.applicationFee}</dd>
                </div>
              )}
            </>}
            <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
              <dt className="shrink-0 text-[var(--c-muted-fg)]">参考来源数</dt>
              <dd className="font-medium text-[var(--c-fg)]">{profile?.sources.length ?? entity.sourcesCount ?? 0} 条</dd>
            </div>
          </dl>
        </Panel>
      </aside>
    </div>
  );
}
