import { readAnnual, readDataMeta, readInsights, readTransitions } from '@/lib/zsb/server';
import { PageShell } from '@/components/page-shell';
import { TrendExplorer } from '@/components/trends/trend-explorer';
import { EditorialFaq } from '@/components/seo/editorial-faq';
import { JsonLd } from '@/components/seo/json-ld';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  type FaqEntry,
} from '@/lib/seo';

export const metadata = buildPageMetadata({
  path: '/trends/',
  title: '政策与趋势',
  type: 'article',
  ogTitle: '2016—2026 历年招生趋势与 2027 政策指南 · 2027 湖北专升本招考实录',
  description:
    '2016—2026 年湖北省普通专升本历年招生人数与报录比趋势、公办民办录取分化、补录走势、2026 分数线与双单科控线政策细则、停招与新设院校变迁及 2027 备考研判。',
  keywords: ['湖北专升本政策', '湖北专升本历年人数', '湖北专升本录取率', '湖北专升本补录', '湖北专升本停招院校', '2027湖北专升本趋势'],
});

const TRENDS_FAQS: FaqEntry[] = [
  {
    question: '2026 年湖北专升本双单科最低控制线是多少？',
    questionEn: 'What are the 2026 Hubei single-subject minimum floors?',
    answer:
      '2026 年湖北省首次要求各校在录取前公布单科最低控制线，底线为公共英语 ≥ 30 分、专业课 ≥ 卷面满分的 30%（各招生高校可在此基础上上浮）。未同时达到双单科控制线者不予录取。',
    answerEn:
      'Starting in 2026, candidates must pass both floors: College English ≥ 30/100 and the major exam ≥ 30% of its full score (schools may set higher floors).',
  },
  {
    question: '湖北专升本 2026 年补录是怎么录取的？还考专业课吗？',
    questionEn: 'How does the clearing (supplementary) admission round work?',
    answer:
      '首轮未被录取且已参加当年全省统一英语考试的考生可填报有缺额的高校补录志愿；补录不重新组织专业课考试，统一按公共英语单科成绩从高到低择优录取（2026 年普通考生补录计划达 4,925 人，民办占约九成）。',
    answerEn:
      'Clearing rounds require no second major exam—unadmitted candidates with valid English scores are ranked strictly by College English score (4,925 regular clearing seats in 2026, ~90% private).',
  },
  {
    question: '为什么 2026 年只有湖北师范大学公布了完整分专业总分录取线？',
    questionEn: 'Why are full program score cutoffs only listed for Hubei Normal University?',
    answer:
      '2026 年全省 48 所在招高校均按省厅要求公布了单科最低控制线，但绝大多数高校拟录取公示名单不公开具体考试分数；仅湖北师范大学公开了 15 个本科专业的完整最低录取分数线及末位英语同分线。',
    answerEn:
      'While all 48 universities disclosed single-subject minimum floors, most admission notices omit candidate scores. Only Hubei Normal University published complete total-score cutoffs for its 15 majors.',
  },
  {
    question: '近几年湖北专升本有哪些公办院校停招或调整？',
    questionEn: 'Which public universities paused or changed transfer admissions recently?',
    answer:
      '2021—2026 年间湖北专升本公办普通计划总体由 16,034 人收缩至 8,704 人，部分公办高校陆续停招或缩减专业，部分独立学院完成转设更名。可切换上方「院校变迁」标签查看 2016—2026 全部 39 条院校变动档案。',
    answerEn:
      'Public regular seats contracted from 16,034 (2021) to 8,704 (2026), with several public schools pausing admissions and independent colleges converting. See the Transitions tab for all 39 records.',
  },
];

export default function TrendsPage() {
  const annual = readAnnual();
  const transitions = readTransitions();
  const insights = readInsights();
  const dataMeta = readDataMeta();
  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '政策与趋势', path: '/trends/' },
          ]),
          buildArticleJsonLd({
            headline: '2016—2026 湖北省普通专升本历年招录趋势与 2027 政策研判',
            path: '/trends/',
            description:
              '完整汇总 2016—2026 湖北专升本招生人数、网报规模、公办与民办录取率分化、2026 分数线与双单科 30% 控线、39 条院校变迁档案及 2027 备考研判。',
            dateModified: dataMeta.generatedAt,
          }),
          buildFaqJsonLd(TRENDS_FAQS),
        ]}
      />
      <PageShell
        fluid
        title="历年趋势与 2027 政策参考"
        titleEn="Historical Trends & 2027 Policy Guide"
        description="汇集 2016—2026 年招录走势、2026 分数与控线、院校变迁档案及 2027 备考研判。"
        descriptionEn="2016–2026 admissions trajectories, 2026 cutoffs and single-subject floors, university transitions, and 2027 preparation takeaways."
      >
        <TrendExplorer rows={annual} transitions={transitions} insights={insights} />
        <div className="border-t border-[var(--c-border)] pt-6 sm:pt-8">
          <EditorialFaq
            id="trends-faq-title"
            title="湖北专升本政策与分数线常见问题"
            titleEn="Policy & Cutoff FAQ"
            actionHref="/eligible"
            actionLabel="按专科查可报院校"
            actionLabelEn="Check Eligible Programs"
            items={TRENDS_FAQS}
          />
        </div>
      </PageShell>
    </>
  );
}
