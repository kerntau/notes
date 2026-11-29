import { PageShell } from '@/components/page-shell';
import { EligibleExplorer } from '@/components/eligible/eligible-explorer';

export const metadata = {
  title: '查可报专业',
  description: '按教育部高职专科标准目录匹配湖北专升本可报专业：专业明确可报、所属大类覆盖、不限专业三类结果，附历年计划与报名人数、计划报名比、考试科目与教材。',
};

export default function EligiblePage() {
  return (
    <PageShell
      fluid
      title="按专科专业查可报"
      titleEn="Check Eligible Majors & Schools"
      description="按教育部 2021 高职目录匹配明确可报、大类覆盖与不限专业计划，附历年报录比、科目与教材。"
      descriptionEn="Match your associate major against the 2021 MOE vocational catalog to see direct matches, category coverage, and open-major plans with ratios, subjects, and textbooks."
    >
      <EligibleExplorer />
    </PageShell>
  );
}
