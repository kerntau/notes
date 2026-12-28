'use client';

import Link from 'next/link';
import { formatAnnualFee } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type PlanRow } from '@/lib/zsb/query';
import { Button } from '@/components/ui/button';
import { Details } from '@/components/ui/details';

import { Panel } from '@/components/ui/panel';
import { Banknote, BedDouble, FileText } from '@/components/ui/icons';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { RichLine } from '@/components/ui/rich-text';

function TuitionList({ rows, year }: { rows: PlanRow[]; year: number }) {
  const amounts = new Map<number, PlanRow[]>();
  for (const row of rows) {
    const { tuitionNum } = row;
    if (tuitionNum == null) continue;
    const majors = amounts.get(tuitionNum) ?? [];
    majors.push(row);
    amounts.set(tuitionNum, majors);
  }
  if (!amounts.size) return null;
  const groups = [...amounts.entries()].sort(([a], [b]) => a - b);
  return (
    <Panel title={year + ' 年分专业学费'}>
      <ul className="divide-y divide-border">
        {groups.map(([fee, majors]) => (
          <li key={fee}>
            <Details inline defaultIsOpen={amounts.size === 1} trigger={
              <span className="tnum flex items-center justify-between gap-2 text-base">
                <strong className="font-semibold text-primary">{formatAnnualFee(fee)}</strong>
                <span className="text-sm text-muted-foreground">{majors.length} 个专业</span>
              </span>
            }>
              <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                {majors.map((row) => (
                  <li key={row.majorId}>
                    <Link prefetch={false} href={`/majors/${row.majorId}/?year=${year}`}
                      className="flex min-h-11 items-center text-sm text-secondary-foreground hover:text-primary">{row.major}</Link>
                  </li>
                ))}
              </ul>
            </Details>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** 年度估算与一次性费用分开展示，未公布的住宿费用单独提示。 */
export function TabCampusCost({
  entity,
  profile,
  rows,
  year,
  latestYear,
  onLatest,
}: {
  latestYear: number;
  onLatest: () => void;
  rows: PlanRow[];
  year: number;
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
}) {
  if (year !== latestYear) {
    const amounts = rows.flatMap(({ tuitionNum }) => tuitionNum == null ? [] : [tuitionNum]);
    const descriptions = [...new Set(rows.flatMap(({ tuition, tuitionNum }) => tuition && tuitionNum == null ? [tuition] : []))];
    return (
      <div className="school-columns grid items-start lg:grid-cols-2">
        <Panel title={year + ' 年收费记录'}>
          <p className="mb-2 text-md font-semibold">
            {amounts.length ? formatAnnualFee([Math.min(...amounts), Math.max(...amounts)]) : '当年未收录分专业学费金额'}
          </p>
          {descriptions.map((line) => <p key={line} className="mb-2 text-secondary-foreground">{line}</p>)}
          <p className="mb-4 text-sm text-muted-foreground">未收录该年度的住宿收费及校区分配信息。校区和费用可能随年份调整。</p>
          <Button type="button" variant="outline" onClick={onLatest}>查看 {latestYear} 年费用与校区</Button>
        </Panel>
        <TuitionList rows={rows} year={year} />
      </div>
    );
  }
  const costLines = profile?.sections.cost ?? [];
  const campusLines = profile?.sections.campus ?? [];

  const dorm = entity.isActive2026 ? profile?.dormFeeRange ?? entity.dormFeeRange : null;
  const estimate = entity.estimatedAnnualCostRange ?? entity.tuitionRange;
  const tuitionDisplay = formatAnnualFee(entity.tuitionRange) || entity.latestTuitionText || '未收录专业学费，请以当年招生简章为准';
  const fees = [
    { title: '专业学费', icon: Banknote, content: tuitionDisplay },
    { title: '住宿费与规格', icon: BedDouble, content: profile?.dormSummary || entity.dormSummary || formatAnnualFee(dorm) || '简章未单列具体金额' },
    { title: '报名考试费', icon: FileText, content: profile?.applicationFee || entity.applicationFee || '按省教育厅当年统一标准执行' },
  ];

  return (
    <div className="school-columns grid items-start lg:grid-cols-12">
      <Panel className="lg:col-span-5">
        <div className="border-b border-border pb-4">
          <h2 className="text-md font-semibold sm:text-title">
            {year} 年{estimate ? (dorm ? '学费与住宿费' : '学费') : dorm ? '住宿费' : '费用与住宿'}
          </h2>
          {(estimate || dorm) && (
            <p className="tnum mt-2 text-xl font-bold text-primary sm:text-2xl">
              {formatAnnualFee(estimate ?? dorm)}
            </p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">
            {estimate
              ? (dorm ? '按收录的学费和住宿费区间估算，不含一次性费用。' : '未计住宿费，宿舍收费以学校通知为准。')
              : dorm ? '仅列住宿费，专业学费见学校当年收费说明。' : '学费与住宿费以当年招生简章和报到通知为准。'}
          </p>
        </div>
        <dl className="tnum divide-y divide-[var(--c-border)]">
          {fees.map(({ title, icon: Icon, content }) => (
            <div key={title} className="space-y-1 py-3 last:pb-0">
              <dt className="flex items-center gap-2 font-semibold text-[var(--c-fg)]">
                <Icon size={17} className="text-[var(--c-accent)]" aria-hidden />{title}
              </dt>
              <dd className="pl-6 text-base leading-7 text-[var(--c-fg-sub)]"><RichLine text={content} /></dd>
            </div>
          ))}
        </dl>
      </Panel>
      <div className="min-w-0 space-y-3 lg:col-span-7 lg:space-y-5">
        <TuitionList rows={rows} year={year} />
        <Panel
          title="收费说明"
          extra={<span className="text-sm text-[var(--c-muted-fg)]">{schoolCategoryOf(entity)}收费标准</span>}
        >
          {costLines.length > 0 ? (
            <div className="space-y-3 text-base leading-7 text-[var(--c-fg-sub)]">
              {costLines.map((line, idx) => (
                <p key={idx}><RichLine text={line} /></p>
              ))}
            </div>
          ) : (
            <p className="text-base text-[var(--c-muted-fg)]">学费以学校最新招生简章与新生报到须知为准。</p>
          )}
        </Panel>

        <Panel
          title="校区与报到"
          extra={entity.location && <span className="text-sm text-[var(--c-muted-fg)]">{entity.location}</span>}
        >
          <div className="space-y-3.5 text-base leading-7 text-[var(--c-fg-sub)]">
            {(profile?.address || entity.address || profile?.complaintContact) && (
              <div className="space-y-1.5 border-b border-[var(--c-border)] pb-3 text-base leading-5">
                {(profile?.address || entity.address) && (
                  <p className="text-[var(--c-fg)]">
                    <span className="text-[var(--c-muted-fg)]">主校区地址　</span>
                    {profile?.address || entity.address}
                  </p>
                )}
                {profile?.complaintContact && (
                  <p className="text-[var(--c-fg-sub)]">
                    <span className="text-[var(--c-muted-fg)]">监督与联系　</span>
                    {profile.complaintContact}
                  </p>
                )}
              </div>
            )}
            {campusLines.length > 0 ? (
              <div className="space-y-3">
                {campusLines.map((line, idx) => (
                  <p key={idx}><RichLine text={line} /></p>
                ))}
              </div>
            ) : (
              <p className="text-[var(--c-muted-fg)]">校区安排请以学校报到通知为准。</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
