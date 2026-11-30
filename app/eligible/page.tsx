import { PageShell } from '@/components/page-shell';
import { EligibleExplorer } from '@/components/eligible/eligible-explorer';
import { JsonLd } from '@/components/seo/json-ld';
import { absoluteUrl, buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  path: '/eligible/',
  title: '按专科查可报专业与院校',
  description:
    '按教育部 2021 高职专科标准目录精准匹配 2027 湖北专升本可报本科专业与高校：区分专业明确可报、所属大类覆盖、不限专业三类计划，附历年计划人数、网报人数、计划报名比、考试科目与参考教材。',
  keywords: ['湖北专升本查可报', '专科查本科专业', '湖北专升本报考条件', '湖北专升本专业对照表', '不限专业专升本'],
});

export default function EligiblePage() {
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
      </PageShell>
    </>
  );
}
