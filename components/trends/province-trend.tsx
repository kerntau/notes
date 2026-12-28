import { useMemo, useRef } from 'react';
import Link from 'next/link';
import { RichLine } from '@/components/ui/rich-text';
import { AnnualHeading } from './annual-heading';
import { ArrowRight } from '@/components/ui/icons';
import { FilterOptions } from '@/components/ui/filter-options';
import { SimpleChart, type SeriesInput } from '@/components/ui/simple-chart';
import { Details } from '@/components/ui/details';
import type { AnnualRow } from '@/lib/zsb/data';
import { CHART_COLORS, formatNumber as fmt, formatPercent as pct, percentOf } from '@/lib/zsb/metrics';

const indicators = [
  { value: 'scale', label: '计划与报名' },
  { value: 'split', label: '公办与民办' },
  { value: 'rate', label: '报考竞争' },
  { value: 'supp', label: '补录走势' },
] as const;

type Indicator = typeof indicators[number]['value'];
const regularRate = (r: AnnualRow) => percentOf(r.planRegular, r.applicantsRegular);
const actualRate = (r: AnnualRow) => percentOf(r.admittedTotal, r.applicantsTotal);
const supplementRate = (r: AnnualRow) => percentOf(r.suppPlan, r.suppApplicants);

function annualMetrics(row: AnnualRow, tab: Indicator) {
  return {
    scale: [
      ['总计划', fmt(row.planTotal)], ['报名总人数', fmt(row.applicantsTotal)],
      ['普通计划', fmt(row.planRegular)], ['普通报名', fmt(row.applicantsRegular)],
    ],
    split: [
      ['公办普通', fmt(row.planRegularPublic)], ['民办普通', fmt(row.planRegularPrivate)],
      ['公办占比', pct(row.publicSharePct)], ['公办院校', row.publicSchools == null ? '—' : fmt(row.publicSchools) + ' 所'],
    ],
    rate: [
      ['普通计划', fmt(row.planRegular)], ['普通报名', fmt(row.applicantsRegular)],
      ['计划报名比', pct(regularRate(row))], ['实际录取率', pct(actualRate(row))],
    ],
    supp: [
      ['补录计划', fmt(row.suppPlan)], ['补录报名', fmt(row.suppApplicants)],
      ['计划报名比', pct(supplementRate(row))],
    ],
  }[tab];
}

function hasData(row: AnnualRow, tab: Indicator) {
  if (tab === 'rate') return regularRate(row) != null || actualRate(row) != null;
  if (tab === 'supp') return row.suppPlan != null || row.suppApplicants != null;
  return true;
}

