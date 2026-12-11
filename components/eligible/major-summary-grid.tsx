'use client';

import Link from 'next/link';
import { Card, Tag } from 'antd';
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

const MATCH_TAG: Record<MatchKey, { label: string; color: string }> = {
  yes: { label: '专业明确', color: 'green' },
  category: { label: '大类覆盖', color: 'purple' },
  unrestricted: { label: '不限专业', color: 'blue' },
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {summaries.map((m) => {
        const matchTag = showMatchBadge && m.bestMatch ? MATCH_TAG[m.bestMatch] : null;
        return (
          <Card
            key={m.majorId}
            hoverable
            onClick={() => onSelectMajor(m.majorId)}
            className="group h-full cursor-pointer overflow-hidden"
            styles={{
              body: {
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
              },
            }}
          >
            {/* 顶区：与院校库卡片保持一致的图标 + 标题 + 单枚标签 + 副行 */}
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <MajorCategoryBadge name={m.major} category={m.category} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      title={m.major}
                      className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]"
                    >
                      {m.major}
                    </h3>
                    {matchTag ? (
                      <Tag color={matchTag.color} className="m-0 shrink-0 text-xs">
                        {matchTag.label}
                      </Tag>
                    ) : m.category ? (
                      <Tag className="m-0 shrink-0 text-xs">{m.category}</Tag>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-xs text-[var(--c-muted-fg)]">
                    {m.category ? `${m.category} · ` : ''}
                    {m.topCourses.length > 0 ? `常见课：${m.topCourses.join(' / ')}` : '具体科目见各校简章'}
                  </p>
                </div>
              </div>
            </div>

            {/* 中区：同款无框浅灰 3 等分数据槽 */}
            <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-bg)] py-2.5 text-center">
              <div className="px-2">
                <p className="text-xs text-[var(--c-muted-fg)]">招生院校</p>
                <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{m.schoolCount} 校</p>
              </div>
              <div className="px-2">
                <p className="text-xs text-[var(--c-muted-fg)]">招生计划</p>
                <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(m.totalSeats)}</p>
              </div>
              <div className="px-2">
                <p className="text-xs text-[var(--c-muted-fg)]">计划/报名</p>
                <p className={cn('mt-0.5 text-sm font-bold', getRateTextClass(m.weightedRate))}>
                  {m.weightedRate != null ? `${m.weightedRate}%` : '—'}
                </p>
              </div>
            </div>

            {/* 底区：公私分布 + 免高数轻标 + 专业档案 + 同款右移箭头 */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="tnum flex min-w-0 flex-wrap items-center gap-1.5 text-[var(--c-muted-fg)]">
                <span>
                  {m.publicSchools > 0 ? (
                    <>
                      公办 <strong className="text-[var(--c-emerald)]">{m.publicSchools}</strong> · 民办{' '}
                      <strong className="text-[var(--c-fg)]">{m.privateSchools}</strong>
                    </>
                  ) : (
                    <>
                      民办 <strong className="text-[var(--c-fg)]">{m.privateSchools}</strong> 校
                    </>
                  )}
                </span>
                {m.hasNoMath && (
                  <Tag color="cyan" className="m-0 text-xs">免高数</Tag>
                )}
                <Link
                  href={`/majors/${m.majorId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-accent)]"
                >
                  档案
                </Link>
              </div>
              <ChevronRight
                size={15}
                strokeWidth={1.9}
                className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]"
                aria-hidden
              />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
