import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import { RichLine } from '@/components/ui/rich-text';
import type { AnnualRow } from '@/lib/zsb/data';
import { formatNumber as fmt, formatPercent, percentOf } from '@/lib/zsb/metrics';
import type { PlanRow } from '@/lib/zsb/query';

/** 同类计划和报名相除。单列实际录取数的年份再计算全体实际录取率。 */
export function AnnualFigures({ record }: { record: AnnualRow }) {
  const ordinaryRatio = percentOf(record.planRegular, record.applicantsRegular);
  const admissionRate = percentOf(record.admittedTotal, record.applicantsTotal);
  const metrics = [
    ['公办院校', record.publicSchools, ' 所'], ['民办院校', record.privateSchools, ' 所'],
    ['普通计划', record.planRegular, ' 人'], ['专项计划', record.planSpecial, ' 人'],
    ['退役计划', record.planVeteran, ' 人'], ['技能免试计划', record.planSkill, ' 人'],
    ['普通报名', record.applicantsRegular, ' 人'], ['普通计划报名比', ordinaryRatio, '%'],
    ['实际录取人数', record.admittedTotal, ' 人'], ['全体实际录取率', admissionRate, '%'],
    ['补录计划', record.suppPlan, ' 人'], ['补录报名', record.suppApplicants, ' 人'],
  ] as const;
  return (
    <>
      <dl className="archive-figures tnum">
        {metrics.map(([label, value, unit]) => value != null && (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{unit === '%' ? formatPercent(value) : fmt(value) + unit}</dd>
          </div>
        ))}
      </dl>
      {(ordinaryRatio != null || admissionRate != null || record.dataNote) && (
        <p className="archive-note">
          {ordinaryRatio != null && '普通计划报名比为普通计划人数除以普通报名人数。'}
          {admissionRate != null && '实际录取人数采用第三方汇总，实际录取率按全体录取与报名人数估算。'}
          {record.dataNote && <RichLine text={record.dataNote} />}
        </p>
      )}
      {record.year === 2026 && (
        <Link prefetch={false} href="/eligible/quotas/">各校分类名额与省级汇总<ArrowRight size={15} /></Link>
      )}
    </>
  );
}

/** 只比较当年分到具体专业的计划，跳转详情时固定年份和对应院校或专业。 */
export function LargestPlans({ year, plans }: { year: number; plans: PlanRow[] }) {
  const ranked = plans.filter((row) => row.planTotalNum != null && row.planTotalNum > 0)
    .sort((a, b) => b.planTotalNum! - a.planTotalNum!).slice(0, 6);
  if (!ranked.length) return null;
  const query = `?year=${year}&track=all&allMajors=1&q=`;
  return (
    <table className="archive-plans">
      <caption>分专业名额较多的院校与专业</caption>
      <thead>
        <tr><th scope="col">招生院校</th><th scope="col">本科专业</th><th scope="col">计划（人）</th></tr>
      </thead>
      <tbody>
        {ranked.map((row) => (
          <tr key={row.schoolId + '-' + row.majorId}>
            <th scope="row">
              <Link prefetch={false} href={`/schools/${row.schoolId}/${query}${encodeURIComponent(row.major)}`}>{row.school}</Link>
            </th>
            <td><Link prefetch={false} href={`/majors/${row.majorId}/${query}${encodeURIComponent(row.school)}`}>{row.major}</Link></td>
            <td>{fmt(row.planTotalNum)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
