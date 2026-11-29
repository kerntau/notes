import { readAnnual } from '@/lib/zsb/server';
import { PageShell } from '@/components/page-shell';
import { AnalysisWorkbench } from '@/components/analysis/analysis-workbench';

export const metadata = {
  title: '择校分析',
  description:
    '2027 湖北专升本个人赛道诊断：公办席位占比与全省基准对照、报录比四梯队、同考科目最大公约数矩阵、英语权重与高数结构杠杆、扩缩招及科目变动预警、竞争度×学费梯度画像。',
};

export default function AnalysisPage() {
  const annual = readAnnual();

  return (
    <PageShell
      fluid
      title="择校分析与备选梯度"
      titleEn="School Selection & Strategy Analysis"
      description="围绕「1 校 1 专业 + 网报公示人数 + 双单科 30% 控线」规则，诊断赛道格局、同考备选池与风险预警。"
      descriptionEn="Diagnose your competitive landscape, shared-exam backup clusters, and volatility risks under Hubei's 1-school × 1-major and dual 30% cutoff rules."
    >
      <AnalysisWorkbench annual={annual} />
    </PageShell>
  );
}