function provinceData(rows: AnnualRow[], tab: Indicator) {
  const start = rows.findIndex((row) => hasData(row, tab));
  const years = start > 0 ? rows.slice(start) : rows;
  const captions = {
    scale: '总计划含各类考生。院校统一分配的名额可能未列到具体专业。',
    split: '公办占比按分专业普通计划计算，民办含独立学院。早期年度按当年公布的分类统计。',
    rate: '计划报名比按普通考生计算。实际录取率按全体录取人数除以报名总人数计算，只有 2020—2022 年有第三方录取统计。',
    supp: '补录计划报名比按补录计划人数除以补录报名人数计算。不同专业的补录名额差异较大。',
  };
  const highlights = {
    scale: [
      ['2020', '统考扩招', '招生计划由上年的 12,290 人增至 35,590 人。'],
      ['2023', '报名人数达到峰值', '全省网报 98,155 人，随后连续三年回落。'],
      ['2026', '总计划继续增加', '较上年增加 1,393 人，报名总人数减少 8,106 人。'],
    ],
    split: [
      ['2021', '公办名额高点', '公办普通计划为 16,034 人，占当年普通计划的 42.0%。'],
      ['2025', '公办占比降至四分之一以下', '公办普通计划为 10,043 人，占比 22.9%。'],
      ['2026', '民办承担八成名额', '民办普通计划为 36,425 人，公办较 2021 年减少 45.7%。'],
    ],
    rate: [
      ['2021', '普通报名未单列', '当年有全体报名和录取人数，仅展示实际录取率。'],
      ['2022', '普通计划报名比偏低', '普通计划 39,204 人，对应普通报名 89,607 人。'],
      ['2026', '实际录取人数缺失', '目前只能比较计划与报名人数，不能据此估计个人录取概率。'],
    ],
    supp: [
      ['2022', '补录名额较少', '补录计划只有 18 人，共 6,518 人报名。'],
      ['2024', '补录规模回落', '补录计划由上年的 2,241 人降至 26 人。'],
      ['2026', '补录计划增加', '共有 4,925 个名额，报名人数超过一万。'],
    ],
  };
  const series: Record<Indicator, SeriesInput[]> = {
    scale: [
      { name: '总计划', data: years.map((r) => r.planTotal), color: CHART_COLORS.plan },
      { name: '报名总数', data: years.map((r) => r.applicantsTotal), color: CHART_COLORS.applicants },
      { name: '普通计划', data: years.map((r) => r.planRegular), color: CHART_COLORS.regular, dashed: true },
    ],
    split: [
      { name: '公办普通', data: years.map((r) => r.planRegularPublic), type: 'bar', stack: 's', color: CHART_COLORS.public },
      { name: '民办普通', data: years.map((r) => r.planRegularPrivate), type: 'bar', stack: 's', color: CHART_COLORS.private },
      { name: '公办占比', data: years.map((r) => r.publicSharePct), type: 'line', unit: '%', color: CHART_COLORS.applicants },
    ],
    rate: [
      { name: '普通计划报名比', data: years.map(regularRate), color: CHART_COLORS.plan, unit: '%' },
      { name: '全体实际录取率', data: years.map(actualRate), type: 'bar', color: CHART_COLORS.admitted, unit: '%' },
    ],
    supp: [
      { name: '补录计划', data: years.map((r) => r.suppPlan), type: 'bar', color: CHART_COLORS.plan },
      { name: '补录报名', data: years.map((r) => r.suppApplicants), type: 'bar', color: CHART_COLORS.applicants },
      { name: '计划报名比', data: years.map(supplementRate), type: 'line', unit: '%', color: CHART_COLORS.plan },
    ],
  };
  return { caption: captions[tab], highlights: highlights[tab], series: series[tab], years: years.map((r) => r.year) };
}

