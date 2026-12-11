'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { cleanCourse, type MatchKey, type QueryItem } from '@/lib/zsb/query';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { cn } from '@/components/ui/cn';

export type MajorSummaryItem = {
  majorId: string;
  major: string;
  category: string | null;
  schoolCount: number;
  publicSchools: number;
  privateSchools: number;
  totalSeats: number;
  weightedRate: number | null;
  topCourses: string[];
  hasNoMath: boolean;
  bestMatch: MatchKey | null;
  items: QueryItem[];
};

const MATCH_PRIORITY: Record<MatchKey, number> = {
  yes: 3,
  category: 2,
  unrestricted: 1,
};

const MATCH_BADGE: Record<MatchKey, { label: string; cls: string }> = {
  yes: { label: '专业明确', cls: 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]' },
  category: { label: '大类覆盖', cls: 'bg-[var(--c-violet-soft)] text-[var(--c-violet)]' },
  unrestricted: { label: '不限专业', cls: 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]' },
};

const fmt = (n: number) => n.toLocaleString('zh-CN');

/** 将「院校 × 专业」计划列表按本科专业聚合，彻底分离专业总览与院校明细。 */
export function buildMajorSummaries(items: QueryItem[]): MajorSummaryItem[] {
  const map = new Map<
    string,
    {
      majorId: string;
      major: string;
      category: string | null;
      schools: Map<string, boolean>;
      totalSeats: number;
      ratePlan: number;
      rateApp: number;
      courseCounts: Map<string, number>;
      hasNoMath: boolean;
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
        ratePlan: 0,
        rateApp: 0,
        courseCounts: new Map(),
        hasNoMath: false,
        bestMatch: null,
        items: [],
      };
      map.set(row.majorId, entry);
    }
    entry.items.push(item);
    entry.schools.set(row.schoolId, row.type === '公办');
    if (item.plan && item.plan > 0) entry.totalSeats += item.plan;
    const basePlan = row.planRegularNum ?? row.planTotalNum;
    if (basePlan && basePlan > 0 && row.applicantsNum && row.applicantsNum > 0) {
      entry.ratePlan += basePlan;
      entry.rateApp += row.applicantsNum;
    }
    if (!item.hasMath && item.courses.length > 0) entry.hasNoMath = true;
    for (const c of item.courses) {
      const clean = cleanCourse(c);
      if (clean) entry.courseCounts.set(clean, (entry.courseCounts.get(clean) ?? 0) + 1);
    }
    if (item.match && item.match !== 'no') {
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
      const topCourses = [...e.courseCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([c]) => c);
      return {
        majorId: e.majorId,
        major: e.major,
        category: e.category,
        schoolCount,
        publicSchools,
        privateSchools: schoolCount - publicSchools,
        totalSeats: e.totalSeats,
        weightedRate: e.rateApp > 0 ? Math.round((e.ratePlan / e.rateApp) * 1000) / 10 : null,
        topCourses,
        hasNoMath: e.hasNoMath,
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

export function MajorSummaryGrid({
  summaries,
  showMatchBadge,
  onSelectMajor,
}: {
  summaries: MajorSummaryItem[];
  showMatchBadge: boolean;
  onSelectMajor: (majorId: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {summaries.map((m) => {
        const badge = showMatchBadge && m.bestMatch ? MATCH_BADGE[m.bestMatch] : null;
        return (
          <div
            key={m.majorId}
            className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] p-4 transition-colors hover:border-[var(--c-border-strong)]"
          >
            <div className="space-y-2.5">
              {/* 顶部：图标 + 本科专业名 + 学科门类/匹配标签 */}
              <div className="flex items-start gap-2.5">
                <MajorCategoryBadge name={m.major} category={m.category} size="md" className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectMajor(m.majorId)}
                      className="min-w-0 cursor-pointer truncate text-left text-base font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                      title={m.major}
                    >
                      {m.major}
                    </button>
                    {badge && (
                      <span className={cn('shrink-0 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs font-medium', badge.cls)}>
                        {badge.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--c-muted-fg)]">
                    {m.category && <span>{m.category}</span>}
                    {m.hasNoMath && <span className="text-[var(--c-emerald)]">含免高数校</span>}
                    {m.topCourses.length > 0 && (
                      <span className="truncate">常见课：{m.topCourses.join(' / ')}</span>
                    )}
                  </p>
                </div>
              </div>

              {/* 中部：紧凑 3 项指标 */}
              <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-bg)] py-2 text-center">
                <div className="px-1.5">
                  <p className="text-xs text-[var(--c-muted-fg)]">招生院校</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">
                    {m.schoolCount} 校
                  </p>
                  <p className="text-xs text-[var(--c-muted-fg)]">
                    {m.publicSchools > 0 ? `公${m.publicSchools} · 民${m.privateSchools}` : `民办 ${m.privateSchools}`}
                  </p>
                </div>
                <div className="px-1.5">
                  <p className="text-xs text-[var(--c-muted-fg)]">招生计划</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[var(--c-accent)]">
                    {fmt(m.totalSeats)}
                  </p>
                  <p className="text-xs text-[var(--c-muted-fg)]">人</p>
                </div>
                <div className="px-1.5">
                  <p className="text-xs text-[var(--c-muted-fg)]">计划/报名</p>
                  <p className={cn('mt-0.5 font-mono text-sm font-bold', getRateTextClass(m.weightedRate))}>
                    {m.weightedRate != null ? `${m.weightedRate}%` : '—'}
                  </p>
                  <p className="text-xs text-[var(--c-muted-fg)]">加权均值</p>
                </div>
              </div>
            </div>

            {/* 底部：展开院校主操作 + 专业档案直达 */}
            <div className="flex items-center justify-between gap-2 border-t border-[var(--c-border)] pt-2.5 text-xs">
              <button
                type="button"
                onClick={() => onSelectMajor(m.majorId)}
                className="group inline-flex cursor-pointer items-center gap-1 font-semibold text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
              >
                <span>查看 {m.schoolCount} 所招生院校</span>
                <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
              </button>
              <Link
                href={`/majors/${m.majorId}`}
                className="text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]"
              >
                专业档案
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
