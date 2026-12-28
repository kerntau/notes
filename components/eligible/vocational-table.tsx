import Link from 'next/link';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { ArrowRight, ChevronDown, ExternalLink } from '@/components/ui/icons';
import { formatNumber } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type QueryItem } from '@/lib/zsb/query';
import './vocational-table.css';

type MajorGroup = {
  id: string;
  name: string;
  plans: QueryItem[];
  seats: number;
};

function SchoolPlan({ item, context }: { item: QueryItem; context: string }) {
  const { row, courses, matchReason, plan } = item;
  const basis = matchReason?.replace(/^\d+ /, '') || '专业列名';
  const source = row.sourceType === '官方' ? '官方' : '第三方';
  return (
    <li>
      <Link prefetch={false} className="vocational-school" href={`/schools/${row.schoolId}/?${context}`}>
        <SchoolEmblem schoolId={row.schoolId} name={row.school} badge={row.schoolBadge} size="sm" />
        <span>{row.school}<small>{[row.location, schoolCategoryOf(row)].filter(Boolean).join(' · ')}</small></span>
      </Link>
      <span className="vocational-basis" data-listed={item.match === 'yes'}>
        <span className="sr-only">对口依据</span>{basis}
      </span>
      <span className="vocational-course">
        <span className="sr-only">专业课</span>{courses.join('、') || '—'}
      </span>
      <span className="vocational-seats"><span className="sr-only">普通计划</span>{formatNumber(plan)}<span>人</span></span>
      {row.sourceUrl && (
        <a className="vocational-source" href={row.sourceUrl} target="_blank" rel="noreferrer"
          aria-label={`${row.school}${row.major} · ${source}来源（新窗口）`}>
          {source}<ExternalLink size={13} />
        </a>
      )}
    </li>
  );
}

/** 使用原生展开控件，关闭脚本后仍能浏览全部招生院校、专业课与来源。 */
export function VocationalTable({ groups, query }: { groups: MajorGroup[]; query: string }) {
  const context = query + '&scope=matched&eligible=1';
  return (
    <div className="vocational-table tnum">
      {groups.map(({ id, name, plans, seats }, index) => (
        <details key={id} open={index === 0}>
          <summary>
            <strong>{name}</strong>
            <span>{plans.length} 所</span>
            <span><span className="sr-only">普通计划</span>{formatNumber(seats)} 人</span>
            <ChevronDown size={17} aria-hidden />
          </summary>
          <div className="vocational-columns" aria-hidden>
            <span>招生院校</span><span>对口依据</span><span>专业课</span><span>普通计划</span><span>来源</span>
          </div>
          <ul aria-label={name + '招生院校'}>
            {plans.toSorted((a, b) => (b.plan ?? 0) - (a.plan ?? 0)).map((item) => (
              <SchoolPlan key={item.id} item={item} context={context} />
            ))}
          </ul>
          <Link prefetch={false} className="vocational-more" href={`/majors/${id}/?${context}`}>
            查看{name}专业详情<ArrowRight size={15} />
          </Link>
        </details>
      ))}
    </div>
  );
}
