'use client';

// 基于 @tanstack/react-virtual 的窗口级动态高度虚拟滚动列表：
// 紧凑 4 列网格对齐 + 轻量分组头 + 统一右侧详情抽屉（L2/L3 按需渐进披露）。

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useI18n } from '@/lib/i18n';
import type { QueryItem, Track } from '@/lib/zsb/query';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { buildRateScopeNote } from '@/components/zsb/plan-badges';
import { PlanDetailDrawer, PlanListHeader, PlanRowItem, type PlanMetricInput } from '@/components/zsb/plan-item';

export type PlanGroupBucket = {
  key: string;
  title: string;
  sub: string;
  href: string;
  items: QueryItem[];
};

type VirtualEntry =
  | {
      kind: 'header';
      key: string;
      title: string;
      rawMajor?: string;
      sub: string;
      href: string;
      category?: string | null;
      isFirst: boolean;
    }
  | {
      kind: 'row';
      key: string;
      item: QueryItem;
      isFirstInGroup: boolean;
      isLastInGroup: boolean;
      hasGroupHeader: boolean;
    };

export function VirtualPlanList({
  groups,
  groupMode,
  year,
  track,
  trackShort,
}: {
  groups: PlanGroupBucket[];
  groupMode: 'major' | 'schoolType' | 'course' | 'flat';
  year: number;
  track: Track;
  trackShort: string;
}) {
  const { t, fmt, locale } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [selectedItem, setSelectedItem] = useState<QueryItem | null>(null);

  const entries = useMemo<VirtualEntry[]>(() => {
    const out: VirtualEntry[] = [];
    groups.forEach((g, gi) => {
      const hasHeader = Boolean(g.title);
      if (hasHeader) {
        out.push({
          kind: 'header',
          key: `hdr:${g.key}`,
          title: g.title,
          rawMajor: g.items[0]?.row.major,
          sub: g.sub,
          href: g.href,
          category: g.items[0]?.row.majorCategory,
          isFirst: gi === 0,
        });
      }
      g.items.forEach((item, idx) => {
        out.push({
          kind: 'row',
          key: `row:${g.key}:${item.id}`,
          item,
          isFirstInGroup: idx === 0,
          isLastInGroup: idx === g.items.length - 1,
          hasGroupHeader: hasHeader,
        });
      });
    });
    return out;
  }, [groups]);

  useEffect(() => {
    const updateOffset = () => {
      const el = listRef.current;
      if (!el) return;
      const next = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
      setScrollMargin((prev) => (Math.abs(prev - next) <= 1 ? prev : next));
    };
    updateOffset();
    window.addEventListener('resize', updateOffset);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && listRef.current?.parentElement) {
      ro = new ResizeObserver(updateOffset);
      ro.observe(listRef.current.parentElement);
    }
    return () => {
      window.removeEventListener('resize', updateOffset);
      ro?.disconnect();
    };
  }, [entries.length]);

  const virtualizer = useWindowVirtualizer({
    count: entries.length,
    estimateSize: (index) => (entries[index]?.kind === 'header' ? 46 : 74),
    overscan: 8,
    scrollMargin,
  });

  const buildMetric = (item: QueryItem): PlanMetricInput => ({
    plan: item.plan,
    planLabel: t(`${trackShort}计划`, `${trackShort} Quota`),
    applicants: item.row.applicantsNum,
    ratePct: item.row.planRatePct,
    subText: t(
      `${trackShort}计划${item.prevPlan !== null ? `，上年 ${fmt(item.prevPlan)}` : ''}`,
      `${trackShort}${item.prevPlan !== null ? `, Prev ${fmt(item.prevPlan)}` : ''}`,
    ),
    hideRateReason:
      track !== 'regular' && track !== 'all'
        ? t('仅普通有网报', 'Regular apps only')
        : undefined,
    rateScopeNote: buildRateScopeNote({
      track,
      applicantsSource: item.row.applicantsSource,
      locale,
    }),
  });

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div>
      {/* 顶部全局桌面列头标尺 */}
      <PlanListHeader
        primaryLabel={groupMode === 'major' ? t('招生院校与城市', 'University & City') : t('院校与本科专业', 'University & Major')}
        className="mb-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-card)]"
      />

      <div ref={listRef} className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualItems.map((vRow) => {
          const entry = entries[vRow.index];
          if (!entry) return null;

          return (
            <div
              key={entry.key}
              data-index={vRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${vRow.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              {entry.kind === 'header' ? (
                <div className={entry.isFirst ? '' : 'pt-4'}>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-2 sm:px-5">
                    <h2 className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--c-fg)]">
                      {groupMode === 'major' && (
                        <MajorCategoryBadge name={entry.rawMajor ?? entry.title} category={entry.category} size="xs" />
                      )}
                      {entry.href ? (
                        <Link
                          href={entry.href}
                          className="truncate text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                        >
                          {entry.title}
                        </Link>
                      ) : (
                        <span className="truncate">{entry.title}</span>
                      )}
                    </h2>
                    {entry.sub && <span className="tnum shrink-0 text-xs text-[var(--c-muted-fg)]">{entry.sub}</span>}
                  </div>
                </div>
              ) : (
                <ul
                  className={
                    !entry.hasGroupHeader && entry.isFirstInGroup && entry.isLastInGroup
                      ? 'overflow-hidden rounded-lg border border-[var(--c-border)] bg-[var(--c-card)]'
                      : !entry.hasGroupHeader && entry.isFirstInGroup
                        ? 'overflow-hidden rounded-t-lg border border-b-0 border-[var(--c-border)] bg-[var(--c-card)]'
                        : entry.isLastInGroup
                          ? 'overflow-hidden rounded-b-lg border border-[var(--c-border)] bg-[var(--c-card)]'
                          : 'border-x border-t border-[var(--c-border)] bg-[var(--c-card)]'
                  }
                >
                  <PlanRowItem
                    row={entry.item.row}
                    year={year}
                    courses={entry.item.courses}
                    historyMode={track === 'regular' ? 'regular' : 'total'}
                    variant="school"
                    showMajor={groupMode !== 'major'}
                    matchLevel={entry.item.match}
                    matchReason={entry.item.matchReason}
                    yoyPct={entry.item.yoyPct}
                    showSourceCaliber
                    metric={buildMetric(entry.item)}
                    onOpenDetail={() => setSelectedItem(entry.item)}
                  />
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {selectedItem && (
        <PlanDetailDrawer
          open={Boolean(selectedItem)}
          onOpenChange={(open) => {
            if (!open) setSelectedItem(null);
          }}
          row={selectedItem.row}
          year={year}
          courses={selectedItem.courses}
          historyMode={track === 'regular' ? 'regular' : 'total'}
          matchLevel={selectedItem.match}
          matchReason={selectedItem.matchReason}
          yoyPct={selectedItem.yoyPct}
          showSourceCaliber
          metric={buildMetric(selectedItem)}
        />
      )}
    </div>
  );
}
