import { PageShell } from '@/components/page-shell';
import { EligibleExplorer } from '@/components/eligible/eligible-explorer';
import { EligibleGuide } from '@/components/seo/page-guides';
import { JsonLd } from '@/components/seo/json-ld';
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  type FaqEntry,
} from '@/lib/seo';
import { readAnnual, readMajors, readSchools, readVocationalCatalog } from '@/lib/zsb/server';

export const metadata = buildPageMetadata({
  path: '/eligible/',
  title: '查可报',
  ogTitle: '按专科查可报专业与院校 · 2027 湖北专升本招考实录',
  description:
    '按教育部 2021 高职专科标准目录精准匹配 2027 湖北专升本可报本科专业与高校：区分专业明确可报、所属大类覆盖、不限专业三类计划，附历年计划人数、网报人数、计划报名比、考试科目与参考教材。',
  keywords: ['湖北专升本查可报', '专科查本科专业', '湖北专升本报考条件', '湖北专升本专业对照表', '不限专业专升本'],
});

const ELIGIBLE_FAQS: FaqEntry[] = [
  {
    question: '湖北专升本「明确可报」「所属大类覆盖」「不限专业」有什么区别？',
    questionEn: 'What is the difference between Direct Match, Category Coverage, and Open-Major?',
    answer:
      '「明确可报」指高校招生简章直接列出你的专科专业名称或代码；「所属大类覆盖」指简章按教育部高职专业大类或专业类招生且覆盖你的专科；「不限专业」则对所有高职专科专业开放，常用于跨专业报考或兜底备选。',
    answerEn:
      'Direct Match means your exact associate major appears in the admissions guide; Category Coverage means your MOE vocational class is permitted; Open-Major accepts any associate major.',
  },
  {
    question: '湖北专升本可以跨专业报考公办本科院校吗？',
    questionEn: 'Can I switch majors and apply to public universities in Hubei?',
    answer:
      '公办本科院校普遍要求专科与本科专业相同或相近，仅极少数文管类专业允许较大范围报考；跨专业通常需筛选「所属大类覆盖」或「不限专业」计划（民办院校居多），具体以目标高校当年简章对照表为准。',
    answerEn:
      'Most public universities require same or closely related majors. Cross-major applicants usually target Category-Covered or Open-Major programs (predominantly private universities).',
  },
  {
    question: '为什么同一个本科专业在不同高校的考试科目和教材不一样？',
    questionEn: 'Why do exam subjects and textbooks differ across schools for the same major?',
    answer:
      '湖北省普通专升本公共课（大学英语 100 分）全省统考，但专业课由各招生高校自主命题、自定参考教材与分值（常见 100—300 分）。使用本站「同考专业课」筛选可找出考同一门专业课的备选院校。',
    answerEn:
      'College English (100 pts) is unified provincially, while each university designs its own major exam, scoring scale, and textbooks. Use the exam subject filter to group shared-exam schools.',
  },
  {
    question: '专科专业名称改名或在目录里搜不到怎么办？',
    questionEn: 'What if my associate major was renamed or is hard to find?',
    answer:
      '2021 年教育部调整了新版高职专业目录（如“会计”更名为“大数据与会计”）。可直接在搜索框输入核心关键词或 6 位专业代码，也可点击「按 19 大类目录浏览」找到现行对应标准名称后再匹配可报院校。',
    answerEn:
      'MOE updated vocational major titles in 2021. Search by keyword or 6-digit code, or browse the 19 vocational categories to locate your standardized title.',
  },
];

export default function EligiblePage() {
  const annual = readAnnual();
  const schools = readSchools();
  const majors = readMajors();
  const vocCatalog = readVocationalCatalog();
  const latest = annual[annual.length - 1];
  const latestYear = latest?.year ?? 2026;
  const activeSchools = schools.filter((s) => s.isActive2026);
  const topMajors = majors
    .filter((m) => m.isActive2026)
    .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0))
    .slice(0, 12)
    .map((m) => ({
      id: m.id,
      name: m.name,
      latestPlan: m.latestPlan,
      latestSchoolCount: m.latestSchoolCount,
    }));

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '查可报专业', path: '/eligible/' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: '2027 湖北专升本专科查可报专业工具',
            url: absoluteUrl('/eligible/'),
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'All',
            isAccessibleForFree: true,
            inLanguage: 'zh-Hans',
          },
          buildFaqJsonLd(ELIGIBLE_FAQS),
        ]}
      />
      <PageShell
        fluid
        title="按专科专业查可报"
        titleEn="Check Eligible Majors & Schools"
        description="按教育部 2021 高职目录匹配明确可报、大类覆盖与不限专业计划，附历年报录比、科目与教材。"
        descriptionEn="Match your associate major against the 2021 MOE vocational catalog to see direct matches, category coverage, and open-major plans with ratios, subjects, and textbooks."
      >
        <EligibleExplorer />
        <EligibleGuide
          stats={{
            latestYear,
            activeSchools: activeSchools.length,
            publicSchools: activeSchools.filter((s) => s.type === '公办').length,
            privateSchools: activeSchools.filter((s) => s.type !== '公办').length,
            majorsCount: majors.length,
            vocCount: vocCatalog.count || vocCatalog.items.length,
            planTotal: latest?.planTotal ?? null,
          }}
          topMajors={topMajors}
          faqs={ELIGIBLE_FAQS}
        />
      </PageShell>
    </>
  );
}
