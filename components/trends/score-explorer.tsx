'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { useUrlParams } from '@/lib/use-url-params';
import { parseSchoolType, schoolCategoryOf } from '@/lib/zsb/query';
import { displayExamLine, scoreSourceLabel } from '@/lib/zsb/score-lines';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import type { SchoolLineRow, SiteInsights } from '@/lib/zsb/data';
import { formatRange } from '@/lib/zsb/metrics';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { FilterOptions } from '@/components/ui/filter-options';
import { ChevronRight, ExternalLink, Search } from '@/components/ui/icons';
import { SearchField } from '@/components/ui/search-field';
import { SelectField } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/feedback';
import { LoadingRows } from '@/components/ui/loading-rows';
import { scoreDefaults, useScoreLines } from './use-score-lines';
import { MinimumScores } from './minimum-scores';
import './scores.css';

type ScoreData = NonNullable<SiteInsights['scores2026']>;
type ScoreParams = typeof scoreDefaults;

/** 独立分数页在静态正文同时保留单科线和专业最低分，支持锚点定位。 */
export function ScoreArchive({ data }: { data: ScoreData }) {
  const { params, update, externalSeq } = useUrlParams(scoreDefaults);
  return <ScoreExplorer data={data} params={params} update={update} archive navigation={externalSeq} />;
}

