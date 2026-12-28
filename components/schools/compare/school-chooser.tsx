'use client';

import { useMemo, useState } from 'react';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState } from '@/components/ui/feedback';
import { Check, Search, X } from '@/components/ui/icons';
import { SearchField } from '@/components/ui/search-field';
import type { SchoolEntity } from '@/lib/zsb/data';
import { comparisonTotal } from '@/lib/zsb/school-comparison';
import { formatNumber } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type QueryItem } from '@/lib/zsb/query';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import type { CompareRequest } from './provider';

/** 首先列出当前专业有招生记录的院校，再按来源页的结果顺序展示。 */
export function SchoolChooser({ catalog, selected, request, majorId, onChange }: {
  catalog: { schools: SchoolEntity[]; year: number; items: QueryItem[] };
  selected: SchoolEntity[];
  request: CompareRequest;
  majorId: string;
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const ids = selected.map((school) => school.id);
  const full = ids.length >= 3;
  const { schools, items, year } = catalog;
  const list = useMemo(() => {
    const totals = new Map<string, number>();
    const preferred = new Map(request.candidates?.map((id, i) => [id, i]));
    if (request.schoolId) preferred.set(request.schoolId, -1);
    for (const { row, plan } of items) {
      if (plan == null || (majorId && row.majorId !== majorId)) continue;
      totals.set(row.schoolId, (totals.get(row.schoolId) ?? 0) + plan);
    }
    return schools.map((school) => ({
      school, total: comparisonTotal(school, year, majorId, totals.get(school.id) ?? null), order: preferred.get(school.id) ?? Infinity,
    })).sort((a, b) =>
      Number(a.total == null) - Number(b.total == null) ||
      a.order - b.order || (b.total ?? 0) - (a.total ?? 0));
  }, [items, schools, majorId, request, year]);
  const exact = (school: SchoolEntity) => Number(school.name === search.trim() || school.shortAliases?.includes(search.trim()));
  const filtered = list.filter(({ school }) => fuzzyMatchFields(
    [school.name, school.location, schoolCategoryOf(school), ...school.aliases, ...(school.shortAliases ?? [])], search,
  )).sort((a, b) => exact(b.school) - exact(a.school));

  function toggle(id: string) {
    if (ids.includes(id)) onChange(ids.filter((item) => item !== id));
    else if (!full) onChange([...ids, id]);
  }

  return (
    <>
      <div className="compare-picks">
        <SearchField hasClear label="搜索对比院校" isLabelHidden placeholder="搜校名、简称或城市"
          value={search} onChange={setSearch} startIcon={<Search size={17} />} />
        {selected.length > 0 && (
          <div className="compare-chosen" aria-label="已选院校">
            {selected.map((school) => (
              <button key={school.id} type="button" aria-label={'移除' + school.name} onClick={() => toggle(school.id)}>
                {school.name}<X size={13} />
              </button>
            ))}
          </div>
        )}
        <p role="status" className="text-caption text-muted-foreground">
          {full ? '已选满 3 所，点按已选院校即可移除' : year + ' 年 · ' + (majorId ? '该专业' : '全校') + '招生总计划'}
        </p>
      </div>
      {filtered.length === 0 ? <EmptyState title="未找到院校" description="请换用校名、简称或所在城市。" /> : (
        <div className="compare-choices" role="group" aria-label="选择院校">
          {filtered.map(({ school, total }) => {
            const active = ids.includes(school.id);
            return (
              <button type="button" key={school.id} aria-pressed={active} disabled={full && !active} onClick={() => toggle(school.id)}>
                <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} size="md" />
                <span>
                  <b>{school.name}</b>
                  <small>{[school.location, schoolCategoryOf(school), total == null ? '无招生记录' : formatNumber(total) + ' 人'].filter(Boolean).join(' · ')}</small>
                </span>
                <i aria-hidden>{active && <Check size={14} strokeWidth={2.4} />}</i>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
