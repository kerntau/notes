'use client';

import { useMemo, useState } from 'react';
import { SelectField } from '@/components/ui/select';
import Link from 'next/link';
import { FilterOptions } from '@/components/ui/filter-options';
import { ChevronRight } from '@/components/ui/icons';
import { CHART_COLORS, formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { SimpleChart } from '@/components/ui/simple-chart';
import type { AnnualRow } from '@/lib/zsb/data';

export type HomeTrendPoint = Pick<AnnualRow, 'year' | 'planTotal' | 'applicantsTotal' | 'planRegularPublic' | 'planRegularPrivate' | 'publicSharePct'>;

type HomeChart = 'scale' | 'split';

const indicators = {
  scale: [
    { title: '招生总计划', key: 'planTotal', color: CHART_COLORS.plan },
    { title: '报名总人数', key: 'applicantsTotal', color: CHART_COLORS.applicants },
  ],
  split: [
    { title: '公办普通计划', key: 'planRegularPublic', color: CHART_COLORS.public },
    { title: '民办普通计划', key: 'planRegularPrivate', color: CHART_COLORS.privateLine },
  ],
} as const;

/** 总计划与报名采用全省统计，公民办拆分限普通考生。 */
export function HomeTrends({ rows, tab, year, onChange }: {
  rows: HomeTrendPoint[];
  tab: HomeChart;
  year: number;
  onChange: (chart: HomeChart, year: number) => void;
}) {
  const fields = indicators[tab];
  const [previewYear, setPreviewYear] = useState<number | null>(null);
  const { comparable, years, series } = useMemo(() => {
    // 只裁掉缺项的开头，年份之间的缺失值仍保留断点。
    const first = rows.findIndex((row) => fields.every((field) => row[field.key] != null));
    const comparable = first < 0 ? rows : rows.slice(first);
    return {
      comparable,
      years: comparable.map((row) => row.year),
      series: fields.map(({ key, title, color }) => ({ name: title, data: comparable.map((row) => row[key]), color })),
    };
  }, [fields, rows]);
  const selected = comparable.find((item) => item.year === year) ?? comparable.at(-1);
  if (!selected) return null;
  const current = comparable.find((item) => item.year === previewYear) ?? selected;
  const prev = rows.find((row) => row.year === current.year - 1);
  const query = new URLSearchParams();
  if (tab !== 'scale') query.set('chart', tab);
  if (selected.year !== years.at(-1)) query.set('year', String(selected.year));
  const changeYear = (next: number) => onChange(tab, next);

  return (
    <section className="home-trends">
      <div className="home-heading">
        <h2>全省招考概览</h2>
        <Link prefetch={false} href={query.size ? '/trends/?' + query : '/trends/'} className="home-more">历年趋势<ChevronRight /></Link>
      </div>
      <div className="trend-controls">
        <SelectField label="概览年份" isLabelHidden variant="ghost" size="sm" value={String(current.year)}
          options={years.slice().reverse().map((value) => ({ value: String(value), label: value + ' 年' }))}
          onChange={(value) => changeYear(Number(value))} />
        <FilterOptions<'scale' | 'split'> label="招生趋势指标" size="sm" value={tab} onChange={(next) => {
            const available = indicators[next].every((field) => selected[field.key] != null);
            onChange(next, available ? selected.year : years[years.length - 1]);
          }}
          options={[{ value: 'scale', label: '计划与报名' }, { value: 'split', label: '公办与民办' }]} />
      </div>
      <dl className="home-data tnum" aria-live={previewYear == null ? 'polite' : 'off'}>
        {fields.map(({ title, key, color }) => {
          const now = current[key];
          const before = prev?.[key];
          const delta = now != null && before != null ? now - before : null;
          return (
            <div key={key}>
              <dt><i style={{ backgroundColor: color }} />{title}</dt>
              <dd>{formatNumber(now)}<span>人</span></dd>
              <dd className="home-delta">{delta == null ? '上年数据未公布' : delta === 0 ? '与上年持平' :
                '较上年' + (delta > 0 ? '增加 ' : '减少 ') + formatNumber(Math.abs(delta)) + ' 人'}</dd>
            </div>
          );
        })}
      </dl>
      <SimpleChart height={216} showLegend={false} xData={years} series={series}
        activeYear={selected.year} onYearSelect={changeYear} onYearPreview={setPreviewYear} />
      {tab === 'split' && <p className="text-caption text-muted-foreground">公办院校占普通招生计划的 {formatPercent(current.publicSharePct)}。</p>}
    </section>
  );
}
