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
      description="按教育部 2021 高职专业目录识别你的专业、旧称、所属专业类与大类，只展示简章明确覆盖的计划，每条附历年计划与报名人数、计划/报名比、科目与教材。"
    >
      <EligibleExplorer />
    </PageShell>
  );
}
