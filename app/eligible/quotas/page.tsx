import { QuotaTable } from '@/components/eligible/quota-table';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell } from '@/components/ui/page-shell';
import { provinceQuotas, schoolQuotas, totalsFor } from '@/lib/zsb/quotas';
import { readAnnual, readPlansByYear, readSchools } from '@/lib/zsb/server';

import { pageMetadata, StructuredData } from '@/lib/zsb/seo';

export const metadata = pageMetadata({
  path: '/eligible/quotas/',
  title: '2026 湖北专升本各院校招生计划与分类名额',
  description: '对照湖北专升本 48 所院校的普通、专项、退役大学生士兵和技能大赛免试计划。省级汇总、学校计划和分专业名额分开列示。',
});

/** 校级计划保留独立的查询地址，便于从未分列名额的专业追溯到学校。 */
export default function QuotaPage() {
  const annual = readAnnual().find((row) => row.year === 2026)!;
  const schools = schoolQuotas(readSchools(), readPlansByYear(2026));
  return (
    <PageShell width="wide" className="quota-page">
      <StructuredData path="/eligible/quotas/" name="2026 年各校招生计划" parents={[["查可报", "/eligible/"]]}
        schema={{ '@type': 'Dataset', name: '2026 年湖北专升本各校招生计划', description: '48 所院校的普通、专项、退役士兵及技能大赛免试招生名额，区分省级汇总、校级计划和分专业小计。', temporalCoverage: '2026', spatialCoverage: '湖北省' }} />
      <PageHeader title="2026 年各校招生计划"
        breadcrumb={[{ label: '查可报', href: '/eligible/' }, { label: '分类招生计划' }]} />
      <QuotaTable schools={schools} province={provinceQuotas(annual)}
        institutions={totalsFor(schools.map((item) => item.quota))} listed={totalsFor(schools.map((item) => item.listed))} />
      <div className="space-y-2 border-t border-border pt-4 text-caption leading-relaxed text-muted-foreground">
        <p>各项人数均按原表汇总。年度与院校资料来源、计划调整时间可能不同，未分到专业的名额不计入专业小计。横线表示未单列，0 表示已明确为零。</p>
        <p>普通考生、专项计划考生、退役大学生士兵及技能大赛免试考生须符合各自的报考条件。点击校名可查招生简章和分专业报考要求。</p>
        {annual.docUrl && <a href={annual.docUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium text-primary">湖北省教育厅 · 2026 年普通专升本工作通知</a>}
      </div>
    </PageShell>
  );
}
