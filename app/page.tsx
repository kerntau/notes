import { readAnnual, readInsights, readMajors, readSchools, readVocationalCatalog } from '@/lib/zsb/server';
import { HomeContent } from '@/components/home/home-content';

export default function HomePage() {
  const annual = readAnnual();
  const schools = readSchools();
  const majors = readMajors();
  const insights = readInsights();
  const vocCatalog = readVocationalCatalog();

  const latest = annual[annual.length - 1] ?? null;
  const latestYear = latest?.year ?? 2026;
  const firstYear = annual[0]?.year ?? 2016;
  const majorsCount = majors.length;
  const vocCount = vocCatalog.count || vocCatalog.items.length;
  const activeSchoolsCount = latest?.schoolsTotal ?? schools.filter((s) => s.isActive2026).length;
  const lineSchoolsCount = insights.scores2026?.schoolLines.length ?? activeSchoolsCount;

  const slimSchools = schools.map((s) => ({
    id: s.id,
    name: s.name,
    badge: s.badge,
    type: s.type,
    location: s.location,
    isActive2026: s.isActive2026,
    latestMajorCount: s.latestMajorCount,
    latestPlan: s.latestPlan,
    latestApplicants: s.latestApplicants,
    latestPlanRate: s.latestPlanRate,
    tuitionRange: s.tuitionRange,
    scoreMinRange2026: s.scoreMinRange2026 ?? null,
  }));

  const slimAnnual = annual.map((r) => ({
    year: r.year,
    planTotal: r.planTotal,
    applicantsTotal: r.applicantsTotal,
    planRegularPublic: r.planRegularPublic,
    planRegularPrivate: r.planRegularPrivate,
    publicSharePct: r.publicSharePct,
  }));

  const wallSchools = slimSchools
    .filter((s) => s.isActive2026)
    .map((s) => ({ id: s.id, name: s.name, badge: s.badge, type: s.type }));

  return (
    <HomeContent
      latestYear={latestYear}
      firstYear={firstYear}
      annualCount={annual.length}
      majorsCount={majorsCount}
      vocCount={vocCount}
      activeSchoolsCount={activeSchoolsCount}
      totalSchoolsCount={schools.length}
      lineSchoolsCount={lineSchoolsCount}
      latest={
        latest
          ? {
              year: latest.year,
              publicSchools: latest.publicSchools,
              privateSchools: latest.privateSchools,
              planTotal: latest.planTotal,
              applicantsTotal: latest.applicantsTotal,
              admitRatePublic: latest.admitRatePublic,
              admitRatePrivate: latest.admitRatePrivate,
              publicSharePct: latest.publicSharePct,
              suppPlan: latest.suppPlan,
            }
          : null
      }
      slimSchools={slimSchools}
      slimAnnual={slimAnnual}
      wallSchools={wallSchools}
      timeline2027={insights.timeline2027}
      topMajors2026={insights.topMajors2026}
      guidance2027={insights.guidance2027}
    />
  );
}
