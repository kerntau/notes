'use client';

import { useMemo } from 'react';
import { Card, Progress, Tag, Tooltip } from 'antd';
import { AlertTriangle, Building2, ExternalLink, GraduationCap } from 'lucide-react';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { RichLine } from '@/components/ui/rich-text';

export function TabOverview({
  entity,
  profile,
  latestYear,
  unallocatedDiff,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  latestYear: number;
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
  const tips = profile?.sections.tips ?? [];
  const restrictions = profile?.sections.extraRestrictions ?? [];
  const overview = profile?.sections.overview ?? [];
  const disciplines = profile?.sections.disciplines ?? [];
  const highlights = profile?.highlights ?? entity.highlights ?? [];

  const tuitionBrief = entity.tuitionRange
    ? entity.tuitionRange[0] === entity.tuitionRange[1]
      ? `${entity.tuitionRange[0].toLocaleString('zh-CN')} 元/年`
      : `${entity.tuitionRange[0].toLocaleString('zh-CN')}–${entity.tuitionRange[1].toLocaleString('zh-CN')} 元/年`
    : entity.type === '公办' ? '约 4,000–5,850 元/年' : '按同专业普通本科标准';

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      {/* 左侧主阅读区（8 栏）：控制在最佳阅读行宽，去套娃灰框 */}
      <div className="min-w-0 space-y-5 lg:col-span-8">
        {/* 报考核心提示与避坑要点：极简细分割清单，不再每条包灰盒 */}
        {(tips.length > 0 || restrictions.length > 0) && (
          <Card
            title={
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--c-fg)]">
                <AlertTriangle size={15} className="text-[var(--c-amber)]" aria-hidden />
                报考核心提示与避坑要点
              </span>
            }
          >
            <div className="space-y-4">
              {tips.length > 0 && (
                <ol className="divide-y divide-[var(--c-border)]">
                  {tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-3 py-3 text-sm leading-6 text-[var(--c-fg-sub)] first:pt-0 last:pb-0">
                      <span className="tnum mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--c-amber-soft)] font-mono text-xs font-bold text-[var(--c-amber)]">
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <RichLine text={tip} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {restrictions.length > 0 && (
                <div className="border-t border-[var(--c-border)] pt-3.5 text-sm leading-6">
                  <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg)]">官方公告实务限制补充</p>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-6 text-[var(--c-fg-sub)]">
                    {restrictions.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* 院校定位、概况与学科布局：合并为单一编辑级文档卡片 */}
        {(profile?.tagline || overview.length > 0 || disciplines.length > 0) && (
          <Card
            title={
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--c-fg)]">
                <Building2 size={15} className="text-[var(--c-accent)]" aria-hidden />
                学校概况与学科布局
              </span>
            }
            extra={
              highlights.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {highlights.slice(0, 4).map((tag) => (
                    <Tag key={tag} className="m-0 text-xs">{tag}</Tag>
                  ))}
                </div>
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
                  <h3 className="text-xs font-semibold tracking-wide text-[var(--c-muted-fg)]">学校概况</h3>
                  <div className="space-y-2.5 text-sm leading-7 text-[var(--c-fg-sub)]">
                    {overview.map((p, i) => (
                      <p key={i}><RichLine text={p} /></p>
                    ))}
                  </div>
                </section>
              )}

              {disciplines.length > 0 && (
                <section className="space-y-2.5 border-t border-[var(--c-border)] pt-4">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--c-muted-fg)]">
                    <GraduationCap size={13} aria-hidden />
                    学科实力与专升本对应
                  </h3>
                  <div className="space-y-2.5 text-sm leading-7 text-[var(--c-fg-sub)]">
                    {disciplines.map((p, i) => (
                      <p key={i}><RichLine text={p} /></p>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* 右侧结构化数据侧栏（4 栏）：克制配色、整齐对齐 */}
      <aside className="min-w-0 space-y-5 lg:col-span-4">
        {(trackParts.sum > 0 || entity.latestLine || changes) && (
          <Card title={`${latestYear} 年计划结构与控线`}>
            <div className="space-y-4">
              {trackParts.sum > 0 && (
                <div className="space-y-3">
                  {trackParts.list.map((p) => {
                    const pct = Math.round((p.value / trackParts.sum) * 100);
                    return (
                      <div key={p.label} className="space-y-1">
                        <div className="tnum flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--c-fg-sub)]">{p.label}</span>
                          <span className="text-[var(--c-muted-fg)]">
                            <strong className="text-[var(--c-fg)]">{p.value.toLocaleString('zh-CN')}</strong> 人 · {pct}%
                          </span>
                        </div>
                        <Progress
                          percent={pct}
                          showInfo={false}
                          size={['100%', 5]}
                          strokeColor={p.stroke}
                          railColor="var(--c-surface)"
                          className="!m-0 !leading-none"
                        />
                      </div>
                    );
                  })}
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-xs leading-5 text-[var(--c-muted-fg)]">
                      注：含校级统筹未分专业单列计划 {unallocatedDiff} 人。
                    </p>
                  )}
                </div>
              )}

              {changes && (
                <div className="tnum space-y-2 border-t border-[var(--c-border)] pt-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--c-fg)]">较 {changes.prevYear} 年招考变化</span>
                    {changes.planDelta != null && (
                      <span
                        className={
                          changes.planDelta > 0
                            ? 'font-mono font-semibold text-[var(--c-emerald)]'
                            : changes.planDelta < 0
                              ? 'font-mono font-semibold text-[var(--c-amber)]'
                              : 'font-mono text-[var(--c-muted-fg)]'
                        }
                      >
                        {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta} 人
                        {changes.planDeltaPct != null ? ` (${changes.planDeltaPct > 0 ? `+${changes.planDeltaPct}%` : `${changes.planDeltaPct}%`})` : ''}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 text-[var(--c-fg-sub)]">
                    {(changes.expandedMajors > 0 || changes.shrunkMajors > 0) && (
                      <p>普通计划扩招 {changes.expandedMajors} 专业 · 缩招 {changes.shrunkMajors} 专业</p>
                    )}
                    {changes.addedMajors.length > 0 && (
                      <Tooltip title={changes.addedMajors.join('、')}>
                        <p className="cursor-help truncate">
                          新增 {changes.addedMajors.length} 专业：{changes.addedMajors.join('、')}
                        </p>
                      </Tooltip>
                    )}
                    {changes.removedMajors.length > 0 && (
                      <Tooltip title={changes.removedMajors.join('、')}>
                        <p className="cursor-help truncate text-[var(--c-amber)]">
                          停招 {changes.removedMajors.length} 专业：{changes.removedMajors.join('、')}
                        </p>
                      </Tooltip>
                    )}
                    {changes.examChangedMajors > 0 && (
                      <p>科目或教材调整：{changes.examChangedMajors} 个专业</p>
                    )}
                  </div>
                </div>
              )}

              {entity.latestLine && (
                <div className="space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-warn-bg)] px-3 py-2.5 text-xs leading-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--c-warn-fg)]">{latestYear} 单科最低控线</span>
                    {entity.scoreSourceUrl2026 && (
                      <a
                        href={entity.scoreSourceUrl2026}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                      >
                        原公告 <ExternalLink size={11} aria-hidden />
                      </a>
                    )}
                  </div>
                  <p className="text-[var(--c-fg)]">{entity.latestLine}</p>
                  {entity.scoreMinRange2026 && (
                    <p className="tnum font-medium text-[var(--c-emerald)]">
                      已公布专业最低录取分：{entity.scoreMinRange2026[0]}—{entity.scoreMinRange2026[1]} 分
                    </p>
                  )}
                </div>
              )}
            </div>
          </Card>
        )}

        <Card title="基础档案速览">
          <dl className="tnum divide-y divide-[var(--c-border)] text-xs">
            <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
              <dt className="text-[var(--c-muted-fg)]">办学性质</dt>
              <dd className="font-semibold text-[var(--c-fg)]">{entity.schoolCategory ?? entity.type ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--c-muted-fg)]">所在城市</dt>
              <dd className="font-medium text-[var(--c-fg)]">{entity.location ?? '湖北'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--c-muted-fg)]">学费参考</dt>
              <dd className="font-medium text-[var(--c-fg)]">{tuitionBrief}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--c-muted-fg)]">住宿标准</dt>
              <dd className="text-right font-medium text-[var(--c-fg)]">{profile?.dormSummary ?? '简章未单列'}</dd>
            </div>
            {profile?.applicationFee && (
              <div className="space-y-1 py-2.5">
                <dt className="text-[var(--c-muted-fg)]">报名考试费</dt>
                <dd className="leading-5 text-[var(--c-fg-sub)]">{profile.applicationFee}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
              <dt className="text-[var(--c-muted-fg)]">参考来源数</dt>
              <dd className="font-medium text-[var(--c-fg)]">{profile?.sources.length ?? entity.sourcesCount ?? 0} 条</dd>
            </div>
          </dl>
        </Card>
      </aside>
    </div>
  );
}
