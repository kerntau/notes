'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { chartChange, chartInk, chartLayout, chartTimeline, type ChartMarkLine, type SeriesInput } from './chart-options';
import { ChartPlot } from './chart-plot';
import { ArrowRight, ChevronDown } from './icons';
import './simple-chart.css';

export type { ChartMarkLine, SeriesInput } from './chart-options';

type Props = {
  xData: (string | number)[];
  series: SeriesInput[];
  height?: number;
  unit?: string;
  markLines?: ChartMarkLine[];
  showYoY?: boolean;
  showLegend?: boolean;
  activeYear?: number;
  onYearSelect?: (year: number) => void;
  onYearPreview?: (year: number | null) => void;
  yearHref?: (year: number) => string;
  range?: boolean;
};

const ranges = [0, 5, 3];
const emptyMarks: ChartMarkLine[] = [];
const format = (value: number | null, unit: string) =>
  value == null ? '—' : unit === '%' ? formatPercent(value) : formatNumber(value) + ' ' + unit;

/** 无需滑动或悬停也能查阅每个年份的数值。 */
function ChartValues({ years, series, unit, yearHref }: {
  years: (string | number)[];
  series: SeriesInput[];
  unit: string;
  yearHref?: (year: number) => string;
}) {
  return (
    <table className="w-full table-fixed text-right text-caption">
      <caption className="sr-only">各年{series.map(({ name }) => name).join('、')}，横线表示无数据</caption>
      <thead><tr>
        <th className="w-14 text-left">年份</th>
        {series.map(({ name, unit: suffix }) => <th key={name}>{name}{(suffix ?? unit) === '人' && '（人）'}</th>)}
      </tr></thead>
      <tbody>
        {years.map((year, i) => (
          <tr key={year}>
            <th scope="row" className="text-left">
              {yearHref && series.some((item) => item.data[i] != null)
                ? <Link prefetch={false} className="inline-flex min-h-11 min-w-11 items-center text-primary" href={yearHref(Number(year))} aria-label={year + ' 年招生清单'}>{year}</Link>
                : year}
            </th>
            {series.map(({ name, data, unit: suffix }) => (
              <td key={name}>{(suffix ?? unit) === '%' ? formatPercent(data[i]) : formatNumber(data[i])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 同一坐标系只显示同单位的数据。点选、键盘和触摸共用年份定位，读数不遮挡绘图区。 */
export function SimpleChart(props: Props) {
  const identity = props.series.map((item) => item.name).join('|') + ':' + props.xData.join(',');
  return <InteractiveChart key={identity} {...props} />;
}

function InteractiveChart({
  xData: categories, series: input, height = 280, unit = '人', markLines = emptyMarks, showYoY = true,
  showLegend = true, activeYear, onYearSelect, onYearPreview, yearHref, range,
}: Props) {
  const timeline = useMemo(() => chartTimeline({ xData: categories, series: input }), [categories, input]);
  const [windowSize, setSpan] = useState(0);
  const span = activeYear && windowSize && activeYear < Number(timeline.xData.at(-windowSize)) ? 0 : windowSize;
  const [hidden, setHidden] = useState<string[]>([]);
  const [point, setPoint] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [width, setWidth] = useState(460);
  const [dimension, setDimension] = useState(unit);
  const units = [...new Set(input.map((item) => item.unit ?? unit))];
  const currentUnit = units.includes(dimension) ? dimension : units[0] ?? unit;
  const plotRef = useRef<HTMLDivElement>(null);
  const offset = Math.max(0, span ? timeline.xData.length - span : 0);
  const { years, series } = useMemo(() => ({
    years: timeline.xData.slice(offset),
    series: timeline.series.map((item, index) => ({
      ...item, color: chartInk(item, index), data: item.data.slice(offset), unit: item.unit ?? unit,
    })).filter((item) => item.unit === currentUnit),
  }), [timeline, currentUnit, unit, offset]);
  const visible = useMemo(() => series.filter((item) => !hidden.includes(item.name)), [series, hidden]);
  const selected = years.findIndex((year) => Number(year) === (activeYear ?? picked));
  const index = point ?? (selected >= 0 ? selected : years.length - 1);
  const year = Number(years[index]);
  const legend = showLegend && series.length > 0;
  const plotHeight = Math.max(155, height - (legend ? 46 : 0));
  const frame = useMemo(() => chartLayout({
    xData: years, series: visible, unit: currentUnit, width, height: plotHeight, marks: markLines,
  }), [years, visible, currentUnit, width, plotHeight, markLines]);
  const hasRange = range && timeline.xData.length > 3;
  const spans = ranges.filter((value) => value < timeline.xData.length);
  const hasData = visible.some((item) => item.data.some((value) => value != null));

  useLayoutEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const measure = () => {
      if (plot.clientWidth > 0) setWidth(plot.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!onYearPreview) return;
    onYearPreview(point == null || !Number.isInteger(year) ? null : year);
  }, [onYearPreview, point, year]);

  const inspecting = point != null;
  useEffect(() => {
    if (!inspecting) return;
    function dismiss(event: PointerEvent) {
      if (!plotRef.current?.contains(event.target as Node)) setPoint(null);
    }
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [inspecting]);

  function choose(next: number, commit: boolean) {
    const position = Math.max(0, Math.min(next, years.length - 1));
    if (point !== position) setPoint(position);
    if (!commit) return;
    const value = Number(years[position]);
    if (!Number.isInteger(value) || !categories.some((category) => Number(category) === value)) return;
    if (!onYearSelect) setPicked(value);
    else if (value !== activeYear) onYearSelect(value);
  }

  function inspect(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType !== 'mouse' && event.type === 'pointermove' && !event.buttons)) return;
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const position = Math.round((offset - frame.start) / frame.step);
    choose(position, event.type === 'pointerup' && event.button === 0);
  }

  function toggle(name: string) {
    setPoint(null);
    setHidden((prev) => {
      const next = prev.includes(name) ? prev.filter((entry) => entry !== name) : [...prev, name];
      return series.every((item) => next.includes(item.name)) ? [] : next;
    });
  }

  function chooseSpan(value: number) {
    setSpan(value);
    setPoint(null);
    if (value && activeYear && activeYear < Number(timeline.xData.at(-value))) onYearSelect?.(Number(timeline.xData.at(-1)));
  }

  const note = markLines.find((mark) => Number(mark.x) === year)?.label.replace(/^\d{4}\s*/, '');
  const readings = visible.map(({ name, data, color }) => {
    const previous = timeline.series.find((entry) => entry.name === name)?.data[offset + index - 1] ?? null;
    const change = showYoY && year === Number(timeline.xData[offset + index - 1]) + 1
      ? chartChange(data[index], previous, currentUnit) : null;
    return { name, color, change, value: data[index] == null ? '未公布' : format(data[index], currentUnit) };
  });
  const dataTable = <ChartValues years={years} series={series} unit={currentUnit} yearHref={yearHref} />;
  const selectedYear = activeYear ?? Number(years[selected < 0 ? years.length - 1 : selected]);
  const canVisit = Number.isInteger(selectedYear) && categories.some((category) => Number(category) === selectedYear);

  return (
    <div className="series-chart tnum">
      {(hasRange || units.length > 1) && (
        <div className="chart-switches">
          {units.length > 1 && (
            <div role="group" aria-label="图表单位">
              {units.map((value) => {
                const group = input.filter((item) => (item.unit ?? unit) === value);
                return <button key={value} type="button" aria-pressed={value === currentUnit}
                  onClick={() => { setPoint(null); setHidden([]); setDimension(value); }}>
                  {value === '人' ? '人数' : group.length === 1 ? group[0].name : '百分比'}
                </button>;
              })}
            </div>
          )}
          {hasRange && (
            <div role="group" aria-label="图表年份范围" className={units.length > 1 ? 'chart-periods' : undefined}>
              {spans.map((value) => (
                <button type="button" key={value} aria-pressed={value === span}
                  onClick={() => chooseSpan(value)}>{value ? `近 ${value} 年` : '全部年份'}</button>
              ))}
              {units.length > 1 && (
                <span className="chart-period">
                  {span ? `近 ${span} 年` : '全部年份'}<ChevronDown size={14} aria-hidden />
                  <select value={span} aria-label="图表年份范围" onChange={(event) => chooseSpan(Number(event.target.value))}>
                    {spans.map((value) => <option key={value} value={value}>{value ? `近 ${value} 年` : '全部年份'}</option>)}
                  </select>
                </span>
              )}
            </div>
          )}
        </div>
      )}
      {legend && (
        <div className="chart-legend" role="group" aria-label="显示数据系列">
          {series.map((item) => (
            <button key={item.name} type="button" disabled={series.length === 1} aria-pressed={!hidden.includes(item.name)}
              onClick={() => toggle(item.name)}>
              <i aria-hidden data-line={item.type === 'bar' ? 'bar' : item.dashed ? 'dashed' : 'solid'} style={{ color: item.color }} />
              {item.name}
            </button>
          ))}
        </div>
      )}
      <div
        ref={plotRef}
        className="chart-plot"
        style={{ height: plotHeight }}
        role="group"
        aria-roledescription="趋势图"
        aria-label={`${years[0] ?? ''} 至 ${years.at(-1) ?? ''} 年，${visible.map((item) => item.name).join('、')}。按左右方向键逐年查看`}
        tabIndex={hasData ? 0 : -1}
        onPointerDown={inspect}
        onPointerMove={inspect}
        onPointerUp={inspect}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setPoint(null); }}
        onPointerCancel={() => setPoint(null)}
        onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) choose(index, false); }}
        onBlur={() => setPoint(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') choose(index - 1, true);
          else if (event.key === 'ArrowRight') choose(index + 1, true);
          else if (event.key === 'Home') choose(0, true);
          else if (event.key === 'End') choose(years.length - 1, true);
          else if (event.key === 'Escape' && inspecting) {
            setPoint(null);
            event.stopPropagation();
          } else return;
          event.preventDefault();
        }}
      >
        {hasData ? <ChartPlot frame={frame} years={years} width={width} height={plotHeight} index={index} inspecting={inspecting} />
          : <p className="grid h-full place-items-center text-sm text-muted-foreground">所选年份暂无该指标数据</p>}
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {inspecting && year + ' 年，' + readings.map(({ name, value, change }) => name + value + (change ? '，同比' + change : '')).join('，')}
      </span>
      {!onYearPreview && inspecting && (
        <div className="chart-inspector" role="tooltip">
          <div>
            <strong>{year} 年</strong>
            {note && <span className="chart-note">{note}</span>}
            {readings.some((reading) => reading.change) && <span>较上年</span>}
          </div>
          {readings.map(({ name, color, value, change }) => (
            <div key={name}>
              <span><i style={{ backgroundColor: color }} />{name}</span>
              <b>{value}</b>
              {change && <small>{change}</small>}
            </div>
          ))}
        </div>
      )}
      {yearHref ? (
        <div className="chart-data">
          <details><summary>逐年数值<ChevronDown size={14} aria-hidden /></summary>{dataTable}</details>
          {canVisit && <Link prefetch={false} href={yearHref(selectedYear)}>{selectedYear} 年招生清单<ArrowRight size={14} aria-hidden /></Link>}
        </div>
      ) : <div className="sr-only">{dataTable}</div>}
    </div>
  );
}