/** 专题切换同步影响摘要、图表和关键年份，缺失年份保留断点。 */
export function ProvinceTrend({ rows, value, onChange, narrow, selected, onSelectYear }: {
  rows: AnnualRow[];
  value: string;
  onChange: (value: string, year: number) => void;
  selected: AnnualRow;
  onSelectYear: (year: number) => void;
  narrow: boolean;
}) {
  const tab = indicators.find((item) => item.value === value)?.value ?? 'scale';
  const { caption, highlights, series, years } = useMemo(() => provinceData(rows, tab), [rows, tab]);
  const current = selected;
  const metrics = annualMetrics(current, tab);
  function chooseIndicator(value: Indicator) {
    onChange(value, selected.year);
  }
  const heading = useRef<HTMLDivElement>(null);
  function jumpToYear(year: number) {
    onSelectYear(year);
    heading.current?.scrollIntoView({ block: 'nearest' });
  }
  return (
    <section className="province-trend">
      <div className="trend-heading" ref={heading}>
        <AnnualHeading title="全省招生" years={rows.map((row) => row.year)} year={current.year} onSelect={onSelectYear} />
        <FilterOptions label="趋势指标" compactOnMobile size="sm" value={tab} onChange={chooseIndicator} options={indicators} />
      </div>
      <dl aria-live="polite" aria-label={current.year + ' 年招生指标'} className="data-band tnum">
        {metrics.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <div className="trend-story">
        <div className="min-w-0">
          <SimpleChart height={narrow ? 248 : 320} activeYear={current.year} onYearSelect={onSelectYear} unit={tab === 'rate' ? '%' : '人'}
            xData={years} series={series} range
            yearHref={tab === 'supp' ? undefined : (year) => `/eligible/?allMajors=1&tab=all&year=${year}&track=${tab === 'scale' ? 'all' : 'regular'}`} />
          <p>
            {!hasData(current, tab) && <strong>{current.year} 年未收录此项，图中显示 {years[0]}—{years.at(-1)} 年数据。</strong>}
            {caption}
            {current.year === 2026 && (tab === 'scale' || tab === 'rate') && '2026 年报名截至 3 月 13 日 12 时，不含技能免试考生。'}
          </p>
          <div className="trend-links">
            <Link prefetch={false} href={`/trends/?tab=policy2026&year=${current.year}`}>{current.year} 年报考规则<ArrowRight size={15} /></Link>
            {current.dataNote && (
              <Details inline trigger={<span className="text-sm text-primary">统计说明</span>}>
                <p><RichLine text={current.dataNote} /></p>
              </Details>
            )}
          </div>
        </div>
        <ol className="trend-highlights">
          {highlights.map(([year, title, note]) => (
            <li key={year}>
              <button type="button" aria-pressed={current.year === Number(year)} onClick={() => jumpToYear(Number(year))}>
                <time className="tnum">{year}</time>
                <span><strong>{title}</strong><span>{note}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function yearFacts(r: AnnualRow) {
  return [
    ['总计划', fmt(r.planTotal)], ['报名总人数', fmt(r.applicantsTotal)],
    ['普通计划', fmt(r.planRegular)], ['普通报名', fmt(r.applicantsRegular)],
    ['计划报名比', pct(regularRate(r))], ['实际录取', fmt(r.admittedTotal)], ['实际录取率', pct(actualRate(r))],
    ['公办普通', fmt(r.planRegularPublic)], ['民办普通', fmt(r.planRegularPrivate)],
    ['公办占比', pct(r.publicSharePct)], ['补录计划', fmt(r.suppPlan)],
    ['补录报名', fmt(r.suppApplicants)], ['补录计划报名比', pct(supplementRate(r))],
    ['招生院校', fmt(r.schoolsTotal)], ['公办院校', fmt(r.publicSchools)], ['民办院校', fmt(r.privateSchools)],
  ];
}

/** 历年数据在宽屏按列对照，手机逐年展开，不依赖横向拖动。 */
export function AnnualData({ rows, onPolicy, openYears, onExpand, selected }: {
  rows: AnnualRow[];
  onPolicy: (year: number) => void;
  openYears: number[];
  selected: number;
  onExpand: (year: number, open: boolean) => void;
}) {
  const recent = rows.slice().reverse();
  return (
    <section className="annual-records">
      <div className="trend-heading">
        <h2>历年招考数据</h2>
        <Link prefetch={false} className="read-year-policy" href="/trends/scores/">
          2026 分数线<ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <p>计划报名比只统计普通考生，实际录取率按第三方收录的全体录取与报名人数计算。人数单位为人，缺少数据用“—”表示。</p>
      <div className="annual-labels" aria-hidden>
        <span>年份</span>
        {yearFacts(recent[0]).slice(0, 7).map(([label]) => <span key={label}>{label}</span>)}
      </div>
      {recent.map((r) => {
        const facts = yearFacts(r);
        return (
          <div className="annual-item" key={r.year}>
            <Details inline isOpen={openYears.includes(r.year)} onOpenChange={(open) => onExpand(r.year, open)} trigger={
              <span className="annual-row tnum" data-active={selected === r.year}>
                <strong>{r.year}</strong>
                {facts.slice(0, 7).map(([label, value]) => (
                  <span key={label}><span className="sr-only">{label}</span>{value}</span>
                ))}
              </span>
            }>
              <dl className="year-facts tnum">
                {facts.slice(2).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
              {r.dataNote && <p className="year-note"><RichLine text={r.dataNote} /></p>}
              <Link prefetch={false} className="read-year-policy mr-6" href={`/eligible/?year=${r.year}&tab=all&allMajors=1&track=all`}>
                查当年招生清单<ArrowRight size={15} aria-hidden />
              </Link>
              <button type="button" className="read-year-policy" onClick={() => onPolicy(r.year)}>
                查看 {r.year} 年报考规则<ArrowRight size={15} aria-hidden />
              </button>
            </Details>
            <Link prefetch={false} className="annual-file" href={`/trends/${r.year}/`} aria-label={r.year + ' 年度档案，湖北专升本政策与招生计划'}>
              <span className="hidden sm:inline">年度</span>档案
            </Link>
          </div>
        );
      })}
    </section>
  );
}
