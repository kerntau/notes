'use client';

import { useMemo, useState } from 'react';
import { FilterOptions } from '@/components/ui/filter-options';
import { Panel } from '@/components/ui/panel';
import { StatusTag } from '@/components/ui/status-tag';
import { Alert } from '@/components/ui/alert';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { CHART_COLORS, formatNumber as fmt, formatPercent, POLICY_MARK_LINES } from '@/lib/zsb/metrics';
import { RichLine } from '@/components/ui/rich-text';
import { SimpleChart, type SeriesInput } from '@/components/ui/simple-chart';
import { TrendYear } from '@/components/ui/trend-year';

type HistoryView = 'chart' | 'total' | 'table';

/** 招生趋势和逐年数值共用学校口径，表格按年份倒序展示。 */
export function TabHistory({
  entity,
  profile,
  year,
  setYear,
  onVisit,
}: {
  year: number;
  setYear: (year: number) => void;
  onVisit: (year: number) => void;
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
}) {
  const entries = useMemo(() => entity.years.map((y) => ({
    year: y, ...entity.admissionsByYear[y], original: entity.applicantsByYear[y] ?? null,
  })), [entity]);
  const hasApplicants = entries.some((entry) => entry.applicants != null);
  const canShowTotal = entries.some((entry) => entry.total != null);
  const [view, setView] = useState<HistoryView>(hasApplicants || !canShowTotal ? 'chart' : 'total');
  const series = useMemo<SeriesInput[]>(() => {
    if (view === 'total') return [{
      name: '全校总计划', data: entries.map((entry) => entry.total), color: CHART_COLORS.plan, type: 'bar',
    }];
    const regular: SeriesInput = {
      name: '普通计划', data: entries.map((entry) => entry.regular), color: CHART_COLORS.plan, type: 'bar',
    };
    return hasApplicants ? [regular, {
      name: '普通报名', data: entries.map((entry) => entry.applicants), type: 'line', color: CHART_COLORS.applicants,
    }] : [regular];
  }, [entries, hasApplicants, view]);

  const historyLines = profile?.sections.history ?? [];
  const admissionLines = profile?.sections.admissionNotes ?? [];
  const discrepancyNotes = profile?.sections.discrepancyNotes ?? [];

  return (
    <div className="space-y-3 sm:space-y-5">
      {!entity.isActive2026 && (
        <Alert
          status="info"
          title={
            <span className="text-sm">
              <strong>学校停招说明　</strong>该校普通专升本最后招生年份为 {entity.lastYear ?? '—'} 年。“停止普通专升本招生”仅指未列入当年湖北省普通专升本招生院校名单，不等同于学校停办或停止普通全日制本科招生。
            </span>
          }
        />
      )}

      <div className={entity.transitions.length > 0 ? 'school-columns grid lg:grid-cols-12' : ''}>
        {entries.length > 0 && (
          <div className={entity.transitions.length > 0 ? 'min-w-0 lg:col-span-8' : ''}>
            <Panel title="历年招生" extra={
              entries.length > 1 && (
                <FilterOptions<HistoryView> label="招生趋势展示方式" value={view} onChange={setView}
                  options={[
                    { value: 'chart', label: '普通考生' },
                    ...(canShowTotal ? [{ value: 'total' as const, label: '全校计划' }] : []),
                    { value: 'table', label: '逐年数据' },
                  ]} />
              )
            }>
              {view === 'table' || entries.length === 1 ? (
                <>
                  <table className="school-years tnum" aria-label="历年招生与报名人数">
                    <thead>
                      <tr><th scope="col">年份</th><th scope="col">总计划</th><th scope="col">普通计划</th>
                        <th scope="col">普通报名</th><th scope="col">计划报名比</th>
                        <th scope="col" className="hidden sm:table-cell">校表报名</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.slice().reverse().map((entry) => (
                        <tr key={entry.year} aria-current={year === entry.year ? 'date' : undefined}>
                          <th scope="row">
                            <button type="button" aria-label={entry.year + ' 年招生专业'} onClick={() => onVisit(entry.year)}>{entry.year}</button>
                          </th>
                          <td>{fmt(entry.total)}</td><td>{fmt(entry.regular)}</td><td>{fmt(entry.applicants)}</td>
                          <td>{formatPercent(entry.ratePct)}</td><td className="hidden sm:table-cell">{fmt(entry.original)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 text-caption text-muted-foreground">人数单位为人。点年份查看招生专业。<span className="hidden sm:inline">校表报名是院校表原值，各年考生类型不同，单列供查阅。</span></p>
                </>
              ) : (
                <>
                  <SimpleChart range height={246} markLines={POLICY_MARK_LINES} xData={entity.years} series={series}
                    activeYear={year} onYearSelect={(next) => { if (entity.years.includes(next)) setYear(next); }} />
                  <TrendYear years={entity.years} year={year} label={view === 'total' ? '总计划' : '普通计划'}
                    plan={view === 'total' ? entity.admissionsByYear[year]?.total : entity.admissionsByYear[year]?.regular}
                    target="专业" onChange={setYear} onVisit={onVisit} />
                </>
              )}
              <p className="mt-3 text-caption leading-relaxed text-muted-foreground">
                {view !== 'total' && '普通数据优先使用同年院校表中明确分列的计划和报名，其余按可比专业统计。'}
                {view !== 'chart' && entries.some((entry) => entry.regularOnly) && '2022、2024 年院校表只列普通计划，总计划留空。'}
              </p>
            </Panel>
          </div>
        )}

        {entity.transitions.length > 0 && (
          <div className="min-w-0 lg:col-span-4">
            <Panel title="招生变动" className="h-full">
              <ul className="divide-y divide-[var(--c-border)]">
                {entity.transitions.map((tr, idx) => (
                  <li key={`${tr.year}-${idx}`} className="py-3 text-sm first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className="tnum font-bold text-[var(--c-fg)]">{tr.year ?? '—'} 年</span>
                      <StatusTag
                        color={tr.event === '停招' ? 'red' : tr.event === '转设' || tr.event === '更名' ? 'orange' : 'blue'}
                        className="m-0 text-sm"
                      >
                        {tr.event}
                      </StatusTag>
                    </div>
                    <p className="mt-1.5 leading-5 text-[var(--c-fg-sub)]">{tr.detail}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        )}
      </div>

      <div className="school-columns grid items-start border-t border-border pt-6 lg:grid-cols-2">
        {historyLines.length > 0 && (
          <Panel title="学校沿革" className="lg:order-last">
            <ol className="relative space-y-3 border-l border-[var(--c-border-strong)] pl-4 text-base leading-7 text-[var(--c-fg-sub)]">
              {historyLines.map((item, idx) => (
                <li key={idx} className="relative">
                  <span
                    aria-hidden
                    className="absolute -left-[21px] top-2.5 h-2 w-2 rounded-full border-2 border-[var(--c-card)] bg-[var(--c-accent)]"
                  />
                  <RichLine text={item} />
                </li>
              ))}
            </ol>
          </Panel>
        )}

        {admissionLines.length > 0 && (
          <Panel title="历年分数线与录取规则">
            <div className="space-y-2.5 text-base leading-7 text-[var(--c-fg-sub)]">
              {admissionLines.map((line, idx) =>
                line.startsWith('【') && line.endsWith('】') ? (
                  <h4 key={idx} className="pt-2 text-sm font-semibold tracking-wide text-[var(--c-fg)] first:pt-0">
                    {line.slice(1, -1)}
                  </h4>
                ) : (
                  <p key={idx}><RichLine text={line} /></p>
                ),
              )}
            </div>
          </Panel>
        )}
      </div>

      {discrepancyNotes.length > 0 && (
        <Panel title="历年数据说明">
          <ul className="list-disc space-y-1.5 pl-4 text-base leading-6 text-[var(--c-fg-sub)]">
            {discrepancyNotes.map((n, i) => (
              <li key={i}><RichLine text={n} /></li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
