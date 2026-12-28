'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import { Details } from '@/components/ui/details';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { ArrowRight } from '@/components/ui/icons';
import { PlanTable } from '@/components/zsb/plan-table';
import { schoolCategoryOf } from '@/lib/zsb/query';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import type { groupSchools } from '@/lib/zsb/plan-list';

type PlanProps = Omit<ComponentProps<typeof PlanTable>, 'mode' | 'items'>;

/** 折叠时可比较各校本次筛选的计划、报名与学费，展开才载入各专业的明细。 */
export function SchoolResults({ groups, table, expanded, toggle }: {
  groups: ReturnType<typeof groupSchools>;
  table: PlanProps;
  expanded: string[];
  toggle: (id: string) => void;
}) {
  const regular = table.track === 'regular' || table.track === 'all';
  const highestFee = table.sort === 'tuition' && table.reverse;
  const plan = table.track === 'all' ? '总计划' : table.trackShort + '计划';
  return (
    <ul className="divide-y divide-border">
      {groups.map(({ key, title, href, items, total, rate }) => {
        const { row } = items[0];
        const partial = total >= 0 && items.some((item) => item.plan == null);
        const tuitions = items.map((item) => item.row.tuitionNum).filter((n): n is number => n != null && n > 0);
        const comparable = items.filter((item) => item.row.planRegularNum && item.row.applicantsNum).length;
        const open = expanded.includes(key);
        return (
          <li key={key}>
            <Details inline isOpen={open} onOpenChange={() => toggle(key)} trigger={
              <span className="school-group tnum">
                <SchoolEmblem schoolId={key} badge={row.schoolBadge} name={title} type={row.type} size="md" />
                <span className="school-group-name">
                  <strong>{title}</strong>
                  <span>{[row.location, schoolCategoryOf(row), `${items.length} 个专业`].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="school-group-cost">
                  <span>{highestFee ? '最高' : '最低'}年学费</span><b>{tuitions.length ? formatNumber(highestFee ? Math.max(...tuitions) : Math.min(...tuitions)) + ' 元' : '—'}</b>
                </span>
                {regular && <span className="school-group-rate">
                  <span>普通计划报名比</span><b>{formatPercent(rate)}</b>
                </span>}
                <span className="school-group-seats">
                  <strong>{total < 0 ? '—' : formatNumber(total)}</strong>
                  <span>{partial ? '已公布计划' : plan}</span>
                </span>
              </span>
            }>
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-border text-caption text-muted-foreground">
                <span>{row.year} 年 · {items.length} 个专业{regular && comparable > 0 && ` · ${comparable} 个有可比报名数据`}</span>
                <Link prefetch={false} href={href + (table.context ? '&' + new URLSearchParams(table.context) : '')} className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">
                  院校档案<ArrowRight size={15} aria-hidden />
                </Link>
              </div>
              {open && <PlanTable {...table} items={items} mode="major" />}
            </Details>
          </li>
        );
      })}
    </ul>
  );
}
