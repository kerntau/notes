'use client';

import { useMemo } from 'react';
import type { ProfileMethodology, SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import type { PlanRow } from '@/lib/zsb/query';
import { useUrlParams } from '@/lib/use-url-params';
import { PageShell } from '@/components/ui/page-shell';
import { SectionTabs } from '@/components/ui/section-tabs';
import { SchoolHero } from './detail/school-hero';
import { TabOverview } from './detail/tab-overview';
import { TabMajors } from './detail/tab-majors';
import { TabCampusCost } from './detail/tab-campus-cost';
import { TabHistory } from './detail/tab-history';
import { TabSources } from './detail/tab-sources';

const TAB_DEFAULTS = { tab: 'overview' };
const VALID_TABS = new Set(['overview', 'majors', 'cost', 'history', 'sources']);

export function SchoolDetail({
  entity,
  profile,
  methodology,
  latestYear,
  plansByYear,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  methodology: ProfileMethodology | null;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { params, update } = useUrlParams(TAB_DEFAULTS);
  const activeTab = VALID_TABS.has(params.tab) ? params.tab : 'overview';

  const latestMajorsSum = useMemo(
    () => (plansByYear[latestYear] ?? []).reduce((s, r) => s + (r.planTotalNum ?? 0), 0),
    [plansByYear, latestYear],
  );
  const unallocatedDiff =
    entity.latestPlan != null && latestMajorsSum > 0 && entity.latestPlan > latestMajorsSum
      ? entity.latestPlan - latestMajorsSum
      : 0;

  const sourcesCount = profile?.sources.length ?? entity.sourcesCount ?? 0;

  return (
    <div>
      <SchoolHero entity={entity} profile={profile} latestYear={latestYear} />

      <PageShell width="wide" className="space-y-5 py-5 sm:py-7">
        <SectionTabs
          ariaLabel="院校档案分区"
          activeKey={activeTab}
          onChange={(key) => update({ tab: key })}
          items={[
            { key: 'overview', label: '概览与报考提示', mobileLabel: '概览提示' },
            { key: 'majors', label: '招生专业与历年矩阵', mobileLabel: '招生专业', count: entity.latestMajorCount },
            { key: 'cost', label: '学费住宿与校区', mobileLabel: '学费校区' },
            { key: 'history', label: '历史沿革与分数实录', mobileLabel: '沿革分数' },
            { key: 'sources', label: '官方来源', mobileLabel: '官方来源', count: sourcesCount },
          ]}
        />

        {activeTab === 'overview' && (
          <TabOverview
            entity={entity}
            profile={profile}
            latestYear={latestYear}
            unallocatedDiff={unallocatedDiff}
          />
        )}
        {activeTab === 'majors' && (
          <TabMajors
            entity={entity}
            latestYear={latestYear}
            plansByYear={plansByYear}
          />
        )}
        {activeTab === 'cost' && <TabCampusCost entity={entity} profile={profile} />}
        {activeTab === 'history' && <TabHistory entity={entity} profile={profile} />}
        {activeTab === 'sources' && <TabSources profile={profile} methodology={methodology} />}
      </PageShell>
    </div>
  );
}
