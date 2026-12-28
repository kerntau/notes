import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import { formatNumber } from '@/lib/zsb/metrics';
import { offersTrack, TRACKS, trackExamNote, type Track } from '@/lib/zsb/query';
import { provinceQuotas, type AnnualPlanSummary } from '@/lib/zsb/quotas';

/** 统计口径说明始终以全省同一类别为基准，与页面局部筛选数量分开。 */
export function PlanCoverage({ annual, year, track, listed, analysis }: {
  annual: AnnualPlanSummary[];
  year: number;
  track: Track;
  listed: number | null;
  analysis?: boolean;
}) {
  const row = annual.find((entry) => entry.year === year);
  if (!row || !offersTrack(track, year)) return null;
  const quota = provinceQuotas(row)[track];
  const label = track === 'all' ? '总' : TRACKS.find((choice) => choice.value === track)!.short;
  const notice = track !== 'regular' && (!analysis || track === 'all') ? trackExamNote(track, year) : '';
  const differs = quota != null && quota !== listed;
  if (!differs && !notice && (year !== 2026 || track !== 'special')) return null;
  return (
    <div className="tnum text-caption leading-relaxed text-secondary-foreground">
      {differs && <p>
        全省{label}计划 {formatNumber(quota)} 人，{listed == null ? '未收录分专业名额' : '分专业表合计 ' + formatNumber(listed) + ' 人'}。本页按分专业表统计。
      </p>}
      {notice && <p>{notice}</p>}
      {year === 2026 && (
        <Link prefetch={false} href={'/eligible/quotas/?track=' + track} className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">
          查看各校{label}计划<ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}
