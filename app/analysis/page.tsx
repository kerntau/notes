import { readAnnual, readDataMeta } from '@/lib/zsb/server';
import { PageShell } from '@/components/page-shell';
import { AnalysisWorkbench } from '@/components/analysis/analysis-workbench';
import { AnalysisGuide } from '@/components/seo/page-guides';
import { JsonLd } from '@/components/seo/json-ld';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildWebApplicationJsonLd,
  type FaqEntry,
} from '@/lib/seo';

export const metadata = buildPageMetadata({
  path: '/analysis/',
  title: '择校分析',
  ogTitle: '择校分析与备选梯度 · 2027 湖北专升本招考实录',
  description:
    '2027 湖北专升本个人赛道择校诊断：公办席位占比与全省基准对照、报录比四梯队、同考科目最大公约数备选池、英语权重与高数结构杠杆、扩缩招及科目变动预警、竞争度与学费梯度画像。',
  keywords: ['湖北专升本择校', '湖北专升本报录比分析', '湖北专升本同考科目', '湖北专升本公办民办对比', '2027专升本备选方案'],
});

const ANALYSIS_FAQS: FaqEntry[] = [
  {
    question: '湖北专升本「1 校 1 专业」规则下怎么避免志愿扎堆？',
    questionEn: 'How can I avoid overcrowded applications under the 1-school × 1-major rule?',
    answer:
      '备考前期应优先按「同考专业课」确定 2—3 所冲刺与稳妥备选高校，确保复习同一套核心专业课；3 月网报期间平台每日公示报名人数，届时结合计划报名比实时动态敲定最终志愿，沉没成本最低。',
    answerEn:
      'Lock 2–3 schools sharing the same major exam during preparation so your study effort stays transferable when live applicant counts are published in March.',
  },
  {
    question: '湖北专升本英语单科和总分权重怎么影响择校？',
    questionEn: 'How do English weighting and subject floors affect school selection?',
    answer:
      '全省统一公共英语满分 100 分，但各校总分从 200 分到 400 分不等：总分 200—220 分的院校英语占比高达 45%—50%，适合英语强项考生；同时 2026 年起实行双单科 ≥ 30% 控制线，且补录仅按英语单科排序录取。',
    answerEn:
      'English is 100 pts province-wide while total scores range from 200 to 400. Schools with 200–220 total points weight English at 45–50%, and clearing rounds rank strictly by English.',
  },
  {
    question: '计划报名比高就一定容易录取吗？需要看哪些预警指标？',
    questionEn: 'Does a high quota-to-applicant ratio always mean an easy admission?',
    answer:
      '计划报名比反映竞争宽松程度，但仍需结合近两年扩缩招幅度、是否更换考试科目或参考教材，以及高校单科控线要求综合判断；部分计划较小的专业容易因单年扎堆而出现报录比剧烈波动。',
    answerEn:
      'Check YoY quota changes, exam/textbook stability, and minimum subject floors alongside the ratio—small-quota programs can swing sharply year to year.',
  },
];

export default function AnalysisPage() {
  const annual = readAnnual();
  const dataMeta = readDataMeta();
  const latest = annual[annual.length - 1] ?? null;

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '择校分析', path: '/analysis/' },
          ]),
          buildWebApplicationJsonLd({
            name: '2027 湖北专升本择校分析与备选梯度工具',
            path: '/analysis/',
            description:
              '围绕 1 校 1 专业与双单科 30% 控线规则，提供公办席位占比基准对照、报录比四梯队、同考专业课最大公约数备选池与扩缩招变动预警。',
            dateModified: dataMeta.generatedAt,
          }),
          buildFaqJsonLd(ANALYSIS_FAQS),
        ]}
      />
      <PageShell
        fluid
        title="择校分析与备选梯度"
        titleEn="School Selection & Strategy Analysis"
        description="围绕「1 校 1 专业 + 网报公示人数 + 双单科 30% 控线」规则，诊断赛道格局、同考备选池与风险预警。"
        descriptionEn="Diagnose your competitive landscape, shared-exam backup clusters, and volatility risks under Hubei's 1-school × 1-major and dual 30% cutoff rules."
      >
        <AnalysisWorkbench annual={annual} />
        <AnalysisGuide
          latest={
            latest
              ? {
                  year: latest.year,
                  schoolsTotal: latest.schoolsTotal,
                  publicSchools: latest.publicSchools,
                  privateSchools: latest.privateSchools,
                  planTotal: latest.planTotal,
                  applicantsTotal: latest.applicantsTotal,
                  publicSharePct: latest.publicSharePct,
                  admitRatePublic: latest.admitRatePublic,
                  admitRatePrivate: latest.admitRatePrivate,
                  suppPlan: latest.suppPlan,
                }
              : null
          }
          faqs={ANALYSIS_FAQS}
        />
      </PageShell>
    </>
  );
}
