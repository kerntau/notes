'use client';

import Link from 'next/link';
import { useUrlParams } from '@/lib/use-url-params';
import { formatNumber } from '@/lib/zsb/metrics';
import { parseTrack, type Track } from '@/lib/zsb/query';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import type { PlanTotals, SchoolQuota } from '@/lib/zsb/quotas';
import { Button } from '@/components/ui/button';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState } from '@/components/ui/feedback';
import { ArrowDown, ArrowRight, ArrowUp, ChevronRight, Search } from '@/components/ui/icons';
import { SectionTabs } from '@/components/ui/section-tabs';
import { SearchField } from '@/components/ui/search-field';
import { FilterOptions } from '@/components/ui/filter-options';
import './quota-table.css';

const defaults = { track: 'all', q: '', type: 'all', ascending: '' };
const columns: { key: Track; label: string; mobileLabel: string }[] = [
  { key: 'all', label: '总计划', mobileLabel: '全部' },
  { key: 'regular', label: '普通考生', mobileLabel: '普通' },
  { key: 'special', label: '专项计划', mobileLabel: '专项' },
  { key: 'veteran', label: '退役大学生士兵', mobileLabel: '退役' },
  { key: 'skill', label: '技能大赛免试', mobileLabel: '免试' },
];

/** 上方三个总数始终对应全省，下方仅在有记录的院校中检索和排序。 */
export function QuotaTable({ schools, province, institutions, listed }: {
  schools: SchoolQuota[];
  province: PlanTotals;
  institutions: PlanTotals;
  listed: PlanTotals;
}) {
  const { params, update } = useUrlParams(defaults);
  const track = parseTrack(params.track, 'all');
  const asc = params.ascending === '1';
  const name = columns.find((item) => item.key === track)!.label;
  const total = schools.filter((row) => row.quota[track] != null).length;
  const positive = schools.filter((row) => (row.quota[track] ?? 0) > 0).length;
  const type = params.type === '公办' || params.type === '民办' ? params.type : 'all';
  const filtered = schools.filter((row) => row.quota[track] != null
    && (type === 'all' || row.type === type)
    && (!params.q.trim() || fuzzyMatchFields([row.name, row.location], params.q)));
  filtered.sort((a, b) => (asc ? 1 : -1) * (a.quota[track]! - b.quota[track]!) || a.name.localeCompare(b.name, 'zh-CN'));
  function select(key: Track, flip: boolean) {
    update({ track: key, ascending: flip && key === track && !asc ? '1' : '' });
  }
  const Icon = asc ? ArrowUp : ArrowDown;
  return (
    <SectionTabs activeKey={track} onChange={(key) => select(key, false)} items={columns}
      className="quota-navigation" ariaLabel="分类计划" panelClassName="quota-body">
      <dl className="quota-summary tnum" aria-label={'全省' + name + '人数'} aria-live="polite">
        <div><dt>省级汇总<span>（人）</span></dt><dd>{formatNumber(province[track])}</dd></div>
        <div><dt>各校合计<span>（人）</span></dt><dd>{formatNumber(institutions[track])}</dd></div>
        <div><dt>分专业合计<span>（人）</span></dt><dd>{formatNumber(listed[track])}</dd></div>
      </dl>
      <div className="quota-caption">
        <p>全省 {total} 所院校列出{name}{track === 'all' || track === 'special' ? '' : '计划'}{positive < total && `，其中 ${positive} 所计划招生`}。校级名额不代表任一专业的招生人数。</p>
        <Link prefetch={false} aria-label={'分专业清单，' + name} href={`/eligible/?year=2026&track=${track}&allMajors=1&tab=all`}>分专业清单<ArrowRight size={15} /></Link>
      </div>
      <div className="quota-filters">
        <SearchField label="检索招生院校" isLabelHidden startIcon={<Search size={17} aria-hidden />} placeholder="搜索院校或城市" hasClear value={params.q} onChange={(q) => update({ q })} />
        <FilterOptions label="办学性质" value={type} onChange={(value) => update({ type: value })}
          options={[{ value: 'all', label: '全部' }, { value: '公办', label: '公办' }, { value: '民办', label: '民办' }]} />
      </div>
      {filtered.length ? (
        <table className="quota-table tnum">
          <caption className="sr-only">2026 年各校{name}与分专业名额，单位为人</caption>
          <thead>
            <tr>
              <th scope="col">院校 · {filtered.length} 所</th>
              {columns.map(({ key, mobileLabel }) => (
                <th key={key} scope="col" data-selected={key === track} aria-sort={key !== track ? undefined : asc ? 'ascending' : 'descending'}>
                  <button type="button" onClick={() => select(key, true)}
                    aria-label={'按' + (key === 'all' ? '总' : mobileLabel) + '计划排序'}>
                    {key === track && <Icon size={14} aria-hidden />}{key === 'all' ? '总' : mobileLabel}计划
                  </button>
                </th>
              ))}
              <th scope="col">分专业<span className="max-sm:hidden">小计</span></th>
              <th scope="col"><span className="sr-only">院校档案</span></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <Link prefetch={false} href={`/schools/${row.id}/?year=2026&track=${track}${row.listed[track] == null ? '&includeEmpty=1' : ''}`}>
                    <SchoolEmblem schoolId={row.id} name={row.name} type={row.type} badge={row.badge} size="md" />
                    <span>{row.name}<small>{[row.location, row.type].filter(Boolean).join(' · ')}</small></span>
                  </Link>
                </th>
                {columns.map(({ key }) => (
                  <td key={key} data-selected={key === track}>{formatNumber(row.quota[key])}</td>
                ))}
                <td>{formatNumber(row.listed[track])}</td>
                <td><ChevronRight size={15} aria-hidden /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState title="没有匹配的院校" description={'当前只显示列出' + name + '的院校，可更换类别或清除筛选。'}
          action={<Button variant="outline" onClick={() => update({ q: '', type: 'all' })}>清除筛选</Button>} />
      )}
    </SectionTabs>
  );
}
