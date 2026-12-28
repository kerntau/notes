'use client';

import dynamic from 'next/dynamic';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PolicyArchive, PolicyReader } from './policy-reader';
import { AnnualData, ProvinceTrend } from './province-trend';
import { scoreDefaults } from './use-score-lines';
import './trends.css';
import Link from 'next/link';
import { FilterOptions } from '@/components/ui/filter-options';
import { LoadingRows } from '@/components/ui/loading-rows';
import { Panel } from '@/components/ui/panel';
import { StatusTag } from '@/components/ui/status-tag';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useMediaQuery } from '@/lib/use-media-query';
import {
  type AnnualRow,
  type SiteInsights,
  type TransitionRow,
} from '@/lib/zsb/data';
import { buildTrackHistorySeries } from '@/lib/zsb/analysis';
import { CHART_COLORS, formatNumber as fmt } from '@/lib/zsb/metrics';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { ErrorState } from '@/components/ui/feedback';
import { useZsbPrefs } from '@/lib/zsb/store';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { SearchField } from '@/components/ui/search-field';
import { Search } from '@/components/ui/icons';
import { SimpleChart } from '@/components/ui/simple-chart';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { SectionTabs } from '@/components/ui/section-tabs';

const ScoreExplorer = dynamic(() => import('./score-explorer').then((m) => m.ScoreExplorer), {
  loading: () => <LoadingRows rows={8} />,
});

