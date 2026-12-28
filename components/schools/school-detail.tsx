'use client';

import { formatNumber } from '@/lib/zsb/metrics';
import { AdmissionContext } from '@/components/ui/admission-details';
import { useMemo, type CSSProperties } from 'react';
import { schoolColor } from './school-color';
import { unpackYears, type packPlans } from '@/lib/zsb/plan-archive.mjs';
import './school.css';
import type { ProfileMethodology, SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { buildItems, type PlanRow } from '@/lib/zsb/query';
import { compareSchools } from '@/lib/zsb/school-comparison';
import { useAdmissionView } from '@/lib/zsb/use-admission-view';
import { SectionTabs } from '@/components/ui/section-tabs';
import { SchoolHero } from './detail/school-hero';
import { TabOverview } from './detail/tab-overview';
import { TabMajors } from './detail/tab-majors';
import { TabCampusCost } from './detail/tab-campus-cost';
import { TabHistory } from './detail/tab-history';
import { TabSources } from './detail/tab-sources';

const VALID_TABS = new Set(['overview', 'majors', 'cost', 'history', 'sources']);

/** 默认直达招生专业，兼容学校概览、费用、历史和来源的分享链接。 */
export function SchoolDetail({
  entity,
  profile,
  methodology,
  latestYear,
  archive,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  methodology: ProfileMethodology | null;
  latestYear: number;
  archive: ReturnType<typeof packPlans>;
}) {
  const plansByYear = useMemo<Record<number, PlanRow[]>>(() => unpackYears(archive), [archive]);
  const view = useAdmissionView(plansByYear, latestYear);
  const activeTab = VALID_TABS.has(view.tab) ? view.tab : 'majors';

  const headerYear = view.selectedYear;
  const record = entity.admissionsByYear[headerYear];
  const summary = useMemo(() => {
    const records = buildItems(plansByYear[headerYear] ?? [], headerYear, 'all', '');
    return compareSchools(records, [entity], headerYear, '')[0];
  }, [plansByYear, headerYear, entity]);

  const latestMajorsSum = useMemo(
    () => (plansByYear[latestYear] ?? []).reduce((s, r) => s + (r.planTotalNum ?? 0), 0),
    [plansByYear, latestYear],
  );
  const unallocatedDiff =
    entity.latestPlan != null && latestMajorsSum > 0 && entity.latestPlan > latestMajorsSum
      ? entity.latestPlan - latestMajorsSum
      : 0;

  return (
    <div className="school-profile flex min-w-0 flex-col gap-2 sm:gap-4" style={{ '--school-color': schoolColor(entity.name) } as CSSProperties}>
      <SchoolHero track={view.candidate.track} rows={plansByYear[headerYear] ?? []} entity={entity} profile={profile} year={headerYear} chooseYear={view.setSelectedYear} summary={summary} showHistory={() => {
        view.setTab('history');
        requestAnimationFrame(() => {
          const history = document.querySelector<HTMLElement>('.school-chapters[data-state="active"]');
          history?.focus({ preventScroll: true });
          history?.scrollIntoView({ block: 'start' });
        });
      }} />
      <AdmissionContext view={view} />
      {record?.regularOnly && (
        <p className="tnum text-caption leading-relaxed text-secondary-foreground">
          {headerYear} 年院校表仅列普通计划。{record.listed != null && <>分专业表合计 {formatNumber(record.listed)} 人，范围不同。</>}
          {record.otherSource && <> 补充资料记载“{record.otherSource}”。</>}
        </p>
      )}
      {record?.schoolRegular != null && <p className="tnum text-caption leading-relaxed text-secondary-foreground">普通计划按分专业表汇总，院校表记录为 {formatNumber(record.schoolRegular)} 人。</p>}
      {record?.listed != null && record.total != null && record.listed > record.total && (
        <p className="tnum text-caption text-secondary-foreground">不同来源数字有差异。院校表总计划 {formatNumber(record.total)} 人，分专业表合计 {formatNumber(record.listed)} 人。</p>
      )}
      {(view.candidate.track === 'all' || view.candidate.track === 'regular') && summary.partial && <p className="text-caption text-muted-foreground">普通计划报名比按有可比数据的 {summary.sample} 个专业计算。</p>}
      <SectionTabs
        ariaLabel="院校档案分区"
        className="sticky top-[var(--header-h)] z-20 border-border bg-background/95 backdrop-blur-md"
        panelClassName={activeTab === 'majors' ? 'pt-3 sm:pt-4' : 'school-chapters'}
        activeKey={activeTab}
        onChange={view.setTab}
        items={[
          { key: 'majors', label: '招生专业', mobileLabel: '专业' },
          { key: 'overview', label: '学校概览', mobileLabel: '概览' },
          { key: 'cost', label: '学费与校区', mobileLabel: '费用' },
          { key: 'history', label: '历年招生与分数', mobileLabel: '历年' },
          { key: 'sources', label: '公告与来源', mobileLabel: '来源' },
        ]}
      >
        {activeTab === 'overview' && (
          <TabOverview
            entity={entity}
            profile={profile}
            latestYear={latestYear}
            selectedYear={headerYear}
            onLatest={() => view.setSelectedYear(latestYear)}
            unallocatedDiff={unallocatedDiff}
          />
        )}
        {activeTab === 'majors' && (
          <TabMajors
            view={view}
            latestYear={latestYear}
            plansByYear={plansByYear}
          />
        )}
        {activeTab === 'cost' && <TabCampusCost entity={entity} profile={profile} rows={plansByYear[headerYear] ?? []} year={headerYear} latestYear={latestYear} onLatest={() => view.setSelectedYear(latestYear)} />}
        {activeTab === 'history' && (
          <TabHistory entity={entity} profile={profile} year={view.selectedYear} setYear={view.setSelectedYear} onVisit={(year) => {
            view.selectBar(year);
            window.scrollTo({ top: 0 });
          }} />
        )}
        {activeTab === 'sources' && <TabSources profile={profile} methodology={methodology} />}
      </SectionTabs>
    </div>
  );
}
