import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { AnnualFigures, LargestPlans } from '@/components/trends/annual-figures';
import { PolicyParagraphs, policySections, policySource, supplementaryNotice } from '@/components/trends/policy-content';
import { ArrowLeft, ArrowRight, ArrowUp, ExternalLink } from '@/components/ui/icons';
import type { AnnualRow } from '@/lib/zsb/data';
import { formatNumber as fmt } from '@/lib/zsb/metrics';
import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { readAnnual, readInsights, readPlansByYear } from '@/lib/zsb/server';
import './archive.css';

type YearPageProps = { params: Promise<{ year: string }> };

export const dynamicParams = false;

/** 只为有年度通知和招生资料的年份生成归档页。 */
export function generateStaticParams() {
  return readAnnual().map(({ year }) => ({ year: String(year) }));
}

function archiveFor(year: string) {
  const record = readAnnual().find((row) => String(row.year) === year);
  if (!record) notFound();
  return record;
}

function summary(record: AnnualRow) {
  const scale = `${record.year} 年湖北专升本有 ${fmt(record.schoolsTotal)} 所招生院校，总计划 ${fmt(record.planTotal)} 人`;
  const demand = record.applicantsTotal == null ? '' : `，报名总人数 ${fmt(record.applicantsTotal)} 人`;
  return scale + demand + '。查阅当年报考资格、报名与志愿、考试科目、录取办法及省教育厅通知。';
}

/** 标明通知所属年份，早期缺少报名统计的年份只描述已收录数据。 */
export async function generateMetadata({ params }: YearPageProps) {
  const { year } = await params;
  const record = archiveFor(year);
  return pageMetadata({
    path: `/trends/${year}/`,
    title: `${year} 年湖北专升本政策、招生计划与${record.applicantsTotal == null ? '考试科目' : '报名人数'}`,
    description: summary(record),
  });
}

/** 年度档案保留通知出处，各节支持无脚本阅读和按标题分享。 */
export default async function AnnualArchive({ params }: YearPageProps) {
  const record = archiveFor((await params).year);
  const { year, docDate, docUrl, docTitle, docNumber } = record;
  const plans = readPlansByYear(year);
  const years = readAnnual().map((row) => row.year);
  const change = readInsights().policyNodes.find((node) => node.year === year);
  const exam = record.examTime?.match(/^\d{4}(?:年|-)(\d{1,2})(?:月|-)(\d{1,2})/);
  const name = `${year} 年湖北专升本政策`;
  const chapters = policySections(record);
  const query = `/eligible/?year=${year}&track=all&tab=all&allMajors=1`;
  return (
    <PageShell title={name} breadcrumb={[{ label: '政策与趋势', href: '/trends/' }, { label: year + ' 年档案' }]}>
      <StructuredData path={`/trends/${year}/`} name={name} parents={[['政策与趋势', '/trends/']]}
        schema={{
          '@type': 'Article', headline: name, description: summary(record), inLanguage: 'zh-Hans',
          articleSection: chapters.map(({ title }) => title),
          citation: { '@type': 'CreativeWork', name: docTitle, url: docUrl, datePublished: docDate },
        }} />
      <article className="annual-archive">
        <div className="archive-byline">
          <span>{year === years.at(-1) ? '正式政策摘要' : '历史政策摘要'}</span>
          {docDate && <time dateTime={docDate}>通知发布于 {docDate}</time>}
          {docNumber && <span>{docNumber.startsWith('无（') ? '发布件未编文号' : docNumber}</span>}
          {docUrl && <a href={docUrl} target="_blank" rel="noreferrer">{policySource(docUrl)}<ExternalLink size={14} /></a>}
        </div>
        <dl className="data-band tnum" aria-label={year + ' 年招生规模'}>
          <div><dt>招生总计划</dt><dd>{fmt(record.planTotal)}<small>人</small></dd></div>
          <div><dt>招生院校</dt><dd>{fmt(record.schoolsTotal)}<small>所</small></dd></div>
          {record.applicantsTotal != null
            ? <div><dt>报名总人数</dt><dd>{fmt(record.applicantsTotal)}<small>人</small></dd></div>
            : <div><dt>本科专业</dt><dd>{fmt(new Set(plans.map((row) => row.majorId)).size)}<small>个</small></dd></div>}
        </dl>
        {(change || exam) && (
          <p className="archive-summary">
            {change && <strong>{change.title}。</strong>}
            {exam && <>考试于 {Number(exam[1])} 月 {Number(exam[2])} 日开始。</>}
            {year === 2026 && '补录报名为 6 月 10—12 日。'}
          </p>
        )}
        <div className="archive-body">
          <nav id="index" aria-label="政策目录">
            <ol>{chapters.map(({ id, title }) => <li key={id}><a href={'#' + id}>{title}</a></li>)}</ol>
            <Link prefetch={false} href={query}>{year} 年招生清单<ArrowRight size={15} /></Link>
            {year === 2026 && <Link prefetch={false} href="/trends/scores/">各校分数线<ArrowRight size={15} /></Link>}
          </nav>
          <div className="archive-copy">
            {chapters.map(({ id, title, text }) => (
              <section key={id} aria-labelledby={id}>
                <header>
                  <h2 id={id} tabIndex={-1}>{title}</h2>
                  <a href="#index" aria-label="返回政策目录"><ArrowUp size={14} />目录</a>
                </header>
                <PolicyParagraphs paragraphs={text} />
                {id === 'plan' && (
                  <>
                    <AnnualFigures record={record} />
                    <LargestPlans year={year} plans={plans} />
                    <Link prefetch={false} href={query}>全部院校与专业<ArrowRight size={15} /></Link>
                  </>
                )}
                {id === 'admission' && year === 2026 && (
                  <a href={supplementaryNotice} target="_blank" rel="noreferrer">省教育厅补录通知<ExternalLink size={14} /></a>
                )}
              </section>
            ))}
            {docUrl && <a className="archive-source" href={docUrl} target="_blank" rel="noreferrer">{docTitle}<ExternalLink size={15} /></a>}
            <nav aria-label="相邻年份" className="archive-adjacent tnum">
              {years.includes(year - 1) && <Link prefetch={false} href={`/trends/${year - 1}/`}><ArrowLeft size={15} />{year - 1} 年</Link>}
              <Link prefetch={false} href={`/trends/?year=${year}`}>历年趋势</Link>
              {years.includes(year + 1) && <Link prefetch={false} href={`/trends/${year + 1}/`}>{year + 1} 年<ArrowRight size={15} /></Link>}
            </nav>
          </div>
        </div>
      </article>
    </PageShell>
  );
}
