import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VocationalTable } from '@/components/eligible/vocational-table';
import { Button } from '@/components/ui/button';
import { ArrowRight, SlidersHorizontal } from '@/components/ui/icons';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell } from '@/components/ui/page-shell';
import { formatNumber } from '@/lib/zsb/metrics';
import { buildItems, isInScope } from '@/lib/zsb/query';
import { classifyUnrestrictedScope } from '@/lib/zsb/scope';
import { absoluteUrl, pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { readPlansByYear, readVocationalCatalog } from '@/lib/zsb/server';
import { buildVocationalIndex } from '@/lib/zsb/vocational';
import { VOCATIONAL_GUIDES } from '@/lib/zsb/vocational-guides';

type GuideProps = { params: Promise<{ code: string }> };

export const dynamicParams = false;

/** 仅为已有对照表的专业导出固定地址。 */
export function generateStaticParams() {
  return VOCATIONAL_GUIDES.map(({ code }) => ({ code }));
}

// 复用查可报的匹配规则。所有计数按院校与本科专业的组合去重，不将专业名额分摊给各专科。
const readGuide = cache((code: string) => {
  const index = buildVocationalIndex(readVocationalCatalog().items);
  const major = index.byCode.get(code);
  if (!major || !VOCATIONAL_GUIDES.some((item) => item.code === code)) notFound();
  const items = buildItems(readPlansByYear(2026), 2026, 'regular', major.name, index);
  const matched = items.filter((item) => isInScope(item, 'matched'));
  const schools = new Set(matched.map(({ row }) => row.schoolId)).size;
  const seats = matched.reduce((total, item) => total + item.plan, 0);
  const groups = Array.from(Map.groupBy(matched, ({ row }) => row.majorId), ([id, plans]) => ({
    id, name: plans[0].row.major, plans,
    listed: plans.filter((item) => item.match === 'yes').length,
    seats: plans.reduce((total, item) => total + item.plan, 0),
  }));
  groups.sort((a, b) => Number(b.listed > 0) - Number(a.listed > 0) || b.seats - a.seats);
  const listed = groups.reduce((total, group) => total + group.listed, 0);
  const all = items.filter((item) => isInScope(item, 'all'));
  const unrestricted = all.filter((item) => item.match === 'unrestricted').length;
  const exceptions = all.filter((item) => item.match === 'exception').length;
  const conditional = items.filter((item) => item.plan != null && item.plan > 0 && item.unmatchedKind === 'vague'
    && classifyUnrestrictedScope(item.row.scope) === 'conditional').length;
  return {
    major, schools, seats, groups, listed, byCategory: matched.length - listed, unrestricted, exceptions, conditional,
    path: `/eligible/${code}/`, title: `${major.name}可报本科专业`,
  };
});

/** 摘要与正文共用当年实际院校、专业和名额统计。 */
export async function generateMetadata({ params }: GuideProps) {
  const { path, major, schools, groups, seats } = readGuide((await params).code);
  return pageMetadata({
    path, title: `2026 湖北专升本${major.name}可以报哪些本科专业和学校？`,
    description: `专科${major.name}（${major.code}）对口 ${schools} 所院校、${groups.length} 个本科专业，含${groups.slice(0, 3).map((group) => group.name).join('、')}等。对照各校报考范围、专业课和合计 ${formatNumber(seats)} 人的普通招生计划。`,
  });
}

/** 展示专科专业对应的本科方向、分校考试科目及各项报考条件。 */
export default async function VocationalGuidePage({ params }: GuideProps) {
  const { path, title, major, groups, seats, schools, listed, byCategory, unrestricted, exceptions, conditional } = readGuide((await params).code);
  const query = new URLSearchParams({ year: '2026', track: 'regular', major: major.name });
  const schema = {
    '@type': 'ItemList', name: title, numberOfItems: groups.length,
    itemListElement: groups.map(({ id, name }, index) => ({
      '@type': 'ListItem', position: index + 1, name, url: absoluteUrl(`/majors/${id}/`),
    })),
  };
  return (
    <PageShell className="vocational-guide">
      <StructuredData path={path} name={title} parents={[['查可报', '/eligible/']]} schema={schema} />
      <PageHeader title={title} description={`2026 年湖北专升本 · 普通考生 · 专科代码 ${major.code}`}
        breadcrumb={[{ label: '查可报', href: '/eligible/' }, { label: '专科专业对照表' }]} />
      <dl className="data-band tnum" aria-label="专业对口范围统计">
        <div><dt>本科专业</dt><dd>{groups.length}<small>个</small></dd></div>
        <div><dt>招生院校</dt><dd>{schools}<small>所</small></dd></div>
        <div><dt>普通计划</dt><dd>{formatNumber(seats)}<small>人</small></dd></div>
      </dl>
      <p className="text-sm leading-relaxed text-secondary-foreground">
        各校普通计划面向所有符合条件的考生，名额由不同专科专业共享。报考资格以院校审核为准。
      </p>
      <div className="vocational-body">
        <section aria-labelledby="guide-directions">
          <div className="vocational-heading">
            <h2 id="guide-directions">专业与招生院校</h2>
            <Button asChild size="lg">
              <Link prefetch={false} href={`/eligible/?${query}&tab=matched`}><SlidersHorizontal />筛选计划</Link>
            </Button>
          </div>
          <VocationalTable groups={groups} query={query.toString()} />
        </section>
        <aside className="vocational-notes">
          <section>
            <h2>对口依据</h2>
            <p>按教育部《职业教育专业目录（2021年）》，{major.name}属于{major.category}的{major.majorClass}。</p>
            <p>对照各校报考范围，{listed} 条列出专业名称、旧称或代码，{byCategory} 条按专业类或大类接收。表中优先展示有直接列名的本科专业。</p>
            <p>表中只列专业课。公共课和报考资格请查阅年度通知，第三方资料请向招生院校核实。</p>
            <Link prefetch={false} href="/trends/2026/">2026 年招生政策<ArrowRight size={15} /></Link>
          </section>
          <section>
            <h2>其他报考范围</h2>
            <p>另有 {unrestricted} 条不限专科专业，{exceptions} 条仅排除其他大类。还有 {conditional} 条附带资格或专业限制，须向学校核实。</p>
            <Link prefetch={false} href={`/eligible/?${query}&tab=unrestricted`}>不限专业计划<ArrowRight size={15} /></Link>
            <Link prefetch={false} href={`/eligible/?${query}&tab=all`}>全部匹配计划<ArrowRight size={15} /></Link>
          </section>
          <nav aria-label="其他专科专业对照表">
            <h2>其他专科专业</h2>
            <div>
              {VOCATIONAL_GUIDES.filter((item) => item.code !== major.code).map(({ name, code }) => (
                <Link key={code} prefetch={false} href={`/eligible/${code}/`}>{name}</Link>
              ))}
            </div>
          </nav>
        </aside>
      </div>
    </PageShell>
  );
}
