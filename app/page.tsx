import { readAnnual, readInsights, readMajors, readSchools, readVocationalCatalog } from '@/lib/zsb/server';
import { HomeContent } from '@/components/home/home-content';
import { JsonLd } from '@/components/seo/json-ld';
import { buildFaqJsonLd, buildPageMetadata, SITE_DEFAULT_TITLE, SITE_DESCRIPTION, SITE_KEYWORDS } from '@/lib/seo';

export const metadata = buildPageMetadata({
  path: '/',
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  ogTitle: SITE_DEFAULT_TITLE,
});

const HOME_FAQS = [
  {
    question: '2027 年湖北省普通专升本什么时候报名和考试？',
    answer: '按近三年湖北省教育厅节奏，简章通常于 2 月底至 3 月初发布，3 月中旬在省专升本报名平台填报志愿，4 月中下旬举行全省统一公共课与院校专业课考试，5—6 月公示拟录取名单与补录。具体日程以 2027 年官方公告为准。',
  },
  {
    question: '湖北专升本可以同时报考几所院校和专业？',
    answer: '湖北省普通专升本实行“1 校 1 专业”单志愿报考规则，每名考生只能填报 1 所高校的 1 个本科专业；网报期间每日公示各校各专业报名人数，因此可先通过同考专业课匹配备选池。',
  },
  {
    question: '专科专业怎么查询湖北专升本可以报考哪些本科专业和院校？',
    answer: '进入本站「查可报专业」页面，按教育部高职专科标准目录输入专科专业名称，即可自动区分「专业明确可报」「所属大类覆盖」「不限专业」三类计划，并查看历年招生计划、网报人数、计划报名比、考试科目与参考教材。',
  },
  {
    question: '湖北专升本 2026 年共有多少所公办和民办高校招生？',
    answer: '2026 年湖北省共有 48 所本科高校招收普通专升本（其中公办高校 17 所、民办高校 31 所），本站同时收录了 2016—2026 年全部 53 所历年招生高校与 203 个本科专业的完整档案。',
  },
];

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

  return (
    <>
      <JsonLd data={buildFaqJsonLd(HOME_FAQS)} />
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
        timeline2027={insights.timeline2027}
        topMajors2026={insights.topMajors2026}
        guidance2027={insights.guidance2027}
      />
    </>
  );
}