/** 分开呈现各校单科门槛和分专业预录取结果，两个入口共用查询及来源。 */
export function ScoreExplorer({ data, params, update, archive = false, navigation = 0 }: {
  data: ScoreData;
  params: ScoreParams;
  update: (value: Partial<ScoreParams>) => void;
  archive?: boolean;
  navigation?: number;
}) {
  const lineQuery = params.school;
  const lineTypeFilter = parseSchoolType(params.schoolType);
  const scoreView = params.scores === 'scores' ? 'scores' : 'lines';
  const { publishedMinScores, majorChoices } = data;
  const program = majorChoices.find((item) => item.value === params.program);
  const showLines = archive || scoreView === 'lines';
  const { rows: schoolLines, loading, error, retry } = useScoreLines(data.schoolLines, showLines ? program?.value ?? '' : '');
  const schoolHref = (id: string) => `/schools/${id}/?year=2026&track=all&allMajors=1` + (program ? '&q=' + encodeURIComponent(program.label) : '');
  const filteredSchoolLines = useMemo(() => {
    const q = lineQuery.trim();
    return schoolLines.filter((s) => {
      const cat = schoolCategoryOf(s);
      if (lineTypeFilter !== 'all' && cat !== lineTypeFilter) return false;
      if (q && !fuzzyMatchFields([s.school, s.location, cat, s.singleCourseLine], q)) {
        return false;
      }
      return true;
    });
  }, [schoolLines, lineTypeFilter, lineQuery]);

  // 定位前等分专业表加载完成，否则表格收起或展开会把最低分移出可视区。
  useEffect(() => {
    if (!archive || !navigation || loading || location.hash !== '#minimum') return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById('minimum');
      target?.scrollIntoView({ block: 'start', behavior: 'instant' });
      target?.querySelector('h2')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [archive, navigation, loading]);

  function minimumLink(row: SchoolLineRow) {
    if (!row.minScoreRange) return null;
    const content = <>普通最低分 {formatRange(row.minScoreRange)} 分 <ChevronRight size={14} /></>;
    const subject = program?.label ?? '';
    if (!archive) {
      return <button type="button" className="score-link" onClick={() => update({ scores: 'scores', subject })}>{content}</button>;
    }
    // 让专业和锚点进入同一条历史记录，避免锚点导航把尚未写入地址的输入重置。
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, subject })) {
      if (value && value !== scoreDefaults[key as keyof ScoreParams]) query.set(key, value);
    }
    const href = query.size ? `/trends/scores/?${query}#minimum` : '/trends/scores/#minimum';
    return <Link prefetch={false} scroll={false} href={href} className="score-link">{content}</Link>;
  }

  return (
    <div className={archive ? 'score-archive' : 'space-y-3 sm:space-y-5'}>
      {archive ? (
        <nav className="score-jumps" aria-label="分数线目录">
          <a href="#lines">各校单科线</a>
          <a href="#minimum">专业最低分</a>
          <Link prefetch={false} href="/trends/2026/#admission">录取规则<ChevronRight size={15} /></Link>
        </nav>
      ) : (
        <FilterOptions<'lines' | 'scores'>
          label="分数类型"
          value={scoreView}
          onChange={(scores) => update({ scores })}
          size="sm"
          options={[
            { value: 'lines', label: '各校单科线' },
            { value: 'scores', label: '专业最低分' },
          ]}
        />
      )}
      {showLines && (
        <section id="lines" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
            <h2>{loading || error ? '单科最低控制线' : `单科最低控制线 · ${filteredSchoolLines.length} 所`}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">单科控制线是各科的成绩门槛，达到门槛后仍需参加专业排名。</p>
          </div>
          <div className="score-options grid min-w-0 grid-cols-[minmax(0,1fr)_7rem] items-center gap-2 pb-3 sm:flex sm:flex-wrap">
            <SearchField
              label="搜院校、城市或控线"
              isLabelHidden
              hasClear
              startIcon={<Search size={17} className="text-[var(--c-accent)]" aria-hidden />}
              placeholder="搜院校、城市或控线"
              value={lineQuery}
              onChange={(school) => update({ school })}
              containerClassName="col-span-full min-w-0 flex-1 sm:max-w-80"
            />
            <SelectField label="按本科专业比较控制线" hasSearch hasClear isLabelHidden
              value={program?.value ?? ''} onChange={(program) => update({ program: program || '' })}
              placeholder="全部本科专业" searchPlaceholder="搜索本科专业名称" emptySearchText="未找到招生专业"
              options={majorChoices} containerClassName="min-w-0 sm:w-52" />
            <FilterOptions
              label="院校性质"
              compactOnMobile
              size="sm"
              value={lineTypeFilter}
              onChange={(schoolType) => update({ schoolType })}
              options={[
                { value: 'all', label: '全部' },
                { value: '公办', label: '公办' },
                { value: '民办', label: '民办' },
              ]}
            />
          </div>
          {loading ? <LoadingRows rows={5} /> : error ? (
            <ErrorState message="分专业控制线加载失败" action={<Button variant="outline" onClick={retry}>重试</Button>} />
          ) : !filteredSchoolLines.length ? (
            <div role="status" className="flex flex-wrap items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              没有匹配的院校
              <Button variant="ghost" className="text-primary" onClick={() => update({ program: '', school: '', schoolType: 'all' })}>清除筛选</Button>
            </div>
          ) : (
            <table className="score-lines" aria-label="招生院校单科控制线">
              <thead>
                <tr><th scope="col">招生高校</th><th scope="col">性质与卷面总分</th><th scope="col">2026 单科最低控制线</th><th scope="col">来源</th></tr>
              </thead>
              <tbody>
                {filteredSchoolLines.map((row) => {
                  const source = row.sourceUrl && scoreSourceLabel(row.sourceUrl);
                  const estimated = row.singleCourseLine.includes('推导') && !row.totalScoreText.includes('推算');
                  return (
                    <tr key={row.schoolId}>
                      <th scope="row">
                        <Link prefetch={false} href={schoolHref(row.schoolId)}>
                          <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="sm" />
                          <span>{row.school}</span>
                        </Link>
                      </th>
                      <td>
                        <span className="score-category">{schoolCategoryOf(row)} · </span>
                        <span className="score-paper">卷面 </span>{row.totalScoreText}{estimated && '（推算）'}
                      </td>
                      <td><p>{displayExamLine(row.singleCourseLine)}</p>{minimumLink(row)}</td>
                      <td>
                        {row.sourceUrl && <a className="score-link" href={row.sourceUrl} target="_blank" rel="noreferrer" aria-label={row.school + '单科线' + source}>
                          {source}<ExternalLink size={14} />
                        </a>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}
      {(archive || scoreView === 'scores') && (
        <MinimumScores publishedMinScores={publishedMinScores} params={params} update={update} archive={archive} />
      )}
    </div>
  );
}
