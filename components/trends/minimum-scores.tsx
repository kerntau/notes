import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import type { PublishedMinScoreRow } from '@/lib/zsb/data';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { formatNumber as fmt, formatPercent as pct, getRateTextClass } from '@/lib/zsb/metrics';
import { DataTable, proportional, type DataColumn } from '@/components/ui/data-table';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { cn } from '@/components/ui/cn';
import { Details } from '@/components/ui/details';
import { ExternalLink, Search } from '@/components/ui/icons';
import { RateLegend } from '@/components/ui/rate-legend';
import { SearchField } from '@/components/ui/search-field';
import { SelectField } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

const listFields = ['minScore', 'spec'];
const sortableFields = [...listFields, 'rate'];

function scoreId(row: PublishedMinScoreRow) {
  return row.schoolId + '-' + row.majorId;
}

function ScoreBreakdown({ row, visible }: { row: PublishedMinScoreRow; visible: string[] }) {
  const details = [
    ['minScore', '普通最低分', fmt(row.minScore)],
    ['spec', '专项最低分', fmt(row.specialMinScore)],
    ['eng', '同分末位英语', fmt(row.minEnglish)],
    ['maj', '对应专业课', fmt(row.minMajorCourse)],
    ['pa', '普通计划与报名', `${fmt(row.planRegular)} / ${fmt(row.applicants)}`],
    ['rate', '计划报名比', pct(row.planRatePct)],
  ];
  return (
    <dl className="tnum grid grid-cols-2 gap-2 rounded-md bg-muted p-3 text-sm min-[744px]:grid-cols-3">
      {details.filter(([key]) => !visible.includes(key)).map(([key, name, value]) => (
        <div key={key}>
          <dt className="text-[var(--c-muted-fg)]">{name}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MinimumScoreTable({ rows, narrow, field, onSelect }: {
  rows: PublishedMinScoreRow[];
  narrow: boolean;
  field: string;
  onSelect: (field: string) => void;
}) {
  const compact = useMediaQuery('(max-width: 1199px)');
  const [active, setActive] = useState<string[]>([]);
  const selected = sortableFields.includes(field) ? field : 'minScore';
  const visible = narrow ? [selected] : sortableFields;
  const minScoreColumns: DataColumn<PublishedMinScoreRow>[] = [
    {
      header: '本科专业',
      key: 'major',
      width: proportional(2, { minWidth: narrow ? 124 : compact ? 172 : 236 }),
      renderCell: (r) => (
        <div className="flex w-full min-w-0 items-center gap-1.5 sm:gap-2 max-[400px]:[&>:first-child]:hidden">
          <MajorCategoryBadge name={r.major} category={r.majorCategory} size="xs" />
          <Link prefetch={false}
            href={`/majors/${r.majorId}/?year=2026&track=regular&allMajors=1&q=${encodeURIComponent(r.school)}`}
            title={r.major}
            className="min-w-0 text-balance whitespace-normal font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {r.major}
          </Link>
          {r.majorCategory && (
            <span className="hidden shrink-0 whitespace-nowrap text-sm text-[var(--c-muted-fg)] xl:inline">
              {r.majorCategory}
            </span>
          )}
        </div>
      ),
    },
    {
      header: '普通最低分',
      key: 'minScore',
      width: proportional(1, { minWidth: compact ? 110 : 128 }),
      align: 'end',
      sortValue: (row) => row.minScore,
      renderCell: (r) => (
        <span className="tnum font-bold text-[var(--c-emerald)]">
          {fmt(r.minScore)}{r.totalScore != null ? <span className="font-normal text-[var(--c-muted-fg)]">/{fmt(r.totalScore)}</span> : null}
        </span>
      ),
    },
    { header: '同分末位英语', key: 'eng', width: proportional(1, { minWidth: 116 }), align: 'end', renderCell: ({ minEnglish }) => <span className="tnum">{fmt(minEnglish)}</span> },
    { header: '对应专业课', key: 'maj', width: proportional(1, { minWidth: 112 }), align: 'end', renderCell: ({ minMajorCourse }) => <span className="tnum">{fmt(minMajorCourse)}</span> },
    {
      header: '专项最低分',
      key: 'spec',
      width: proportional(1, { minWidth: compact ? 110 : 128 }),
      align: 'end',
      sortValue: (row) => row.specialMinScore,
      renderCell: ({ specialMinScore }) => <span className="tnum font-semibold text-[var(--c-amber)]">{fmt(specialMinScore)}</span>,
    },
    {
      header: '普通计划与报名',
      key: 'pa',
      width: proportional(1, { minWidth: 128 }),
      align: 'end',
      renderCell: (r) => <span className="tnum">{fmt(r.planRegular)} / {fmt(r.applicants)}</span>,
    },
    {
      header: '计划报名比',
      key: 'rate',
      width: proportional(1, { minWidth: compact ? 110 : 146 }),
      align: 'end',
      sortValue: (row) => row.planRatePct,
      renderCell: ({ planRatePct }) => <span className={cn('tnum font-semibold', getRateTextClass(planRatePct))}>{pct(planRatePct)}</span>,
    },
  ];
  const columns = compact ? minScoreColumns.filter(({ key }) => key === 'major' || visible.includes(key)) : minScoreColumns;
  return (
    <>
      {narrow && (
        <SelectField label="对比分数" isLabelHidden containerClassName="mb-2"
          value={selected} onChange={onSelect}
          options={minScoreColumns.filter(({ key }) => sortableFields.includes(key)).map(({ key, header }) => ({
            value: key, label: String(header),
          }))} />
      )}
      <DataTable label="各专业最低录取分数" idKey={scoreId} columns={columns} data={rows}
        expansion={compact ? {
          expandedKeys: new Set(active),
          getRowKey: scoreId,
          getRowLabel: (row) => row.major + '分数明细',
          onToggle: (id) => setActive((ids) => ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id]),
          renderExpanded: (row) => <ScoreBreakdown row={row} visible={visible} />,
        } : undefined}
      />
    </>
  );
}

/** 只展示已收录的专业录取结果，学校统一的退役考查线在表外说明。 */
export function MinimumScores({ publishedMinScores, params, update, archive }: {
  publishedMinScores: PublishedMinScoreRow[];
  params: Record<'subject' | 'table' | 'field', string>;
  update: (value: Partial<typeof params>) => void;
  archive: boolean;
}) {
  const { subject: majorQuery } = params;
  const narrow = useMediaQuery('(max-width: 743px)');
  const scoreTable = params.table === '1';
  const veteranScore = publishedMinScores[0]?.veteranMinScore;
  const filteredScores = useMemo(() => {
    const q = majorQuery.trim();
    return q ? publishedMinScores.filter((row) => fuzzyMatchFields([row.major, row.majorCategory], q)) : publishedMinScores;
  }, [publishedMinScores, majorQuery]);

  return (
    <section id="minimum" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 tabIndex={-1} className="outline-none">{archive ? '湖北师范大学最低分' : '普通与专项最低分'} · {filteredScores.length} 个专业</h2>
        <div className="flex flex-wrap gap-x-4 text-sm font-medium text-primary">
          <a href="https://jwc.hbnu.edu.cn/2026/0513/c3983a194406/page.htm" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:underline">
            教务处公告 <ExternalLink size={14} aria-hidden />
          </a>
          {publishedMinScores[0]?.sourceUrl && (
            <a href={publishedMinScores[0].sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:underline">
              分数表转载 <ExternalLink size={14} aria-hidden />
            </a>
          )}
        </div>
      </div>
      <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
        {archive ? '2026 年普通和专项预录取分数。' : '仅收录湖北师范大学 2026 年预录取分数。'}
        {veteranScore != null && <>退役综合考查全校统一线为 {fmt(veteranScore)} 分。</>}
      </p>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 pb-3">
        <SearchField
          label="搜索本科专业"
          placeholder={narrow ? '搜索专业' : '搜专业名称或学科门类'}
          isLabelHidden
          hasClear
          startIcon={<Search size={17} aria-hidden />}
          value={majorQuery}
          onChange={(subject) => update({ subject })}
          containerClassName="min-w-0 flex-1 sm:max-w-80"
        />
        {narrow
          ? <Button onClick={() => update({ table: scoreTable ? '' : '1' })} variant="secondary">{scoreTable ? '看列表' : '对比排序'}</Button>
          : <RateLegend />}
      </div>
      {!filteredScores.length ? (
        <div role="status" className="flex flex-wrap items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          没有匹配的本科专业
          <Button variant="ghost" className="text-primary" onClick={() => update({ subject: '' })}>清除筛选</Button>
        </div>
      ) : narrow && !scoreTable ? (
        <ul className="divide-y divide-[var(--c-border)]">
          {filteredScores.map((score) => (
            <li key={scoreId(score)} className="py-2">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <Link prefetch={false}
                  href={`/majors/${score.majorId}/?year=2026&track=regular&allMajors=1&q=${encodeURIComponent(score.school)}`}
                  className="flex min-h-11 min-w-0 items-center gap-2 text-base font-bold hover:text-[var(--c-accent)]"
                >
                  <MajorCategoryBadge name={score.major} category={score.majorCategory} size="xs" />
                  <span className="min-w-0 break-words">{score.major}</span>
                </Link>
                <p className="tnum shrink-0 text-right">
                  <span className="block text-xs text-[var(--c-muted-fg)]">普通最低分</span>
                  <strong className="text-md text-[var(--c-accent)]">{fmt(score.minScore)}</strong>
                  {score.totalScore != null && <span className="text-xs text-[var(--c-muted-fg)]"> / {fmt(score.totalScore)}</span>}
                </p>
              </div>
              <Details
                inline
                trigger={<span className="tnum text-sm text-[var(--c-fg-sub)]">专项 {fmt(score.specialMinScore)}　<span className="text-muted-foreground">分数明细</span></span>}
              >
                <ScoreBreakdown row={score} visible={listFields} />
              </Details>
            </li>
          ))}
        </ul>
      ) : (
        <MinimumScoreTable rows={filteredScores} narrow={narrow} field={params.field} onSelect={(field) => update({ field })} />
      )}
    </section>
  );
}
