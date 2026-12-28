import Link from 'next/link';
import { useRef } from 'react';
import { AnnualHeading } from './annual-heading';
import { Details } from '@/components/ui/details';
import { ArrowRight, ExternalLink } from '@/components/ui/icons';
import { RichLine } from '@/components/ui/rich-text';
import type { AnnualRow, SiteInsights } from '@/lib/zsb/data';
import { buildGuidanceMetrics, formatNumber } from '@/lib/zsb/metrics';
import { preparation } from '@/lib/zsb/preparation';
import { PolicyParagraphs, policySections, policySource, supplementaryNotice } from './policy-content';

/** 并列阅读已公布的年度规则和历年变动，备考建议保留明确的时间范围。 */
export function PolicyReader({ selected, insights, rows, onSelectYear, expanded, onExpand }: {
  expanded: string;
  onExpand: (part: string) => void;
  selected: AnnualRow;
  onSelectYear: (year: number) => void;
  insights: SiteInsights;
  rows: AnnualRow[];
}) {
  const metrics = buildGuidanceMetrics(rows[rows.length - 1]);
  const current = selected.year === 2026;
  const mast = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLElement>(null);

  function readYear(year: number) {
    onSelectYear(year);
    mast.current?.scrollIntoView({ block: 'start' });
    mast.current?.querySelector('select')?.focus({ preventScroll: true });
  }

  const sections = policySections(selected);
  const openSections = sections.filter(({ id }) => expanded.split(',').includes(id));
  const allOpen = openSections.length === sections.length;
  function toggle(id: string, open: boolean) {
    const next = new Set(openSections.map((entry) => entry.id));
    if (open) next.add(id);
    else next.delete(id);
    onExpand([...next].join(','));
  }
  return (
    <div className="policy-reader">
      <article>
        <div className="policy-mast" ref={mast}>
          <AnnualHeading title="报考规则" years={rows.map((row) => row.year)} year={selected.year} onSelect={onSelectYear} />
          {selected.docUrl && (
            <a href={selected.docUrl} target="_blank" rel="noreferrer">
              {policySource(selected.docUrl)}<ExternalLink size={15} aria-hidden />
            </a>
          )}
        </div>
        <div className="policy-byline">
          <p className="tnum">
            <span className="policy-status">{current ? '已发布' : '历史政策'}</span>
            {selected.docDate && <time dateTime={selected.docDate}>{selected.docDate}</time>}
            {selected.docNumber && <span>{selected.docNumber.startsWith('无（') ? '发布件未编文号' : selected.docNumber}</span>}
          </p>
        </div>
        {current ? (
          <dl className="policy-dates tnum">
            <div><dt>普通与专项报名</dt><dd>3 月 10—13 日</dd></div>
            <div><dt>统一考试</dt><dd>4 月 17 日</dd></div>
            <div className="relative"><dt><a href={supplementaryNotice} target="_blank" rel="noreferrer">补录报名<ExternalLink size={12} aria-hidden /></a></dt><dd>6 月 10—12 日</dd></div>
          </dl>
        ) : (
          <dl className="policy-dates tnum">
            <div><dt>招生院校</dt><dd>{formatNumber(selected.schoolsTotal)} 所</dd></div>
            <div><dt>公办院校</dt><dd>{formatNumber(selected.publicSchools)} 所</dd></div>
            <div><dt>招生计划</dt><dd>{formatNumber(selected.planTotal)} 人</dd></div>
          </dl>
        )}
        <div className="policy-tools">
          <span className="hidden min-[960px]:inline">政策摘要 · {sections.length} 节</span>
          <button type="button" className="jump-timeline" onClick={() => {
            timeline.current?.scrollIntoView({ block: 'start' });
            timeline.current?.focus({ preventScroll: true });
          }}>
            历年变化<ArrowRight size={14} aria-hidden />
          </button>
          <button type="button" aria-expanded={allOpen} aria-controls="policy-sections"
            onClick={() => onExpand(allOpen ? '' : sections.map(({ id }) => id).join(','))}>
            {allOpen ? '收起全部' : '展开全部'}
          </button>
        </div>
        <div key={selected.year} className="policy-sections" id="policy-sections">
          {sections.map(({ id, title, summary, text }) => (
            <Details inline key={title} isOpen={openSections.some((entry) => entry.id === id)} onOpenChange={(open) => toggle(id, open)}
              trigger={<span className="policy-section-title"><strong>{title}</strong><span>{summary}</span></span>}>
              <PolicyParagraphs paragraphs={text} />
            </Details>
          ))}
        </div>
        <Link prefetch={false} className="policy-scores" href={current ? '/trends/?tab=scores2026' : '/trends/?year=' + selected.year}>
          {current ? '查各校单科控制线和专业最低分' : '查看 ' + selected.year + ' 年全省招生数据'}<ArrowRight size={16} aria-hidden />
        </Link>
      </article>
      <aside aria-label="政策时间线" ref={timeline} tabIndex={-1}>
        <h2>历年变化</h2>
        <ol className="policy-timeline">
          {insights.policyNodes.slice().reverse().map((node) => {
            const source = rows.find((row) => row.year === node.year)?.docUrl;
            return (
              <li key={node.year} data-selected={selected.year === node.year}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" aria-pressed={selected.year === node.year} onClick={() => readYear(node.year)}
                    aria-label={'阅读 ' + node.year + ' 年报考规则'}>
                    <time className="tnum">{node.year} 年</time>
                    <ArrowRight size={14} aria-hidden />
                  </button>
                  {source && <a href={source} target="_blank" rel="noreferrer" aria-label={'通知，' + node.year + ' 年政策原文'}>通知<ExternalLink size={13} /></a>}
                </div>
                <h3>{node.title}</h3>
                <p>{node.detail}</p>
              </li>
            );
          })}
        </ol>
      </aside>
      <section className="policy-advice">
        <h2>2027 备考参考</h2>
        <p>以下建议基于 2026 年及以前的招考信息，2027 年安排以省教育厅和招生院校公布的文件为准。</p>
        <ul>
          {insights.guidance2027.map((item) => {
            const metric = metrics[item.tag];
            const advice = preparation[item.tag] ?? item;
            return (
              <li key={item.tag}>
                {metric && <div className="tnum"><strong>{metric.value}</strong><span>{metric.unit}</span></div>}
                <div><h3>{advice.title}</h3><p>{advice.body}</p></div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** 年份、文号与原文入口始终可见，报考细则按需展开。 */
export function PolicyArchive({ rows }: { rows: AnnualRow[] }) {
  return (
    <section className="policy-archive">
      <h2 className="text-title font-bold">省教育厅历年通知</h2>
      <ol className="divide-y divide-border">
        {rows.slice().reverse().map((row) => {
          const sections = [
            ['报名时间', row.regTime], ['考试时间', row.examTime],
            ['考试科目', row.examSubjects], ['志愿规则', row.volunteerRule],
            ['报考条件', row.policy?.eligibility], ['录取规则', row.policy?.admission],
            ['报名费用', row.policy?.fee],
          ] as const;
          return (
            <li key={row.year}>
              <div className="archive-year tnum">
                <strong>{row.year} 年</strong>
                <span>计划 {formatNumber(row.planTotal)} 人</span>
                <span>{formatNumber(row.schoolsTotal)} 所院校</span>
              </div>
              {row.docUrl && (
                <a href={row.docUrl} target="_blank" rel="noreferrer" aria-label={row.year + ' 年' + policySource(row.docUrl)}>
                  {policySource(row.docUrl) === '院校存档' ? '存档' : '原文'} <ExternalLink size={15} aria-hidden />
                </a>
              )}
              <Details inline trigger={
                <>
                  <span className="block font-semibold text-pretty">{row.docTitle ?? `${row.year} 年普通专升本通知`}</span>
                  <span className="mt-1 flex flex-wrap gap-x-4 text-caption font-normal text-muted-foreground">
                    {row.docDate && <time className="tnum">{row.docDate}</time>}
                    {row.docNumber && <span>{row.docNumber}</span>}
                  </span>
                </>
              }>
                <dl>
                  <div><dt>招生院校</dt><dd>公办 {formatNumber(row.publicSchools)} 所，民办 {formatNumber(row.privateSchools)} 所</dd></div>
                  {sections.map(([label, content]) => content && (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd><RichLine text={content} /></dd>
                    </div>
                  ))}
                </dl>
              </Details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
