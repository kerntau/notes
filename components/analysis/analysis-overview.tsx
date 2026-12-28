import { SchoolDistribution } from './school-distribution';
import { calcWeightedRate, type Track, type QueryDiagnostics, type QueryItem, type buildProvinceBenchmark } from '@/lib/zsb/query';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';

type Benchmark = ReturnType<typeof buildProvinceBenchmark>;

/** 在同一刻度上比较计划报名比，位置标记为同一类院校的全省值。 */
function RateComparison({ diag, baseline, province, items }: {
  diag: QueryDiagnostics;
  baseline: Benchmark;
  province: boolean;
  items: QueryItem[];
}) {
  const sample = calcWeightedRate(items);
  const rows = [
    { label: '全部', value: diag.weightedRatePct, benchmark: baseline.overallRatePct },
    { label: '公办', value: diag.publicWeightedRatePct, benchmark: baseline.publicRatePct },
    { label: '民办', value: diag.privateWeightedRatePct, benchmark: baseline.privateRatePct },
  ];
  const max = Math.max(100, ...rows.flatMap(({ value, benchmark }) => [value ?? 0, benchmark ?? 0]));
  return (
    <section className="analysis-figure">
      <h2>普通计划报名比</h2>
      <div className="compare-rates tnum">
        <div className="compare-row">
          <span>院校</span><span /><span>{province ? '全省' : '当前'}</span>
          {!province && <span className="compare-guide">全省</span>}
        </div>
        {rows.map(({ label, value, benchmark }) => (
          <div key={label} className="compare-row">
            <strong>{label}</strong>
            <div className="comparison-bar" aria-hidden>
              {value != null && <i style={{ width: value / max * 100 + '%' }} />}
              {!province && benchmark != null && <b style={{ left: benchmark / max * 100 + '%' }} />}
            </div>
            <strong>{formatPercent(value)}</strong>
            {!province && <span>{formatPercent(benchmark)}</span>}
          </div>
        ))}
      </div>
      <p>{sample.sampleRows
        ? `${formatNumber(sample.sampleRows)} 条可比，普通计划 ${formatNumber(sample.planSum)} 人，普通报名 ${formatNumber(sample.applicantsSum)} 人。比值越低，通常竞争越激烈。`
        : '当前缺少可比的普通计划或报名人数。'}
      </p>
    </section>
  );
}

/** 公办和民办分段使用同一总量，保留人数、院校数和全省基准。 */
function SeatMix({ diag, baseline, province, label }: {
  diag: QueryDiagnostics;
  baseline: Benchmark;
  province: boolean;
  label: string;
}) {
  const delta = diag.publicSeatSharePct != null && baseline.publicSharePct != null
    ? Math.round((diag.publicSeatSharePct - baseline.publicSharePct) * 10) / 10 : null;
  return (
    <section className="analysis-figure">
      <h2>{label}分布</h2>
      <div className="seat-mix tnum">
        <span>公办 {diag.publicSchools} 所</span><span>民办 {diag.privateSchools} 所</span>
        <strong>{formatNumber(diag.publicSeats)} 人</strong><strong>{formatNumber(diag.privateSeats)} 人</strong>
        {diag.publicSeatSharePct != null && (
          <div aria-hidden className="mix-bar">
            <i style={{ width: diag.publicSeatSharePct + '%' }} />
          </div>
        )}
        <span>{formatPercent(diag.publicSeatSharePct)}</span>
        <span>{formatPercent(diag.publicSeatSharePct == null ? null : 100 - diag.publicSeatSharePct)}</span>
      </div>
      <p>{!province && delta != null
        ? `全省公办名额占 ${formatPercent(baseline.publicSharePct)}，当前范围${delta === 0 ? '与全省持平' : (delta > 0 ? '高出 ' : '低于全省 ') + Math.abs(delta).toFixed(1) + ' 个百分点'}。`
        : '民办院校含独立学院。名额仅统计已分配到专业的计划。'}</p>
    </section>
  );
}

/** 用当前范围的结果和同年同类别全省数据对照。 */
export function AnalysisOverview({ diag, baseline, province, items, schools, seats, label, track, order, onOrder }: {
  order: string;
  onOrder: (value: string) => void;
  track: Track;
  diag: QueryDiagnostics;
  baseline: Benchmark;
  province: boolean;
  items: QueryItem[];
  schools: number;
  seats: number;
  label: string;
}) {
  const compare = (track === 'all' || track === 'regular') && diag.weightedRateSampleRows > 0;
  return (
    <>
      <dl className="data-band tnum" aria-live="polite" aria-label="当前招生概况">
        <div><dt>招生院校</dt><dd>{formatNumber(schools)}<small>所</small></dd></div>
        <div><dt>本科专业</dt><dd>{formatNumber(new Set(items.map((item) => item.row.majorId)).size)}<small>个</small></dd></div>
        <div><dt>{label}</dt><dd className="text-primary">{formatNumber(seats)}<small>人</small></dd></div>
        <div><dt>公办占比</dt><dd>{formatPercent(diag.publicSeatSharePct)}</dd></div>
      </dl>
      <SchoolDistribution items={items} track={track} order={order} onOrder={onOrder} />
      <div className="analysis-comparisons">
        {compare && <RateComparison diag={diag} baseline={baseline} province={province} items={items} />}
        <SeatMix diag={diag} baseline={baseline} province={province} label={label} />
      </div>
    </>
  );
}