/** 按主题浏览年度统计、分数线、报考规则与院校变迁。 */
export function TrendExplorer({
  rows,
  transitions,
  insights,
}: {
  rows: AnnualRow[];
  transitions: TransitionRow[];
  insights: SiteInsights;
}) {
  const { ready: prefsReady, prefs } = useZsbPrefs();
  const { params, update, push } = useUrlParams({
    tab: 'charts', chart: 'scale', year: '', comparison: '', event: 'all', changeQuery: '', part: '',
    ...scoreDefaults,
  });
  const sectionTab = ['scores2026', 'policy2026', 'transitions', 'archive'].includes(params.tab) ? params.tab : 'charts';
  const juniorMajor = prefs.juniorMajor.trim();
  const trackTrendMode = params.comparison === 'cs' || params.comparison === 'mine'
    ? params.comparison : prefsReady && juniorMajor.length >= 2 ? 'mine' : 'cs';
  const { chart: chartTab, changeQuery } = params;
  const eventFilter = transitions.some((row) => row.event === params.event) ? params.event : 'all';
  const narrow = useMediaQuery('(max-width: 639px)');

  const { readySummary, track, trackLabel, scopeLabel, items, error, retry } = useEligibleSummary(sectionTab === 'charts' && trackTrendMode === 'mine');
  const latest = rows[rows.length - 1];
  const selected = rows.find((row) => String(row.year) === params.year) ?? latest;
  const yearParam = (year: number) => year === latest.year ? '' : String(year);
  const selectYear = (year: number) => update({ year: yearParam(year) });

  const [openYears, setOpenYears] = useState<number[]>([]);
  const returnToAnnual = useRef<number | null>(null);
  function readPolicy(year: number) {
    returnToAnnual.current = window.scrollY;
    push({ tab: 'policy2026', year: yearParam(year) });
  }

  // 先等待新分区完成挂载，再移动焦点，浏览器后退时找回已展开的年度记录。
  useLayoutEffect(() => {
    if (returnToAnnual.current == null) return;
    if (sectionTab === 'policy2026') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector<HTMLSelectElement>('.policy-mast select')?.focus({ preventScroll: true });
    } else if (sectionTab === 'charts') {
      const top = returnToAnnual.current;
      const frame = requestAnimationFrame(() => {
        window.scrollTo({ top, behavior: 'instant' });
        returnToAnnual.current = null;
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [sectionTab]);

  const myTrackSeries = useMemo(
    () => items.length ? buildTrackHistorySeries(items, rows, track) : [],
    [items, rows, track],
  );

  const searchedTransitions = useMemo(() => !changeQuery.trim() ? transitions : transitions.filter((row) =>
    fuzzyMatchFields([row.rawSchool, row.school, row.detail, String(row.year ?? '')], changeQuery)),
  [transitions, changeQuery]);
  const filteredTransitions = eventFilter === 'all' ? searchedTransitions : searchedTransitions.filter((t) => t.event === eventFilter);

  const eventCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of searchedTransitions) m[t.event] = (m[t.event] ?? 0) + 1;
    return m;
  }, [searchedTransitions]);

  const myLatestPoint = myTrackSeries[myTrackSeries.length - 1];

  return (
    <div className="trends-page min-w-0">
      <SectionTabs
        className="sticky top-[var(--header-h)] z-20 border-border bg-background/95 backdrop-blur-md"
        ariaLabel="政策与趋势分区"
        panelClassName="trends-content"
        activeKey={sectionTab}
        onChange={(tab) => {
          returnToAnnual.current = null;
          update({ tab });
        }}
        items={[
          { key: 'charts', label: '招生趋势', mobileLabel: '趋势' },
          { key: 'scores2026', label: '2026 分数线', mobileLabel: '分数' },
          { key: 'policy2026', label: '报考政策', mobileLabel: '政策' },
          { key: 'transitions', label: '院校变迁', mobileLabel: '变迁' },
          { key: 'archive', label: '历年文件', mobileLabel: '文件' },
        ]}
      >
      {sectionTab === 'charts' && (
        <div className="trend-chapters">
          <ProvinceTrend value={chartTab} rows={rows} narrow={narrow} selected={selected} onSelectYear={selectYear}
            onChange={(chart, year) => update({ chart, year: yearParam(year) })} />
          <Panel
            title={
              trackTrendMode === 'mine'
                ? juniorMajor.length >= 2 ? `${juniorMajor} · 历年${trackLabel}计划` : '我的专科'
                : '计算机类招生趋势'
            }
            extra={
              <div className="flex flex-wrap items-center gap-2">
                <FilterOptions<'cs' | 'mine'>
                  label="对比专业"
                  size="sm"
                  value={trackTrendMode}
                  onChange={(comparison) => update({ comparison })}
                  options={[
                    {
                      value: 'mine',
                      label: '我的专科',
                    },
                    { value: 'cs', label: '计算机类趋势' },
                  ]}
                />
              </div>
            }
          >
            {trackTrendMode === 'cs' ? (
              <div className="space-y-3">
                <p className="text-sm text-[var(--c-muted-fg)]">
                  涵盖计算机科学与技术、软件工程、网络工程、物联网、大数据、人工智能等相关专业。
                </p>
                <SimpleChart
                  height={narrow ? 225 : 250}
                  unit="人"
                  activeYear={selected.year} onYearSelect={selectYear}
                  yearHref={(year) => `/eligible/?year=${year}&track=regular&tab=all&allMajors=1&subject=cs`}
                  xData={insights.csTrend.map((c) => c.year)}
                  series={[
                    { name: '计算机类普通计划', data: insights.csTrend.map((c) => c.planRegular), type: 'bar', color: CHART_COLORS.plan },
                    { name: '占全省普通计划比', data: insights.csTrend.map((c) => c.sharePct), type: 'line', unit: '%', color: CHART_COLORS.public },
                  ]}
                />
              </div>
            ) : juniorMajor.length < 2 ? (
              <Alert
                status="info"
                title="尚未设置你的专科专业"
                description="选择专科专业后，就能看到可报院校与专业的历年计划。"
                endContent={
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" asChild><Link prefetch={false} href="/analysis/">择校分析</Link></Button>
                    <Button variant="secondary" size="sm" asChild><Link href="/eligible/#major-search">选择专科专业</Link></Button>
                  </div>
                }
              />
            ) : error ? (
              <ErrorState message={error} action={<Button onClick={retry} variant="outline" size="sm">重试</Button>} />
            ) : !readySummary ? (
              <LoadingRows rows={4} />
            ) : !items.length ? (
              <Alert status="info" title={`暂无「${juniorMajor}」匹配且已公布的${trackLabel}计划`}
                description="部分学校未按专业公布名额，请结合学校简章核实。"
                endContent={<Button variant="outline" size="sm" asChild><Link prefetch={false} href="/eligible/">切换类别</Link></Button>} />
            ) : (
              <div className="space-y-3">
                <div className="tnum flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--c-muted-fg)]">
                  <span>
                    按 2026 年「{scopeLabel}」及已公布名额筛选，回看同一批院校与专业。清单按所选年份的简章重新匹配。
                    {myLatestPoint ? ` · 2026 ${trackLabel}计划 ${fmt(myLatestPoint.totalPlan)} 人（公办 ${fmt(myLatestPoint.publicPlan)} · 民办 ${fmt(myLatestPoint.privatePlan)}）` : ''}
                  </span>
                  <Link href={`/analysis/?major=${encodeURIComponent(juniorMajor)}&track=${track}&tab=${prefs.scope}&year=2026`} className="inline-flex min-h-11 items-center font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                    查看择校分析
                  </Link>
                </div>
                <SimpleChart
                  height={narrow ? 225 : 250}
                  unit="人"
                  activeYear={selected.year} onYearSelect={selectYear}
                  yearHref={(year) => `/eligible/?year=${year}&major=${encodeURIComponent(juniorMajor)}&track=${track}&tab=${prefs.scope}`}
                  xData={myTrackSeries.map((r) => r.year)}
                  series={[
                    { name: '公办计划', data: myTrackSeries.map((r) => r.publicPlan), type: 'bar', stack: 'mine', color: CHART_COLORS.public },
                    { name: '民办计划', data: myTrackSeries.map((r) => r.privatePlan), type: 'bar', stack: 'mine', color: CHART_COLORS.private },
                    { name: `占全省${trackLabel}计划比`, data: myTrackSeries.map((r) => r.provinceSharePct), type: 'line', unit: '%', color: CHART_COLORS.applicants },
                  ]}
                />
              </div>
            )}
          </Panel>

          <AnnualData rows={rows} onPolicy={readPolicy} openYears={openYears} selected={selected.year}
            onExpand={(year, open) => {
              if (open) selectYear(year);
              setOpenYears((years) => open ? [...years, year] : years.filter((y) => y !== year));
            }} />
        </div>
      )}

      {sectionTab === 'scores2026' && insights.scores2026 && <ScoreExplorer data={insights.scores2026} params={params} update={update} />}

      {sectionTab === 'policy2026' && (
        <PolicyReader selected={selected} insights={insights} rows={rows} onSelectYear={selectYear}
          expanded={params.part} onExpand={(part) => update({ part })} />
      )}

      {sectionTab === 'transitions' && (
        <Panel
          flush
          title={`院校变迁 · ${filteredTransitions.length} 条`}
          extra={
            <div className="scroll-x-thin max-w-full">
              <FilterOptions
                label="院校变迁类型"
                compactOnMobile
                size="sm"
                value={eventFilter}
                onChange={(v) => update({ event: String(v) })}
                options={[
                  { value: 'all', label: `全部 (${searchedTransitions.length})` },
                  { value: '停招', label: `停招 (${eventCounts['停招'] ?? 0})` },
                  { value: '转设', label: `转设 (${eventCounts['转设'] ?? 0})` },
                  { value: '更名', label: `更名 (${eventCounts['更名'] ?? 0})` },
                  { value: '升格', label: `升格 (${eventCounts['升格'] ?? 0})` },
                  { value: '新增招生', label: `新增 (${eventCounts['新增招生'] ?? 0})` },
                ]}
              />
            </div>
          }
        >
          <SearchField label="查找院校变迁" isLabelHidden hasClear placeholder="校名、曾用名或年份"
            value={changeQuery} onChange={(value) => update({ changeQuery: value })} startIcon={<Search size={16} aria-hidden />}
            containerClassName="mb-3 max-w-md" />
          <ul className="divide-y divide-[var(--c-border)]">
            {filteredTransitions.length === 0 && <li className="flex flex-wrap items-center gap-2 py-6 text-sm text-muted-foreground">
              没有匹配的院校变迁记录
              <Button variant="outline" onClick={() => update({ event: 'all', changeQuery: '' })}>清除筛选</Button>
            </li>}
            {filteredTransitions.map((t) => (
              <li key={t.id} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-start sm:gap-3 sm:px-6">
                <div className="flex shrink-0 items-center gap-2.5 sm:w-[136px]">
                  <span className="tnum text-md font-bold text-[var(--c-fg)]">{t.year ?? '—'} 年</span>
                  <StatusTag
                    color={t.event === '停招' ? 'red' : t.event === '转设' || t.event === '更名' ? 'orange' : t.event === '新增招生' ? 'green' : 'blue'}
                    className="m-0 text-xs"
                  >
                    {t.detail.includes('待核') ? '待核实' : t.event}
                  </StatusTag>
                </div>
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {t.schoolId && (
                    <SchoolEmblem schoolId={t.schoolId} badge={t.schoolBadge} name={t.school} size="sm" className="mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-md font-bold text-[var(--c-fg)]">
                      {t.schoolId ? (
                        <Link prefetch={false} href={`/schools/${t.schoolId}/?tab=history`} className="inline-flex items-center transition-colors hover:text-[var(--c-accent)] pointer-coarse:-my-2 pointer-coarse:min-h-11">
                          {t.rawSchool}
                        </Link>
                      ) : t.rawSchool}
                    </p>
                    <p className="mt-1 text-pretty text-base leading-6 text-[var(--c-fg-sub)]">{t.detail}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {sectionTab === 'archive' && <PolicyArchive rows={rows} />}
      </SectionTabs>
    </div>
  );
}
