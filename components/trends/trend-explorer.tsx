'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Chip } from '@heroui/react';
import { ExternalLink, FileText, GraduationCap, History, ShieldAlert, TrendingUp } from 'lucide-react';
import type { AnnualRow, SiteInsights, TransitionRow } from '@/lib/zsb/data';
import { SimpleChart } from '@/components/ui/simple-chart';
import { HeroTabs } from '@/components/ui/hero-controls';
import { SchoolEmblem } from '@/components/ui/domain-badges';

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

export function TrendExplorer({
  rows,
  transitions,
  insights,
}: {
  rows: AnnualRow[];
  transitions: TransitionRow[];
  insights: SiteInsights;
}) {
  const [sectionTab, setSectionTab] = useState('charts');
  const [chartTab, setChartTab] = useState('scale');
  const [eventFilter, setEventFilter] = useState('all');

  const latest = rows[rows.length - 1];
  const suppRows = useMemo(() => rows.filter((r) => r.year >= 2022), [rows]);
  const rateRows = useMemo(() => rows.filter((r) => r.year >= 2020), [rows]);

  const filteredTransitions = useMemo(
    () => (eventFilter === 'all' ? transitions : transitions.filter((t) => t.event === eventFilter)),
    [transitions, eventFilter],
  );

  const eventCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of transitions) m[t.event] = (m[t.event] ?? 0) + 1;
    return m;
  }, [transitions]);

  return (
    <div className="space-y-6">
      {/* 顶层 4 大专题导航 */}
      <div className="ui-surface flex flex-wrap items-center justify-between gap-3 rounded-lg p-3">
        <HeroTabs
          value={sectionTab}
          onChange={setSectionTab}
          ariaLabel="政策与趋势专题切换"
          items={[
            { value: 'charts', label: '招生与竞争走势' },
            { value: 'policy2026', label: '2026细则与2027研判' },
            { value: 'transitions', label: `院校变迁 (${transitions.length})` },
            { value: 'archive', label: '历年省厅文件 (11年)' },
          ]}
        />
        <span className="tnum text-xs text-[var(--c-muted-fg)]">
          统计窗口：2016—2026 年 · 数据更新至 2026-11
        </span>
      </div>

      {/* TAB 1: 招生与竞争走势（4 大核心图表 + 年度总表） */}
      {sectionTab === 'charts' && (
        <div className="space-y-6">
          <Card className="ui-surface rounded-lg p-5">
            <Card.Content className="space-y-4 p-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--c-fg)]">
                    <TrendingUp size={16} strokeWidth={1.9} className="text-[var(--c-accent)]" aria-hidden />
                    <span>湖北省普通专升本历年核心走势（2016—2026）</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
                    {chartTab === 'scale' && '计划总量由 2016 年 6,790 人增至 2026 年 52,043 人；网报人数 2023 年见顶 9.82 万后连续三年回落至 7.50 万'}
                    {chartTab === 'split' && '公办普通计划由 2021 年 16,034 人缩至 2026 年 8,704 人（-45.7%），公办占比跌至 19.3%，民办承担 80.7%'}
                    {chartTab === 'rate' && '总量计划/报名比虽回升至 65%—69%，但 2026 年公办普通仅 32.4%，民办达 86.1%，公民办高度分化'}
                    {chartTab === 'supp' && '2026 年首设双单科 30% 控制线后，首轮未完成计划大幅增加，普通补录计划跃升至 4,925 人（民办占九成）'}
                  </p>
                </div>

                <HeroTabs
                  value={chartTab}
                  onChange={setChartTab}
                  ariaLabel="切换走势图"
                  items={[
                    { value: 'scale', label: '计划 vs 报名' },
                    { value: 'split', label: '公办 vs 民办' },
                    { value: 'rate', label: '公民办录取率' },
                    { value: 'supp', label: '补录走势' },
                  ]}
                />
              </div>

              {chartTab === 'scale' && (
                <SimpleChart
                  height={340}
                  xData={rows.map((r) => r.year)}
                  series={[
                    { name: '招生总计划', data: rows.map((r) => r.planTotal), color: '#1652e0' },
                    { name: '报名总人数', data: rows.map((r) => r.applicantsTotal), color: '#059669' },
                    { name: '普通考生计划', data: rows.map((r) => r.planRegular), color: '#6366f1', dashed: true },
                  ]}
                />
              )}

              {chartTab === 'split' && (
                <SimpleChart
                  height={340}
                  unit="人"
                  rightUnit="%"
                  xData={rows.map((r) => r.year)}
                  series={[
                    { name: '公办普通计划', data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 's', color: '#047857' },
                    { name: '民办普通计划', data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 's', color: '#6366f1' },
                    { name: '公办占比', data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d97706' },
                  ]}
                />
              )}

              {chartTab === 'rate' && (
                <SimpleChart
                  height={340}
                  unit="%"
                  xData={rateRows.map((r) => r.year)}
                  series={[
                    { name: '民办参考录取率', data: rateRows.map((r) => r.admitRatePrivate), color: '#6366f1', unit: '%' },
                    { name: '整体参考录取率', data: rateRows.map((r) => r.admitRateOverall), color: '#1652e0', unit: '%' },
                    { name: '公办参考录取率', data: rateRows.map((r) => r.admitRatePublic), color: '#047857', unit: '%' },
                  ]}
                />
              )}

              {chartTab === 'supp' && (
                <SimpleChart
                  height={340}
                  unit="人"
                  rightUnit="%"
                  xData={suppRows.map((r) => r.year)}
                  series={[
                    { name: '补录计划数', data: suppRows.map((r) => r.suppPlan), type: 'bar', color: '#1652e0' },
                    { name: '补录报名人数', data: suppRows.map((r) => r.suppApplicants), type: 'bar', color: '#94a3b8' },
                    { name: '补录计划/报名比', data: suppRows.map((r) => r.suppRate), type: 'line', yAxisIndex: 1, unit: '%', color: '#d97706' },
                  ]}
                />
              )}
            </Card.Content>
          </Card>

          {/* 完整年度核心指标对照表 */}
          <div className="ui-surface overflow-x-auto rounded-lg">
            <div className="border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3">
              <h3 className="text-sm font-bold text-[var(--c-fg)]">2016—2026 年度核心指标一览表</h3>
            </div>
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--c-border)] text-[var(--c-muted-fg)]">
                  <th className="px-4 py-2.5 font-semibold">年份</th>
                  <th className="px-3 py-2.5 text-right font-semibold">院校(公/民)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">计划总数</th>
                  <th className="px-3 py-2.5 text-right font-semibold">公办普通</th>
                  <th className="px-3 py-2.5 text-right font-semibold">民办普通</th>
                  <th className="px-3 py-2.5 text-right font-semibold">公办占比</th>
                  <th className="px-3 py-2.5 text-right font-semibold">报名人数</th>
                  <th className="px-3 py-2.5 text-right font-semibold">公办/民办率</th>
                  <th className="px-3 py-2.5 text-right font-semibold">补录计划</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--c-border)] tnum">
                {rows.slice().reverse().map((r) => (
                  <tr key={r.year} className="hover:bg-[var(--c-bg)]/70">
                    <td className="px-4 py-2.5 font-bold text-[var(--c-fg)]">{r.year}</td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-fg-sub)]">
                      {fmt(r.schoolsTotal)}（{fmt(r.publicSchools)}/{fmt(r.privateSchools)}）
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[var(--c-fg)]">{fmt(r.planTotal)}</td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-emerald)]">{fmt(r.planRegularPublic)}</td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-violet)]">{fmt(r.planRegularPrivate)}</td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-fg-sub)]">
                      {r.publicSharePct != null ? `${r.publicSharePct}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-fg-sub)]">{fmt(r.applicantsTotal)}</td>
                    <td className="px-3 py-2.5 text-right">
                      {r.admitRatePublic != null || r.admitRatePrivate != null
                        ? `${r.admitRatePublic ?? '—'}% / ${r.admitRatePrivate ?? '—'}%`
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[var(--c-amber)]">{fmt(r.suppPlan)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 计算机类第一赛道十年走势 */}
          <Card className="ui-surface rounded-lg p-5">
            <Card.Content className="space-y-3 p-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--c-fg)]">第一大专业赛道：计算机类十年计划趋势</h3>
                <span className="text-xs text-[var(--c-muted-fg)]">涵盖计科、软件工程、网络工程、物联网、大数据、人工智能等专业</span>
              </div>
              <SimpleChart
                height={240}
                unit="人"
                rightUnit="%"
                xData={insights.csTrend.map((c) => c.year)}
                series={[
                  { name: '计算机类普通计划', data: insights.csTrend.map((c) => c.planRegular), type: 'bar', color: '#1652e0' },
                  { name: '占全省普通计划比', data: insights.csTrend.map((c) => c.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#059669' },
                ]}
              />
            </Card.Content>
          </Card>
        </div>
      )}

      {/* TAB 2: 2026 政策细则与 2027 备考研判 */}
      {sectionTab === 'policy2026' && (
        <div className="space-y-6">
          {/* 2027 六条实证研判 */}
          <section className="space-y-3">
            <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--c-fg)]">
              <GraduationCap size={16} strokeWidth={1.9} className="text-[var(--c-accent)]" aria-hidden />
              <span>对 2027 届考生的 6 条核心研判</span>
            </h2>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {insights.guidance2027.map((g) => (
                <article key={g.title} className="ui-surface rounded-lg p-5">
                  <span className="inline-block rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-accent)]">
                    {g.tag}
                  </span>
                  <h3 className="mt-2.5 text-base font-bold text-[var(--c-fg)]">{g.title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-[var(--c-fg-sub)]">{g.body}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 2026 现行官方政策全维度拆解 */}
          {latest?.policy && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--c-fg)]">
                  <ShieldAlert size={16} strokeWidth={1.9} className="text-[var(--c-amber)]" aria-hidden />
                  <span>2026 年现行招考政策细则（{latest.docNumber ?? '省教育厅通知'}）</span>
                </h2>
                {latest.docUrl && (
                  <a
                    href={latest.docUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--c-accent)] hover:underline"
                  >
                    查看省教育厅原文 <ExternalLink size={12} aria-hidden />
                  </a>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { title: '四类考生报考资格', text: latest.policy.eligibility },
                  { title: '四类计划分配与调剂规则', text: latest.policy.categories },
                  { title: '网上报名、审核与志愿更正', text: `${latest.regTime ?? ''}\n${latest.policy.review ?? ''}` },
                  { title: '考试科目、分值与禁设题型', text: `${latest.examTime ?? ''}\n${latest.examSubjects ?? ''}` },
                  { title: '双单科控线、录取顺序与补录', text: latest.policy.admission },
                  { title: '学制、毕业证、报名费与学费', text: `${latest.policy.durationYears ?? ''}\n${latest.policy.fee ?? ''}\n${latest.policy.tuitionAid ?? ''}` },
                ].filter((item) => item.text && item.text.trim()).map((item) => (
                  <article key={item.title} className="ui-surface rounded-lg p-5">
                    <h3 className="text-sm font-bold text-[var(--c-fg)]">{item.title}</h3>
                    <p className="mt-2 whitespace-pre-line text-xs leading-6 text-[var(--c-fg-sub)]">{item.text?.trim()}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 政策收紧 / 放宽重大节点 */}
          <section className="ui-surface rounded-lg p-5">
            <h2 className="text-base font-bold text-[var(--c-fg)]">2020—2026 关键制度变革节点</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {insights.policyNodes.map((n) => (
                <li key={n.year} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tnum font-mono text-sm font-bold text-[var(--c-fg)]">{n.year} 年</span>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={n.direction === '放宽' ? 'success' : n.direction === '收紧' ? 'warning' : 'accent'}
                    >
                      {n.direction}
                    </Chip>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[var(--c-fg)]">{n.title}</p>
                  <p className="mt-1 text-xs leading-5 text-[var(--c-muted-fg)]">{n.detail}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {/* TAB 3: 院校变迁大事记（39 条全纪录） */}
      {sectionTab === 'transitions' && (
        <div className="space-y-4">
          <div className="ui-surface flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <History size={16} strokeWidth={1.9} className="text-[var(--c-accent)]" aria-hidden />
              <span className="text-sm font-bold text-[var(--c-fg)]">2016—2026 湖北专升本院校变迁记录</span>
            </div>
            <HeroTabs
              value={eventFilter}
              onChange={setEventFilter}
              ariaLabel="按变迁类型筛选"
              items={[
                { value: 'all', label: `全部 (${transitions.length})` },
                { value: '停招', label: `停招 (${eventCounts['停招'] ?? 0})` },
                { value: '转设', label: `转设 (${eventCounts['转设'] ?? 0})` },
                { value: '更名', label: `更名 (${eventCounts['更名'] ?? 0})` },
                { value: '升格', label: `升格 (${eventCounts['升格'] ?? 0})` },
                { value: '新增招生', label: `新增 (${eventCounts['新增招生'] ?? 0})` },
              ]}
            />
          </div>

          <div className="ui-surface overflow-hidden rounded-lg">
            <ul className="divide-y divide-[var(--c-border)]">
              {filteredTransitions.map((t) => (
                <li key={t.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
                  <div className="flex shrink-0 items-center gap-3 sm:w-[130px]">
                    <span className="tnum font-mono text-sm font-bold text-[var(--c-fg)]">{t.year ?? '—'} 年</span>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={t.event === '停招' ? 'danger' : t.event === '转设' || t.event === '更名' ? 'warning' : t.event === '升格' ? 'accent' : 'success'}
                    >
                      {t.event}
                    </Chip>
                  </div>
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {t.schoolId && (
                      <SchoolEmblem schoolId={t.schoolId} badge={t.schoolBadge} name={t.school} size="sm" className="mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[var(--c-fg)]">
                        {t.schoolId ? (
                          <Link href={`/schools/${t.schoolId}`} className="hover:text-[var(--c-accent)] hover:underline">
                            {t.rawSchool}
                          </Link>
                        ) : t.rawSchool}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[var(--c-fg-sub)]">{t.detail}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: 历年省教育厅官方文件与要点全表 */}
      {sectionTab === 'archive' && (
        <div className="ui-surface overflow-hidden rounded-lg">
          <div className="flex items-center justify-between border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--c-fg)]">
              <FileText size={15} strokeWidth={1.85} className="text-[var(--c-accent)]" aria-hidden />
              <span>湖北省教育厅 2016—2026 年度通知与招考要点</span>
            </h2>
            <Chip size="sm" variant="soft" color="accent">{rows.length} 年完整档案</Chip>
          </div>

          <ul className="divide-y divide-[var(--c-border)]">
            {rows.slice().reverse().map((r) => (
              <li key={r.year} className="grid gap-4 px-4 py-4 md:grid-cols-[136px_minmax(0,1fr)]">
                <div className="space-y-1">
                  <p className="tnum text-lg font-bold text-[var(--c-fg)]">{r.year} 年</p>
                  <p className="tnum text-xs font-medium text-[var(--c-accent)]">计划 {fmt(r.planTotal)} 人</p>
                  <p className="tnum text-xs text-[var(--c-muted-fg)]">
                    {fmt(r.schoolsTotal)} 校（公{fmt(r.publicSchools)}/民{fmt(r.privateSchools)}）
                  </p>
                </div>
                <div className="min-w-0 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--c-fg)]">{r.docTitle ?? `${r.year} 年普通专升本通知`}</span>
                    {r.docNumber && <span className="rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--c-muted-fg)]">{r.docNumber}</span>}
                    {r.docDate && <span className="tnum text-[var(--c-muted-fg)]">{r.docDate}</span>}
                    {r.docUrl && (
                      <a href={r.docUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)] hover:underline">
                        原文 <ExternalLink size={11} aria-hidden />
                      </a>
                    )}
                  </div>
                  <div className="grid gap-x-6 gap-y-1 text-[var(--c-fg-sub)] sm:grid-cols-2">
                    <p><strong className="font-semibold text-[var(--c-fg)]">报名：</strong>{r.regTime ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">考试：</strong>{r.examTime ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">科目：</strong>{r.examSubjects ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">志愿：</strong>{r.volunteerRule ?? '—'}</p>
                  </div>
                  {r.policy && (
                    <details className="pt-0.5">
                      <summary className="text-xs font-medium text-[var(--c-accent)] hover:underline">
                        展开当年报考条件、录取规则与收费标准
                      </summary>
                      <div className="mt-2 space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 leading-5 text-[var(--c-fg-sub)]">
                        {r.policy.eligibility && <p><strong className="text-[var(--c-fg)]">报考条件：</strong>{r.policy.eligibility}</p>}
                        {r.policy.admission && <p><strong className="text-[var(--c-fg)]">录取规则：</strong>{r.policy.admission}</p>}
                        {r.policy.fee && <p><strong className="text-[var(--c-fg)]">报名费：</strong>{r.policy.fee}</p>}
                      </div>
                    </details>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
