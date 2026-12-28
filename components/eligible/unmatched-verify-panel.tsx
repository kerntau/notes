'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterOptions } from '@/components/ui/filter-options';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { ArrowRight, ExternalLink } from '@/components/ui/icons';
import { AdmissionsPhone } from '@/components/zsb/admissions-phone';
import type { SchoolContact } from '@/lib/zsb/data';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type QueryItem } from '@/lib/zsb/query';

/** 附带条件和待核实的计划另列，保留当年简章和招办联系方式。 */
export function UnmatchedVerifyPanel({ vague, unavailable, conditional, schoolById, context }: {
  context: Record<string, string>;
  vague: QueryItem[];
  unavailable: QueryItem[];
  conditional: QueryItem[];
  schoolById: Map<string, SchoolContact>;
}) {
  const [visibleCount, setVisibleCount] = useState(12);
  const groups = [
    { value: 'conditional', label: '附加条件', items: conditional },
    { value: 'vague', label: '范围待核', items: vague },
    { value: 'unavailable', label: '未公布', items: unavailable },
  ].filter((group) => group.items.length);
  const [tab, setTab] = useState('');
  const group = groups.find((option) => option.value === tab) ?? groups[0];
  if (!group) return null;
  const list = group.items;
  const restricted = group.value === 'conditional';
  const ordinary = context.track === 'all' || context.track === 'regular';
  const search = new URLSearchParams(context);

  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-secondary-foreground">
        下列计划未计入匹配结果。请核对当年简章中的专业范围与资格要求，必要时致电招办。
      </p>
      {groups.length > 1 && (
        <FilterOptions label="核实原因" value={group.value} size="sm"
          options={groups.map(({ value, label, items }) => ({ value, label: `${label} ${items.length}` }))}
          onChange={(value) => { setTab(value); setVisibleCount(12); }} />
      )}
      <ul className="divide-y divide-border text-sm">
          {list.slice(0, visibleCount).map((item) => {
            const tag = restricted && /除外|除.+外|非艺术|不含/.test(item.row.scope ?? '') ? '排除部分专业' : group.label;
            const { row, plan } = item;
            const school = schoolById.get(row.schoolId);
            const { year } = row;
            const official = row.sourceType === '官方' && row.sourceUrl;
            const website = official || school?.zsbWebsite || school?.website;
            return (
              <li key={item.id} className="space-y-2 py-3">
                <div className="flex items-center gap-2.5">
                  <SchoolEmblem schoolId={row.schoolId} name={row.school} badge={row.schoolBadge} type={row.type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link prefetch={false} href={`/schools/${row.schoolId}/?year=${year}&${search}`}
                      className="inline-flex min-h-11 items-center text-pretty text-base font-semibold hover:text-primary">{row.school}</Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <Link prefetch={false} href={`/majors/${row.majorId}/?year=${year}&${search}`} className="inline-flex min-h-11 items-center hover:text-primary">{row.major}</Link>
                      {' · '}{schoolCategoryOf(row)} · {tag}
                    </p>
                  </div>
                  <span className="tnum shrink-0 font-semibold">{plan == null ? '未公布' : `${formatNumber(plan)} 人`}</span>
                </div>
                {row.scope && <p className="break-words leading-6 text-secondary-foreground">{year} 年报考范围　{row.scope}</p>}
                {restricted && ordinary && row.planRatePct != null && <p className="tnum text-secondary-foreground">普通计划报名比　{formatPercent(row.planRatePct)}</p>}
                <div className="flex flex-wrap items-center gap-x-4">
                  {school?.admissionsPhone && <AdmissionsPhone phone={school.admissionsPhone} hours={school.phoneHours} />}
                  {school?.phoneHours && <span className="text-xs text-muted-foreground">{school.phoneHours}</span>}
                  {website && (
                    <a href={website} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">
                      {official ? `${year} 年官方来源` : school?.zsbWebsite ? '专升本工作网' : '学校官网'}
                      <ExternalLink size={14} aria-hidden />
                    </a>
                  )}
                  <Link prefetch={false} href={`/schools/${row.schoolId}/?tab=overview&year=${year}&${search}`}
                    className="inline-flex min-h-11 items-center gap-1 font-medium text-secondary-foreground hover:text-primary">
                    报考提示<ArrowRight size={14} aria-hidden />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
        {list.length > visibleCount && (
          <Button variant="ghost" className="mt-2 w-full" onClick={() => setVisibleCount((count) => count + 12)}>
            查看更多（剩余 {list.length - visibleCount} 条）
          </Button>
        )}
    </div>
  );
}
