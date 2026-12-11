'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, Card, Collapse, Input, Segmented, Skeleton, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExternalLink, Search } from 'lucide-react';
import {
  loadPlans,
  loadVocationalIndex,
  type AnnualRow,
  type PublishedMinScoreRow,
  type SchoolLineRow,
  type SiteInsights,
  type TransitionRow,
} from '@/lib/zsb/data';
import { buildTrackHistorySeries } from '@/lib/zsb/analysis';
import { POLICY_MARK_LINES, buildGuidanceMetrics, getRateTextClass } from '@/lib/zsb/metrics';
import { buildItems, type PlanRow } from '@/lib/zsb/query';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { useZsbPrefs } from '@/lib/zsb/store';
import type { VocationalIndex } from '@/lib/zsb/vocational';
import { SimpleChart } from '@/components/ui/simple-chart';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { SectionTabs } from '@/components/ui/section-tabs';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';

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
  const { ready: prefsReady, prefs } = useZsbPrefs();
  const [sectionTab, setSectionTab] = useState('charts');
  const [chartTab, setChartTab] = useState('scale');
  const [trackTrendMode, setTrackTrendMode] = useState<'cs' | 'mine'>('cs');
  const [eventFilter, setEventFilter] = useState('all');
  const [lineTypeFilter, setLineTypeFilter] = useState('all');
  const [lineQuery, setLineQuery] = useState('');

  const [plans26, setPlans26] = useState<PlanRow[] | null>(null);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const t = sp.get('tab');
    if (t && ['charts', 'scores2026', 'policy2026', 'transitions', 'archive'].includes(t)) {
      setSectionTab(t);
    }
  }, []);

  const juniorMajor = prefs.juniorMajor.trim();

  useEffect(() => {
    if (prefsReady && juniorMajor.length >= 2) {
      setTrackTrendMode('mine');
    }
  }, [prefsReady, juniorMajor]);

  useEffect(() => {
    if (trackTrendMode !== 'mine' || juniorMajor.length < 2 || plans26 !== null) return;
    let alive = true;
    setLoadingMine(true);
    Promise.all([loadPlans([2026]), loadVocationalIndex()])
      .then(([p26, idx]) => {
        if (!alive) return;
        setPlans26(p26);
        setVocIndex(idx);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadingMine(false);
      });
    return () => {
      alive = false;
    };
  }, [trackTrendMode, juniorMajor, plans26]);

  const latest = rows[rows.length - 1];
  const suppRows = useMemo(() => rows.filter((r) => r.year >= 2022), [rows]);
  const rateRows = useMemo(() => rows.filter((r) => r.year >= 2020), [rows]);
  const guidanceMetrics = useMemo(() => buildGuidanceMetrics(latest), [latest]);

  const myTrackSeries = useMemo(() => {
    if (!plans26 || juniorMajor.length < 2) return [];
    const items = buildItems(plans26, 2026, 'regular', juniorMajor, vocIndex).filter(
      (i) => i.match && i.match !== 'no',
    );
    return buildTrackHistorySeries(items, rows);
  }, [plans26, juniorMajor, vocIndex, rows]);

  const publishedMinScores = insights.scores2026?.publishedMinScores ?? [];
  const schoolLines = insights.scores2026?.schoolLines ?? [];
  const filteredSchoolLines = useMemo(() => {
    const q = lineQuery.trim();
    return schoolLines.filter((s) => {
      const cat = s.schoolCategory ?? (s.type === '公办' ? '公办' : '民办');
      if (lineTypeFilter !== 'all' && cat !== lineTypeFilter) return false;
      if (q && !fuzzyMatchFields([s.school, s.location, cat, s.singleCourseLine], q)) {
        return false;
      }
      return true;
    });
  }, [schoolLines, lineTypeFilter, lineQuery]);

  const filteredTransitions = useMemo(
    () => (eventFilter === 'all' ? transitions : transitions.filter((t) => t.event === eventFilter)),
    [transitions, eventFilter],
  );

  const eventCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of transitions) m[t.event] = (m[t.event] ?? 0) + 1;
    return m;
  }, [transitions]);

  const annualColumns: ColumnsType<AnnualRow> = [
    { title: '年份', dataIndex: 'year', key: 'year', fixed: 'left', width: 72, render: (y: number) => <strong className="tnum">{y}</strong> },
    {
      title: '院校(公/民)',
      key: 'schools',
      align: 'right',
      render: (_, r) => <span className="tnum">{fmt(r.schoolsTotal)}（{fmt(r.publicSchools)}/{fmt(r.privateSchools)}）</span>,
    },
    { title: '计划总数', dataIndex: 'planTotal', key: 'planTotal', align: 'right', render: (v) => <strong className="tnum">{fmt(v)}</strong> },
    { title: '公办普通', dataIndex: 'planRegularPublic', key: 'pub', align: 'right', render: (v) => <span className="tnum text-[var(--c-emerald)]">{fmt(v)}</span> },
    { title: '民办普通', dataIndex: 'planRegularPrivate', key: 'pri', align: 'right', render: (v) => <span className="tnum">{fmt(v)}</span> },
    { title: '公办占比', dataIndex: 'publicSharePct', key: 'share', align: 'right', render: (v) => <span className="tnum">{v != null ? `${v}%` : '—'}</span> },
    { title: '报名人数', dataIndex: 'applicantsTotal', key: 'app', align: 'right', render: (v) => <span className="tnum">{fmt(v)}</span> },
    {
      title: '公办/民办率',
      key: 'rate',
      align: 'right',
      render: (_, r) => (
        <span className="tnum">
          {r.admitRatePublic != null || r.admitRatePrivate != null ? `${r.admitRatePublic ?? '—'}% / ${r.admitRatePrivate ?? '—'}%` : '—'}
        </span>
      ),
    },
    { title: '补录计划', dataIndex: 'suppPlan', key: 'supp', align: 'right', render: (v) => <span className="tnum text-[var(--c-amber)]">{fmt(v)}</span> },
  ];

  const minScoreColumns: ColumnsType<PublishedMinScoreRow> = [
    {
      title: '本科专业',
      dataIndex: 'major',
      key: 'major',
      fixed: 'left',
      width: 236,
      render: (_, r) => (
        <div className="flex w-full min-w-0 items-center gap-1.5 sm:gap-2">
          <MajorCategoryBadge name={r.major} category={r.majorCategory} size="xs" />
          <Link
            href={`/majors/${r.majorId}`}
            title={r.major}
            className="min-w-0 truncate font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {r.major}
          </Link>
          {r.majorCategory && (
            <span className="hidden shrink-0 whitespace-nowrap text-xs text-[var(--c-muted-fg)] sm:inline">
              {r.majorCategory}
            </span>
          )}
        </div>
      ),
    },
    {
      title: '普通最低分',
      dataIndex: 'minScore',
      key: 'minScore',
      align: 'right',
      sorter: (a, b) => a.minScore - b.minScore,
      render: (_, r) => (
        <span className="tnum font-bold text-[var(--c-emerald)]">
          {r.minScore}{r.totalScore ? <span className="font-normal text-[var(--c-muted-fg)]">/{r.totalScore}</span> : null}
        </span>
      ),
    },
    { title: '同分末位英语', dataIndex: 'minEnglish', key: 'eng', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    { title: '对应专业课', dataIndex: 'minMajorCourse', key: 'maj', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    {
      title: '专项最低分',
      dataIndex: 'specialMinScore',
      key: 'spec',
      align: 'right',
      sorter: (a, b) => (a.specialMinScore ?? 0) - (b.specialMinScore ?? 0),
      render: (v) => <span className="tnum font-semibold text-[var(--c-amber)]">{v ?? '—'}</span>,
    },
    { title: '退役最低分', dataIndex: 'veteranMinScore', key: 'vet', align: 'right', render: (v) => <span className="tnum">{v ?? '—'}</span> },
    {
      title: '普通计划/报名',
      key: 'pa',
      align: 'right',
      render: (_, r) => <span className="tnum">{fmt(r.planRegular)} / {fmt(r.applicants)}</span>,
    },
    {
      title: '计划/报名比',
      dataIndex: 'planRatePct',
      key: 'rate',
      align: 'right',
      sorter: (a, b) => (a.planRatePct ?? 0) - (b.planRatePct ?? 0),
      render: (v) => <span className={cn('tnum font-semibold', getRateTextClass(v))}>{v != null ? `${v}%` : '—'}</span>,
    },
  ];

  const schoolLineColumns: ColumnsType<SchoolLineRow> = [
    {
      title: '招生高校',
      dataIndex: 'school',
      key: 'school',
      fixed: 'left',
      width: 224,
      render: (_, s) => (
        <Link
          href={`/schools/${s.schoolId}`}
          title={s.school}
          className="flex w-full min-w-0 items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:gap-2"
        >
          <SchoolEmblem schoolId={s.schoolId} badge={s.badge} name={s.school} type={s.type} size="xs" />
          <span className="min-w-0 truncate">{s.school}</span>
          {s.type && (
            <Tag color={s.type === '公办' ? 'green' : 'default'} className="m-0 hidden shrink-0 whitespace-nowrap text-xs sm:inline-block">
              {s.type}
            </Tag>
          )}
        </Link>
      ),
    },
    { title: '卷面总分', dataIndex: 'totalScoreText', key: 'total', width: 100, render: (v: string) => <span className="tnum text-xs text-[var(--c-fg-sub)]">{v}</span> },
    { title: '2026 单科最低控制线', dataIndex: 'singleCourseLine', key: 'line', render: (v: string) => <span className="text-xs text-[var(--c-fg)]">{v}</span> },
    {
      title: '总分录取线',
      key: 'minRange',
      align: 'right',
      width: 130,
      render: (_, s) =>
        s.minScoreRange ? (
          <Tag color="green" className="tnum m-0 text-xs font-semibold">
            {s.minScoreRange[0]}—{s.minScoreRange[1]} 分
          </Tag>
        ) : (
          <span className="text-xs text-[var(--c-muted-fg)]">仅单科线</span>
        ),
    },
    {
      title: '来源',
      key: 'src',
      align: 'right',
      width: 72,
      render: (_, s) =>
        s.sourceUrl ? (
          <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
            公告 <ExternalLink size={11} aria-hidden />
          </a>
        ) : '—',
    },
  ];

  const myLatestPoint = myTrackSeries[myTrackSeries.length - 1];

  return (
    <div className="space-y-5">
      <SectionTabs
        ariaLabel="政策与趋势分区"
        activeKey={sectionTab}
        onChange={setSectionTab}
        extra={
          <span className="tnum text-xs text-[var(--c-muted-fg)]">
            2016—2026 · 更新至 2026-11
          </span>
        }
        items={[
          { key: 'charts', label: '招生与竞争走势', mobileLabel: '招考走势' },
          { key: 'scores2026', label: '2026分数线与控线', mobileLabel: '分数控线' },
          { key: 'policy2026', label: '2026细则与2027研判', mobileLabel: '细则研判' },
          { key: 'transitions', label: '院校变迁', mobileLabel: '院校变迁', count: transitions.length },
          { key: 'archive', label: '历年省厅文件', mobileLabel: '省厅文件', count: 11 },
        ]}
      />

      {sectionTab === 'charts' && (
        <div className="space-y-5">
          <Card
            title="湖北省普通专升本历年核心走势（2016—2026）"
            extra={
              <div className="scroll-x-thin max-w-full">
                <Segmented
                  size="small"
                  value={chartTab}
                  onChange={(v) => setChartTab(String(v))}
                  options={[
                    { value: 'scale', label: '计划 vs 报名' },
                    { value: 'split', label: '公办 vs 民办' },
                    { value: 'rate', label: '公民办录取率' },
                    { value: 'supp', label: '补录走势' },
                  ]}
                />
              </div>
            }
          >
            <p className="mb-4 text-xs text-[var(--c-muted-fg)]">
              {chartTab === 'scale' && '计划总量由 2016 年 6,790 人增至 2026 年 52,043 人；网报人数 2023 年见顶 9.82 万后连续三年回落至 7.50 万（虚线标注关键制度变化年份）'}
              {chartTab === 'split' && '公办普通计划由 2021 年 16,034 人缩至 2026 年 8,704 人（-45.7%），公办占比跌至 19.3%，民办承担 80.7%'}
              {chartTab === 'rate' && '总量计划/报名比虽回升至 65%—69%，但 2026 年公办普通仅 32.4%，民办达 86.1%，公民办高度分化'}
              {chartTab === 'supp' && '2026 年首设双单科 30% 控制线后，首轮未完成计划大幅增加，普通补录计划跃升至 4,925 人（民办占九成）'}
            </p>

            {chartTab === 'scale' && (
              <SimpleChart
                height={340}
                markLines={POLICY_MARK_LINES}
                xData={rows.map((r) => r.year)}
                series={[
                  { name: '招生总计划', data: rows.map((r) => r.planTotal), color: '#1c5bd6' },
                  { name: '报名总人数', data: rows.map((r) => r.applicantsTotal), color: '#d46b17' },
                  { name: '普通考生计划', data: rows.map((r) => r.planRegular), color: '#0f8564', dashed: true },
                ]}
              />
            )}
            {chartTab === 'split' && (
              <SimpleChart
                height={340}
                unit="人"
                rightUnit="%"
                markLines={POLICY_MARK_LINES}
                xData={rows.map((r) => r.year)}
                series={[
                  { name: '公办普通计划', data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 's', color: '#0f8564' },
                  { name: '民办普通计划', data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 's', color: '#9fb3d1' },
                  { name: '公办占比', data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
                ]}
              />
            )}
            {chartTab === 'rate' && (
              <SimpleChart
                height={340}
                unit="%"
                markLines={POLICY_MARK_LINES}
                xData={rateRows.map((r) => r.year)}
                series={[
                  { name: '民办参考录取率', data: rateRows.map((r) => r.admitRatePrivate), color: '#94a3b8', unit: '%' },
                  { name: '整体参考录取率', data: rateRows.map((r) => r.admitRateOverall), color: '#1c5bd6', unit: '%' },
                  { name: '公办参考录取率', data: rateRows.map((r) => r.admitRatePublic), color: '#0f8564', unit: '%' },
                ]}
              />
            )}
            {chartTab === 'supp' && (
              <SimpleChart
                height={340}
                unit="人"
                rightUnit="%"
                markLines={POLICY_MARK_LINES}
                xData={suppRows.map((r) => r.year)}
                series={[
                  { name: '补录计划数', data: suppRows.map((r) => r.suppPlan), type: 'bar', color: '#1c5bd6' },
                  { name: '补录报名人数', data: suppRows.map((r) => r.suppApplicants), type: 'bar', color: '#cbd5e1' },
                  { name: '补录计划/报名比', data: suppRows.map((r) => r.suppRate), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
                ]}
              />
            )}
          </Card>

          <Card title="2016—2026 年度核心指标一览表" styles={{ body: { padding: 0 } }}>
            <Table<AnnualRow>
              rowKey="year"
              size="small"
              columns={annualColumns}
              dataSource={rows.slice().reverse()}
              pagination={false}
              scroll={{ x: 'max-content' }}
            />
          </Card>

          <Card
            title={
              trackTrendMode === 'mine' && juniorMajor.length >= 2
                ? `我的专科赛道历年趋势（${juniorMajor}）`
                : '第一大专业赛道：计算机类十年计划趋势'
            }
            extra={
              <div className="flex flex-wrap items-center gap-2">
                <Segmented<'cs' | 'mine'>
                  size="small"
                  value={trackTrendMode}
                  onChange={setTrackTrendMode}
                  options={[
                    {
                      value: 'mine',
                      label: juniorMajor.length >= 2 ? `我的专科（${juniorMajor}）` : '我的专科赛道',
                    },
                    { value: 'cs', label: '计算机类趋势' },
                  ]}
                />
              </div>
            }
          >
            {trackTrendMode === 'cs' ? (
              <div className="space-y-3">
                <p className="text-xs text-[var(--c-muted-fg)]">
                  涵盖计算机科学与技术、软件工程、网络工程、物联网、大数据、人工智能等热门专业，叠加政策节点标线
                </p>
                <SimpleChart
                  height={250}
                  unit="人"
                  rightUnit="%"
                  markLines={POLICY_MARK_LINES}
                  xData={insights.csTrend.map((c) => c.year)}
                  series={[
                    { name: '计算机类普通计划', data: insights.csTrend.map((c) => c.planRegular), type: 'bar', color: '#1c5bd6' },
                    { name: '占全省普通计划比', data: insights.csTrend.map((c) => c.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0f8564' },
                  ]}
                />
              </div>
            ) : juniorMajor.length < 2 ? (
              <Alert
                type="info"
                showIcon
                title="尚未设置你的专科专业"
                description="在「查可报」或「择校分析」选择你的专科专业后，这里会自动联动展示该专科对口升本赛道的历年公/民办计划演变。"
                action={
                  <div className="flex flex-wrap gap-2">
                    <Link href="/analysis"><Button type="primary" size="small">去择校分析选择</Button></Link>
                    <Link href="/eligible"><Button size="small">去查可报选择</Button></Link>
                  </div>
                }
              />
            ) : loadingMine ? (
              <Skeleton active paragraph={{ rows: 4 }} />
            ) : (
              <div className="space-y-3">
                <div className="tnum flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                  <span>
                    基于 2026 可报「院校 × 专业」对口组合历年序列汇总
                    {myLatestPoint ? ` · 2026 普通计划 ${fmt(myLatestPoint.totalPlan)} 人（公办 ${fmt(myLatestPoint.publicPlan)} · 民办 ${fmt(myLatestPoint.privatePlan)}）` : ''}
                  </span>
                  <Link href={`/analysis/?major=${encodeURIComponent(juniorMajor)}`} className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                    在「择校分析」查看完整诊断 →
                  </Link>
                </div>
                <SimpleChart
                  height={250}
                  unit="人"
                  rightUnit="%"
                  markLines={POLICY_MARK_LINES}
                  xData={myTrackSeries.map((r) => r.year)}
                  series={[
                    { name: '公办计划', data: myTrackSeries.map((r) => r.publicPlan), type: 'bar', stack: 'mine', color: '#0f8564' },
                    { name: '民办计划', data: myTrackSeries.map((r) => r.privatePlan), type: 'bar', stack: 'mine', color: '#9fb3d1' },
                    { name: '占全省普通计划比', data: myTrackSeries.map((r) => r.provinceSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
                  ]}
                />
              </div>
            )}
          </Card>
        </div>
      )}

      {sectionTab === 'scores2026' && (
        <div className="space-y-5">
          <Alert
            type="warning"
            showIcon
            title="2026 湖北专升本分数公布口径说明"
            description="2026 年全省 48 所招生高校均公布了「单科最低控制线」（英语 ≥ 30 分，专业课 ≥ 卷面 30%）；其中仅湖北师范大学公布了完整分专业总分录取线（15 个专业），其余 47 所高校拟录取名单均不含考生成绩、未公布分专业总分线。"
          />

          {publishedMinScores.length > 0 && (
            <Card
              styles={{ body: { padding: 0 } }}
              title={
                <div className="space-y-1 py-1">
                  <div>{`2026 已公布分专业录取分数线（湖北师范大学 · ${publishedMinScores.length} 个专业）`}</div>
                  <RateLegend className="font-normal" />
                </div>
              }
              extra={
                publishedMinScores[0]?.sourceUrl ? (
                  <a href={publishedMinScores[0].sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                    分数线公告来源 <ExternalLink size={12} aria-hidden />
                  </a>
                ) : undefined
              }
            >
              <Table<PublishedMinScoreRow>
                rowKey={(r) => `${r.schoolId}-${r.majorId}`}
                size="small"
                columns={minScoreColumns}
                dataSource={publishedMinScores}
                pagination={false}
                scroll={{ x: 'max-content' }}
              />
            </Card>
          )}

          <Card
            styles={{ body: { padding: 0 } }}
            title={`2026 全省 ${schoolLines.length} 所高校单科最低控制线速查（当前 ${filteredSchoolLines.length} 所）`}
            extra={
              <div className="flex flex-wrap items-center gap-2 py-2">
                <Segmented
                  size="small"
                  value={lineTypeFilter}
                  onChange={(v) => setLineTypeFilter(String(v))}
                  options={[
                    { value: 'all', label: `全部 (${schoolLines.length})` },
                    { value: '公办', label: `公办 (${schoolLines.filter((s) => (s.schoolCategory ?? s.type) === '公办').length})` },
                    { value: '民办', label: `民办 (${schoolLines.filter((s) => (s.schoolCategory ?? s.type) === '民办').length})` },
                    { value: '独立学院', label: `独立学院 (${schoolLines.filter((s) => s.schoolCategory === '独立学院').length})` },
                  ]}
                />
                <Input
                  size="small"
                  allowClear
                  prefix={<Search size={13} className="text-[var(--c-muted-fg)]" aria-hidden />}
                  placeholder="搜高校、城市或控线"
                  value={lineQuery}
                  onChange={(e) => setLineQuery(e.target.value)}
                  className="w-[180px]"
                />
              </div>
            }
          >
            <Table<SchoolLineRow>
              rowKey="schoolId"
              size="small"
              columns={schoolLineColumns}
              dataSource={filteredSchoolLines}
              pagination={false}
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </div>
      )}

      {sectionTab === 'policy2026' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {insights.guidance2027.map((g, idx) => {
              const metric = guidanceMetrics[g.tag];
              return (
                <Card key={g.title} size="small">
                  <div className="flex items-baseline justify-between gap-3 border-b border-[var(--c-border)] pb-2.5">
                    <span className="tnum text-xl font-bold text-[var(--c-accent)]">{metric?.value ?? g.tag}</span>
                    <span className="tnum text-xs text-[var(--c-muted-fg)]">
                      {String(idx + 1).padStart(2, '0')} / {metric?.unit ?? g.tag}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[var(--c-fg)]">{g.title}</h3>
                  <p className="mt-1.5 text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">{g.body}</p>
                </Card>
              );
            })}
          </div>

          {latest?.policy && (
            <Card
              title={`${latest.year} 现行官方规则（${latest.docNumber ?? '省教育厅通知'}）`}
              extra={
                latest.docUrl ? (
                  <a href={latest.docUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                    省教育厅原文 <ExternalLink size={12} aria-hidden />
                  </a>
                ) : undefined
              }
            >
              <div className="tnum mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { k: '志愿规则', v: '1 校 1 专业', sub: '未过审可更正 1 次' },
                  { k: '单科控线', v: '双科 ≥ 30%', sub: '英语 30 分 + 专业课 30%' },
                  { k: '题型约束', v: '无选择 / 判断', sub: '统考英语 + 校考专业课' },
                  { k: '报名费用', v: '80—130 元', sub: '按报考类别核收' },
                ].map((rule) => (
                  <div key={rule.k} className="rounded-md bg-[var(--c-bg)] px-4 py-3">
                    <p className="text-xs text-[var(--c-muted-fg)]">{rule.k}</p>
                    <p className="mt-1 text-base font-bold text-[var(--c-fg)]">{rule.v}</p>
                    <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">{rule.sub}</p>
                  </div>
                ))}
              </div>

              <Collapse
                defaultActiveKey={['0', '1']}
                items={[
                  { title: '四类考生报考资格', summary: '普通 · 专项 · 退役士兵 · 技能大赛免试', text: latest.policy.eligibility },
                  { title: '四类计划分配与调剂规则', summary: '专项未录可转普通 · 技能单列不调剂', text: latest.policy.categories },
                  { title: '网上报名、审核与志愿更正', summary: latest.regTime ?? 'zsb.e21.cn 统一网报', text: `${latest.regTime ?? ''}\n${latest.policy.review ?? ''}` },
                  { title: '考试科目、分值与禁设题型', summary: latest.examTime ?? '英语 100 分 + 专业课', text: `${latest.examTime ?? ''}\n${latest.examSubjects ?? ''}` },
                  { title: '双单科控线、录取顺序与补录', summary: '首轮未完成计划统一补录（按英语排序）', text: latest.policy.admission },
                  { title: '学制、毕业证、报名费与学费', summary: '全日制本科 2 年 · 标注专科起点', text: `${latest.policy.durationYears ?? ''}\n${latest.policy.fee ?? ''}\n${latest.policy.tuitionAid ?? ''}` },
                ].filter((item) => item.text && item.text.trim()).map((item, idx) => ({
                  key: String(idx),
                  label: (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[var(--c-fg)]">{item.title}</span>
                      <span className="hidden truncate text-xs text-[var(--c-muted-fg)] sm:inline">{item.summary}</span>
                    </div>
                  ),
                  children: <p className="whitespace-pre-line text-pretty text-xs leading-6 text-[var(--c-fg-sub)]">{item.text?.trim()}</p>,
                }))}
              />
            </Card>
          )}

          <Card title="2020—2026 关键制度变革节点">
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {insights.policyNodes.map((n) => (
                <li key={n.year} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tnum text-sm font-bold text-[var(--c-fg)]">{n.year} 年</span>
                    <Tag color={n.direction === '放宽' ? 'green' : n.direction === '收紧' ? 'orange' : 'blue'} className="m-0 text-xs">
                      {n.direction}
                    </Tag>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[var(--c-fg)]">{n.title}</p>
                  <p className="mt-1 text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">{n.detail}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      )}

      {sectionTab === 'transitions' && (
        <Card
          styles={{ body: { padding: 0 } }}
          title="2016—2026 湖北专升本院校变迁记录"
          extra={
            <div className="scroll-x-thin max-w-full">
              <Segmented
                size="small"
                value={eventFilter}
                onChange={(v) => setEventFilter(String(v))}
                options={[
                  { value: 'all', label: `全部 (${transitions.length})` },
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
          <ul className="divide-y divide-[var(--c-border)]">
            {filteredTransitions.map((t) => (
              <li key={t.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                <div className="flex shrink-0 items-center gap-2.5 sm:w-[136px]">
                  <span className="tnum text-sm font-bold text-[var(--c-fg)]">{t.year ?? '—'} 年</span>
                  <Tag
                    color={t.event === '停招' ? 'red' : t.event === '转设' || t.event === '更名' ? 'orange' : t.event === '新增招生' ? 'green' : 'blue'}
                    className="m-0 text-xs"
                  >
                    {t.event}
                  </Tag>
                </div>
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {t.schoolId && (
                    <SchoolEmblem schoolId={t.schoolId} badge={t.schoolBadge} name={t.school} size="sm" className="mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[var(--c-fg)]">
                      {t.schoolId ? (
                        <Link href={`/schools/${t.schoolId}`} className="transition-colors hover:text-[var(--c-accent)]">
                          {t.rawSchool}
                        </Link>
                      ) : t.rawSchool}
                    </p>
                    <p className="mt-1 text-pretty text-xs leading-5 text-[var(--c-fg-sub)]">{t.detail}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {sectionTab === 'archive' && (
        <Card
          styles={{ body: { padding: 0 } }}
          title="湖北省教育厅 2016—2026 年度通知与招考要点"
          extra={<Tag color="blue" className="tnum m-0">{rows.length} 年完整档案</Tag>}
        >
          <ul className="divide-y divide-[var(--c-border)]">
            {rows.slice().reverse().map((r) => (
              <li key={r.year} className="grid gap-4 px-5 py-4 md:grid-cols-[144px_minmax(0,1fr)]">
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
                    {r.docNumber && <Tag className="m-0 text-xs">{r.docNumber}</Tag>}
                    {r.docDate && <span className="tnum text-[var(--c-muted-fg)]">{r.docDate}</span>}
                    {r.docUrl && (
                      <a href={r.docUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                        原文 <ExternalLink size={11} aria-hidden />
                      </a>
                    )}
                  </div>
                  <div className="grid gap-x-6 gap-y-1.5 text-[var(--c-fg-sub)] sm:grid-cols-2">
                    <p><strong className="font-semibold text-[var(--c-fg)]">报名：</strong>{r.regTime ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">考试：</strong>{r.examTime ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">科目：</strong>{r.examSubjects ?? '—'}</p>
                    <p><strong className="font-semibold text-[var(--c-fg)]">志愿：</strong>{r.volunteerRule ?? '—'}</p>
                  </div>
                  {r.policy && (
                    <Collapse
                      ghost
                      size="small"
                      className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
                      items={[
                        {
                          key: 'pol',
                          label: <span className="text-xs font-medium text-[var(--c-accent)]">展开当年报考条件、录取规则与收费标准</span>,
                          children: (
                            <div className="space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 leading-5 text-[var(--c-fg-sub)]">
                              {r.policy.eligibility && <p><strong className="text-[var(--c-fg)]">报考条件：</strong>{r.policy.eligibility}</p>}
                              {r.policy.admission && <p><strong className="text-[var(--c-fg)]">录取规则：</strong>{r.policy.admission}</p>}
                              {r.policy.fee && <p><strong className="text-[var(--c-fg)]">报名费：</strong>{r.policy.fee}</p>}
                            </div>
                          ),
                        },
                      ]}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
