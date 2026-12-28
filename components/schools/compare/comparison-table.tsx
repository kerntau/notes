import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import type { SchoolEntity } from '@/lib/zsb/data';
import { formatNumber, formatPercent, formatRange } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type QueryItem } from '@/lib/zsb/query';
import { compareSchools } from '@/lib/zsb/school-comparison';
import { schoolColor } from '../school-color';

type ComparisonColumn = ReturnType<typeof compareSchools>[number];

/** 同一行的名额按最大值等比绘制，缺失数据保留破折号。 */
export function ComparisonTable({ schools, items, year, majorId, close }: {
  schools: SchoolEntity[];
  items: QueryItem[];
  year: number;
  majorId: string;
  close: () => void;
}) {
  const columns = compareSchools(items, schools, year, majorId);
  const maximum = Math.max(0, ...columns.map((item) => item.total ?? 0));
  const showFees = columns.some((item) => item.tuition);
  const partial = columns.some((item) => item.partial);
  const row = (name: string, cell: (item: ComparisonColumn, index: number) => ReactNode) => (
    <tr>
      <th scope="row">{name}</th>
      {columns.map((item, index) => <td key={item.id}>{cell(item, index) ?? '—'}</td>)}
    </tr>
  );

  return (
    <div className="compare-results">
      <table className="compare-table" aria-label={year + ' 年院校对比'} style={{ '--columns': schools.length } as CSSProperties}>
        <thead>
          <tr>
            <th scope="col">招生院校</th>
            {schools.map((school) => (
              <th key={school.id} scope="col">
                <Link href={`/schools/${school.id}/?year=${year}`} prefetch={false} onNavigate={close}>
                  <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} size="lg" />
                  <b>{school.name}</b>
                  <small>{[school.location, schoolCategoryOf(school)].filter(Boolean).join(' · ')}</small>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!majorId && row('招生专业', (item) => item.count ? item.count + ' 个' : '无记录')}
          {row('总计划（人）', (item, i) => item.total != null ? (
            <div className="compare-total">
              {formatNumber(item.total)}
              {maximum > 0 && (
                <span aria-hidden><i style={{ width: 100 * item.total / maximum + '%', backgroundColor: schoolColor(schools[i].name) }} /></span>
              )}
            </div>
          ) : item.count ? '—' : <small>{majorId ? '未见该专业' : '无招生记录'}</small>)}
          {row('普通计划（人）', (item) => formatNumber(item.regular))}
          {row('普通报名（人）', (item) => formatNumber(item.applicants))}
          {row('计划报名比', (item) => (
            <>
              <b className="text-primary">{formatPercent(item.ratePct)}</b>
              {item.partial && <small>可比 {item.sample} 个专业</small>}
            </>
          ))}
          {columns.some((item) => item.admitted != null) &&
            row('录取公示（人）', (item) => formatNumber(item.admitted))}
          {majorId && (
            <>
              {row('考试科目', (item) => item.courses.length ? (
                <div className="compare-exams">{item.courses.map((name) => <span key={name}>{name}</span>)}</div>
              ) : null)}
              {row('考试满分', (item) => formatNumber(item.examTotal))}
              {row('普通最低分', (item) => formatNumber(item.score))}
            </>
          )}
          {(majorId || showFees || year === 2026) && row('学费（元/年）', (item, i) =>
            formatRange(item.tuition ?? (!majorId && year === 2026 && item.count ? schools[i].tuitionRange : null)))}
          {year === 2026 && row('住宿费（元/年）', (item, i) => formatRange(item.count ? schools[i].dormFeeRange : null))}
        </tbody>
      </table>
      <p>{columns.some((item) => item.regularOnly) ? '该年院校表的计划栏只列普通考生，未用普通计划代替全校总计划。' : !majorId && '全校计划含未分配到专业的名额。'}计划报名比 = 可比普通计划 ÷ 普通报名人数，不能代表实际录取率。
        {partial && '仅计算两项均已公布且大于零的专业。'}
        {majorId && '各校试卷和总分不同，最低分仅供校内参考。'}
        {'“—”表示缺少数据。'}</p>
    </div>
  );
}
