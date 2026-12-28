import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import { withBase } from '@/lib/zsb/base-path';
import { VOCATIONAL_GUIDES } from '@/lib/zsb/vocational-guides';
import { readAnnual, readPlansByYear } from '@/lib/zsb/server';
import { formatNumber, formatPercent } from '@/lib/zsb/metrics';
import { buildItems, calcWeightedRate, schoolCategoryOf } from '@/lib/zsb/query';

const textLink = 'inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline';

/** 提供按专科查对口专业的固定入口，关闭脚本时也能直接阅读招生要求。 */
export function VocationalLinks({ home = false }: { home?: boolean }) {
  return (
    <section className="mt-7 border-t border-border pt-5 sm:mt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-lg font-semibold tracking-tight">专科与本科专业对照表</h2>
        <Link prefetch={false} href="/eligible/quotas/" className={textLink}>各校分类计划<ArrowRight size={15} aria-hidden /></Link>
      </div>
      {!home && <p className="max-w-2xl text-sm leading-6 text-secondary-foreground">
        根据 2026 年湖北普通专升本招生简章，按列明的专科专业、专业类和大类查找招生院校。不限专业、附加条件和未公布范围分开核对，最终资格由招生学校审核。
      </p>}
      {!home && (
        <noscript>
          <p className="mt-4 text-sm leading-6">下列专业对照表可直接展开。也可以按学校或本科专业查招生计划和考试科目。</p>
          <nav className="flex gap-5" aria-label="招生名录">
            <a href={withBase('/schools/')} className={textLink}>招生院校</a>
            <a href={withBase('/majors/')} className={textLink}>招生专业</a>
            <a href={withBase('/trends/2026/')} className={textLink}>报考资格</a>
          </nav>
        </noscript>
      )}
      <nav aria-label="按专科专业查看对口院校" className="mt-1 flex flex-wrap gap-x-5 sm:gap-x-7">
        {VOCATIONAL_GUIDES.map(({ code, name }) => (
          <Link key={code} prefetch={false} href={`/eligible/${code}/`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-secondary-foreground hover:text-primary">{name}</Link>
        ))}
      </nav>
    </section>
  );
}

/** 将历年招生、当年未列入名单的档案按最近招生年份排列。 */
export function HistoricalIndex({ kind, rows }: {
  kind: 'schools' | 'majors';
  rows: { id: string; name: string; lastYear: number | null; isActive2026: boolean }[];
}) {
  const history = rows.filter((row) => !row.isActive2026).sort((a, b) => (b.lastYear ?? 0) - (a.lastYear ?? 0));
  const unit = kind === 'schools' ? '所院校' : '个专业';
  return (
    <details className="mt-6 border-t border-border pt-2">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">历年档案 · 2026 年未招生的 {history.length} {unit}</summary>
      <ul className="grid gap-x-7 sm:grid-cols-2 lg:grid-cols-3">
        {history.map(({ id, name, lastYear }) => (
          <li key={id}>
            <a href={withBase(`/${kind}/${id}/`)} className="flex min-h-11 items-center justify-between gap-2 border-b border-border py-2 text-sm hover:text-primary">
              <span>{name}</span><span className="tnum shrink-0 text-caption text-muted-foreground">最近 {lastYear} 年</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** 全省样本不受个人筛选影响。分母只包括同时列明了普通计划与报名的同一批专业。 */
export function ProvinceReference() {
  const year = 2026;
  const items = buildItems(readPlansByYear(year), year, 'regular', '');
  const groups = ['全部', '公办', '民办'].map((type) => ({
    type,
    ...calcWeightedRate(type === '全部' ? items : items.filter(({ row }) => schoolCategoryOf(row) === type)),
  }));
  const annual = readAnnual().find((row) => row.year === year);
  return (
    <section className="mt-8 border-t border-border pt-5 sm:mt-10">
      <h2 className="text-lg font-semibold">2026 年全省普通考生对照</h2>
      <div className="mt-3 grid items-start gap-x-10 gap-y-4 lg:grid-cols-[1fr_0.8fr]">
        <table aria-label="全省分专业普通招生与报名对照" className="tnum w-full text-right text-sm">
          <thead className="text-caption text-muted-foreground">
            <tr>{['范围', '普通计划', '普通报名', '计划报名比'].map((title) =>
              <th key={title} scope="col" className="pb-2 font-medium first:text-left">{title}</th>)}</tr>
          </thead>
          <tbody>{groups.map((g) => (
            <tr key={g.type} className="border-t border-border">
              <th scope="row" className="py-3 text-left font-medium">{g.type}</th>
              <td>{formatNumber(g.planSum)}</td><td>{formatNumber(g.applicantsSum)}</td>
              <td className="font-semibold">{formatPercent(g.ratePct)}</td>
            </tr>
          ))}</tbody>
        </table>
        <div className="max-w-xl space-y-2 text-sm leading-6 text-secondary-foreground">
          <p>以上按有可比数据的 {groups[0].sampleRows} 条院校专业记录汇总，单位为人，独立学院归入民办。报名数来自第三方网报统计{groups[0].applicantsSum !== annual?.applicantsRegular && annual?.applicantsRegular != null && `，年度汇总另列 ${formatNumber(annual.applicantsRegular)} 人`}。</p>
          <p>普通计划除以普通报名人数得到计划报名比。比值超过 100% 表示计划多于报名人数，不能据此推算个人录取概率或实际录取率。</p>
          <nav aria-label="全省数据参考" className="flex flex-wrap gap-x-5">
            <Link prefetch={false} href="/eligible/quotas/" className={textLink}>各校计划</Link>
            <Link prefetch={false} href="/trends/scores/" className={textLink}>分数线</Link>
            <Link prefetch={false} href="/trends/2026/" className={textLink}>年度政策与数据</Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
