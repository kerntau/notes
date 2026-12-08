'use client';

// 基于 @tanstack/react-virtual 的窗口级动态高度虚拟滚动列表：
// 去圆角大卡套娃，分组头采用 2px 顶部标尺线 + 清晰分隔线。

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useI18n } from '@/lib/i18n';
import type { QueryItem, Track } from '@/lib/zsb/query';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { buildRateScopeNote } from '@/components/zsb/plan-badges';
import { PlanRowItem } from '@/components/zsb/plan-item';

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
      isLastInGroup: boolean;
      isFirstInFlat: boolean;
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

  const entries = useMemo<VirtualEntry[]>(() => {
    const out: VirtualEntry[] = [];
    groups.forEach((g, gi) => {
      if (g.title) {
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
          isLastInGroup: idx === g.items.length - 1,
          isFirstInFlat: !g.title && gi === 0 && idx === 0,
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
    estimateSize: (index) => (entries[index]?.kind === 'header' ? 56 : 168),
    overscan: 6,
    scrollMargin,
  });

  const virtualItems = virtualizer.getVirtualItems();

  return (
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
              <div className={entry.isFirst ? '' : 'pt-5'}>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-[var(--c-border)] bg-[var(--c-surface)]/80 px-4 py-2.5 sm:px-5">
                  <h2 className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-[var(--c-fg)]">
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
                  {entry.sub && <span className="tnum shrink-0 text-sm text-[var(--c-muted-fg)]">{entry.sub}</span>}
                </div>
              </div>
            ) : (
              <ul
                className={
                  entry.isFirstInFlat && entry.isLastInGroup
                    ? 'overflow-hidden rounded-lg border border-[var(--c-border)] bg-[var(--c-card)]'
                    : entry.isFirstInFlat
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
                  metric={{
                    plan: entry.item.plan,
                    planLabel: t(`${trackShort}计划`, `${trackShort} Quota`),
                    applicants: entry.item.row.applicantsNum,
                    ratePct: entry.item.row.planRatePct,
                    subText: t(
                      `${trackShort}计划${entry.item.prevPlan !== null ? `，上年 ${fmt(entry.item.prevPlan)}` : ''}`,
                      `${trackShort}${entry.item.prevPlan !== null ? `, Prev ${fmt(entry.item.prevPlan)}` : ''}`,
                    ),
                    hideRateReason:
                      track !== 'regular' && track !== 'all'
                        ? t('仅普通考生有网报数', 'Apps reported for Regular only')
                        : undefined,
                    rateScopeNote: buildRateScopeNote({
                      track,
                      applicantsSource: entry.item.row.applicantsSource,
                      locale,
                    }),
                  }}
                />
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
