'use client';

import { ChevronRight } from '@/components/ui/icons';
import { calcWeightedRate, isEligibleItem, schoolCategoryOf, type MatchKey, type QueryItem, type Track } from '@/lib/zsb/query';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';

export type MajorSummaryItem = {
  majorId: string;
  major: string;
  category: string | null;
  schoolCount: number;
  publicSchools: number;
  totalSeats: number;
  bestMatch: MatchKey | null;
  items: QueryItem[];
};

const MATCH_PRIORITY: Record<MatchKey, number> = {
  yes: 3,
  category: 2,
  exception: 1,
  unrestricted: 1,
};

/** 按本科专业汇总计划，保留院校明细原有顺序。 */
export function buildMajorSummaries(items: QueryItem[]): MajorSummaryItem[] {
  const map = new Map<
    string,
    {
      majorId: string;
      major: string;
      category: string | null;
      schools: Map<string, boolean>;
      totalSeats: number;
      bestMatch: MatchKey | null;
      items: QueryItem[];
    }
  >();

  for (const item of items) {
    const { row } = item;
    let entry = map.get(row.majorId);
    if (!entry) {
      entry = {
        majorId: row.majorId,
        major: row.major,
        category: row.majorCategory ?? null,
        schools: new Map(),
        totalSeats: 0,
        bestMatch: null,
        items: [],
      };
      map.set(row.majorId, entry);
    }
    entry.items.push(item);
    entry.schools.set(row.schoolId, schoolCategoryOf(row) === '公办');
    if (item.plan && item.plan > 0) entry.totalSeats += item.plan;
    if (isEligibleItem(item)) {
      if (!entry.bestMatch || MATCH_PRIORITY[item.match] > MATCH_PRIORITY[entry.bestMatch]) {
        entry.bestMatch = item.match;
      }
    }
  }

  return [...map.values()]
    .map((e) => {
      let publicSchools = 0;
      for (const isPub of e.schools.values()) {
        if (isPub) publicSchools += 1;
      }
      const schoolCount = e.schools.size;
      return {
        majorId: e.majorId,
        major: e.major,
        category: e.category,
        schoolCount,
        publicSchools,
        totalSeats: e.totalSeats,
        bestMatch: e.bestMatch,
        items: e.items,
      };
    })
    .sort((a, b) => {
      const ma = a.bestMatch ? MATCH_PRIORITY[a.bestMatch] : 0;
      const mb = b.bestMatch ? MATCH_PRIORITY[b.bestMatch] : 0;
      return mb - ma || b.publicSchools - a.publicSchools || b.totalSeats - a.totalSeats || b.schoolCount - a.schoolCount;
    });
}

/** 按专业比较当前查询范围内的院校数与计划，查看院校时保留本次筛选。 */
export function MajorSummaryGrid({ summaries, track, label, onSelectMajor }: {
  summaries: MajorSummaryItem[];
  track: Track;
  label: string;
  onSelectMajor: (majorId: string) => void;
}) {
  const compare = track === 'regular' || track === 'all';
  return (
    <ul className="divide-y divide-border">
      {summaries.map(({ major, majorId, category, items, schoolCount, publicSchools, totalSeats }) => {
        const known = items.filter((item) => item.plan != null).length;
        const rate = compare ? calcWeightedRate(items) : null;
        const preview = items.slice(0, 3);
        return (
          <li key={majorId} id={`eligible-major-${majorId}`}>
            <button type="button" className="major-group tnum" aria-label={`查看${major}招生院校`}
              aria-describedby={`summary-${majorId}`} onClick={() => onSelectMajor(majorId)}>
              <MajorCategoryBadge majorId={majorId} category={category} size="md" />
              <span id={`summary-${majorId}`} className="min-w-0">
                <strong>{major}</strong>
                <span>{schoolCount} 所院校 · 公办 {publicSchools} 所</span>
              </span>
              <span className="major-sample">
                <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                  {preview.map(({ id, row }) => (
                    <SchoolEmblem key={id} schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="xs" />
                  ))}
                </span>
                <span>{items[0].row.school}{schoolCount > 1 && ' 等'}</span>
              </span>
              {rate && (
                <span className="major-rate">
                  <strong>{formatPercent(rate.ratePct)}</strong>
                  <span>{rate.sampleRows && rate.sampleRows !== items.length ? `${rate.sampleRows} 所可比` : '普通计划报名比'}</span>
                </span>
              )}
              <span className="major-seats">
                <strong>{known ? formatNumber(totalSeats) : '—'}</strong>
                <span>{known && known !== items.length ? '已公布计划' : label}</span>
              </span>
              <ChevronRight size={16} aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
