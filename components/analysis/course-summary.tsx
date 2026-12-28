import { StatusTag } from '@/components/ui/status-tag';
import type { CourseCluster } from '@/lib/zsb/analysis';
import { formatNumber as fmt, formatPercent } from '@/lib/zsb/metrics';

/** 同时提示同一科目覆盖的院校数和计划口径，展开时按公办优先排列。 */
export function CourseSummary({ cluster, trackLabel }: { cluster: CourseCluster; trackLabel: string }) {
  const hasSeats = cluster.items.some((item) => item.plan != null);
  return (
    <span className="tnum block min-w-0 space-y-1 py-2 text-left">
      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="min-w-0 break-words text-base font-semibold">{cluster.course} {cluster.hasMath && <StatusTag color="orange">数学类</StatusTag>}</span>
        <span className="text-sm font-semibold text-[var(--c-accent)]">{trackLabel === '全部' ? '总' : trackLabel}计划 {hasSeats ? `${fmt(cluster.seats)} 人` : '未公布'}</span>
      </span>
      <span className="flex flex-wrap justify-between gap-x-2 text-xs font-normal text-[var(--c-fg-sub)] sm:text-sm">
        <span>{cluster.schools} 所院校 · 公办 {cluster.publicSchools} 所 · 民办 {cluster.privateSchools} 所</span>
        <span>科目稳定 {cluster.stableCount}/{cluster.rows}</span>
      </span>
      {(trackLabel === '普通' || trackLabel === '全部') && cluster.weightedRatePct != null && (
        <span className="block text-xs font-normal text-muted-foreground sm:text-sm">普通计划报名比 {formatPercent(cluster.weightedRatePct)}</span>
      )}
    </span>
  );
}
