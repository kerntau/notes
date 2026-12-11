'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Checkbox, Collapse, Input, Segmented, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExternalLink, Search } from 'lucide-react';
import { loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';
import { ExamMetaTags, buildRateScopeNote } from '@/components/zsb/plan-badges';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

type MatrixMetric = 'plan' | 'applicants' | 'rate';

type SchoolMatrixRow = {
  majorId: string;
  major: string;
  code: string | null;
  category: string | null;
  activeInLatest: boolean;
  lastYear: number;
  byYear: Record<number, { total: number | null; regular: number | null; applicants: number | null; rate: number | null }>;
  latestVal: number;
};

export function TabMajors({
  entity,
  latestYear,
  plansByYear,
}: {
  entity: SchoolEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { prefs } = useZsbPrefs();
  const availableYears = useMemo(
    () => Object.keys(plansByYear).map(Number).sort((a, b) => b - a),
    [plansByYear],
  );
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? latestYear);
  const [viewMode, setViewMode] = useState<'cards' | 'matrix'>('cards');
  const [matrixMetric, setMatrixMetric] = useState<MatrixMetric>('plan');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex().then((idx) => { if (alive) setVocIndex(idx); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const historyByMajor = useMemo(() => {
    const map = new Map<string, NonNullable<PlanRow['history']>>();
    const ys = Object.keys(plansByYear).map(Number).sort((a, b) => a - b);
    for (const y of ys) {
      for (const r of plansByYear[y] ?? []) {
        if (!map.has(r.majorId)) map.set(r.majorId, []);
        map.get(r.majorId)!.push({
          year: y,
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          admitted: r.admittedNum ?? null,
          minScore: r.minScoreNum ?? null,
        });
      }
    }
    return map;
  }, [plansByYear]);

  const plans = useMemo(() => plansByYear[selectedYear] ?? [], [plansByYear, selectedYear]);
  const juniorTerm = prefs.juniorMajor.trim();
  const resolvedJunior = useMemo(
    () => (juniorTerm.length >= 2 ? resolveJuniorMajor(juniorTerm, vocIndex) : null),
    [juniorTerm, vocIndex],
  );

  const annotated = useMemo(
    () => plans.map((row) => {
      const m = resolvedJunior ? matchScopeDetail(parseScope(row.scope), resolvedJunior) : null;
      return {
        row,
        history: historyByMajor.get(row.majorId) ?? row.history ?? [],
        level: m?.level ?? null,
        reason: m?.reason ?? null,
        courses: [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)),
      };
    }),
    [plans, historyByMajor, resolvedJunior],
  );

  const eligibleCount = useMemo(
    () => annotated.filter((i) => i.level === 'yes' || i.level === 'category' || i.level === 'unrestricted').length,
    [annotated],
  );

  const visible = useMemo(() => {
    return annotated.filter(({ row, level, courses }) => {
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      if (keyword.trim()) {
        if (!fuzzyMatchFields([row.major, row.code, row.scope, row.majorCategory, row.examBooks, ...courses], keyword)) {
          return false;
        }
      }
      return true;
    });
  }, [annotated, onlyEligible, resolvedJunior, keyword]);

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo<SchoolMatrixRow[]>(() => {
    const map = new Map<string, SchoolMatrixRow>();
    for (const y of availableYears) {
      for (const r of plansByYear[y] ?? []) {
        let entry = map.get(r.majorId);
        if (!entry) {
          entry = {
            majorId: r.majorId,
            major: r.major,
            code: r.code ?? null,
            category: r.majorCategory ?? null,
            activeInLatest: false,
            lastYear: y,
            byYear: {},
            latestVal: 0,
          };
          map.set(r.majorId, entry);
        }
        entry.byYear[y] = {
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          rate: r.planRatePct ?? null,
        };
        if (y > entry.lastYear) entry.lastYear = y;
        if (y === latestYear) {
          entry.activeInLatest = true;
          entry.latestVal = r.planTotalNum ?? r.planRegularNum ?? 0;
        }
      }
    }

    return [...map.values()]
      .filter((row) => !keyword.trim() || fuzzyMatchFields([row.major, row.code, row.category], keyword))
      .sort((a, b) => {
        if (a.activeInLatest !== b.activeInLatest) return a.activeInLatest ? -1 : 1;
        return b.latestVal - a.latestVal || b.lastYear - a.lastYear || a.major.localeCompare(b.major, 'zh-CN');
      });
  }, [plansByYear, availableYears, latestYear, keyword]);

  const matrixColumns: ColumnsType<SchoolMatrixRow> = useMemo(
    () => [
      {
        title: '本科专业',
        dataIndex: 'major',
        key: 'major',
        fixed: 'left',
        width: 192,
        render: (_, row) => (
          <Link
            href={`/majors/${row.majorId}`}
            title={row.major}
            className="flex w-full min-w-0 items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:gap-2"
          >
            <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
            <span className="min-w-0 truncate">{row.major}</span>
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 78,
        render: (_: unknown, row: SchoolMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>;
          }
          if (matrixMetric === 'applicants') {
            return cell.applicants != null
              ? <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.applicants)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          return cell.rate != null
            ? <span className={cn('tnum font-semibold', getRateTextClass(cell.rate))}>{cell.rate}%</span>
            : <span className="text-[var(--c-border-strong)]">—</span>;
        },
      })),
      {
        title: '状态',
        key: 'status',
        align: 'right',
        width: 96,
        render: (_, row) =>
          row.activeInLatest ? (
            <Tag color="green" className="m-0 text-xs">{latestYear}在招</Tag>
          ) : (
            <Tag className="m-0 text-xs">最近{row.lastYear}年</Tag>
          ),
      },
    ],
    [matrixYears, matrixMetric, latestYear],
  );

  const discontinuedMajors = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  return (
    <div className="space-y-4">
      <Card
        styles={{ body: { padding: 0 } }}
        title={
          <div className="space-y-1 py-1">
            <div className="text-sm font-bold text-[var(--c-fg)]">
              {viewMode === 'matrix'
                ? `各专业历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`
                : `${selectedYear} 年招生专业、分数线与考试科目`}
            </div>
            <p className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
              {viewMode === 'matrix'
                ? `共汇总 ${matrixRows.length} 个专业 · 固定首列横向对照`
                : `显示 ${visible.length} / ${plans.length} 个专业 · 附历年人数、单科控线与教材`}
            </p>
            <RateLegend className="font-normal" />
          </div>
        }
        extra={
          <div className="flex flex-wrap items-center gap-2 py-2">
            <Segmented<'cards' | 'matrix'>
              size="small"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'cards', label: '详细与科目' },
                { value: 'matrix', label: '历年总表' },
              ]}
            />

            {viewMode === 'matrix' && (
              <Segmented<MatrixMetric>
                size="small"
                value={matrixMetric}
                onChange={setMatrixMetric}
                options={[
                  { value: 'plan', label: '计划' },
                  { value: 'applicants', label: '报名' },
                  { value: 'rate', label: '计划/报名比' },
                ]}
              />
            )}

            {viewMode === 'cards' && availableYears.length > 1 && (
              <Select
                size="small"
                value={String(selectedYear)}
                options={availableYears.map((y) => ({ value: String(y), label: `${y} 年` }))}
                onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                className="w-[92px]"
              />
            )}

            {viewMode === 'cards' && juniorTerm.length >= 2 && (
              <>
                <Tag color="blue" className="m-0 text-xs">「{juniorTerm}」可报 {eligibleCount} 个</Tag>
                <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                  <span className="text-xs">仅看可报</span>
                </Checkbox>
              </>
            )}

            <Input
              size="small"
              allowClear
              prefix={<Search size={13} className="text-[var(--c-muted-fg)]" aria-hidden />}
              placeholder="模糊搜专业、科目或教材"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-[180px]"
            />
          </div>
        }
      >
        {viewMode === 'matrix' ? (
          <Table<SchoolMatrixRow>
            rowKey="majorId"
            size="small"
            columns={matrixColumns}
            dataSource={matrixRows}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <ul className="divide-y divide-[var(--c-border)]">
            {visible.map(({ row, history, level, reason, courses }) => {
              const customLine = row.examLine && row.examLine !== entity.latestLine ? row.examLine : null;
              const hasDrawer = Boolean(row.examBooks || row.scope || row.note || customLine || row.examQuestionLimit || row.scoreNote);
              const drawerTags = [
                row.scope ? '报考范围' : null,
                row.examBooks ? '参考教材' : null,
                customLine || row.examQuestionLimit || row.scoreNote ? '分数线/单科线' : null,
                row.note ? '备注' : null,
              ].filter(Boolean);

              return (
                <li key={`${row.schoolId}-${row.majorId}`} className="px-4 py-4 transition-colors hover:bg-[var(--c-accent-soft)]/30 sm:px-5">
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <MajorCategoryBadge name={row.major} category={row.majorCategory} size="sm" className="mt-0.5" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/majors/${row.majorId}`} className="text-base font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {row.major}
                          </Link>
                          {row.code && <span className="tnum text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
                          {row.majorCategory && <Tag className="m-0 text-xs">{row.majorCategory}</Tag>}
                          {level === 'yes' && (
                            <Tag color="green" className="m-0 text-xs">专业明确可报{reason ? ` · ${reason}` : ''}</Tag>
                          )}
                          {level === 'category' && (
                            <Tag color="purple" className="m-0 text-xs">所属大类覆盖{reason ? ` · ${reason}` : ''}</Tag>
                          )}
                          {level === 'unrestricted' && (
                            <Tag color="blue" className="m-0 text-xs">不限专业</Tag>
                          )}
                        </div>

                        <div className="tnum flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)]">
                          <Tag color="blue" className="m-0 text-xs">
                            {row.examPublicCourse ? '英语 + ' : ''}{courses.length ? courses.join(' + ') : '科目未公布'}
                            {row.examTotalScoreNum ? ` · ${row.examTotalScoreNum}分` : ''}
                          </Tag>
                          <ExamMetaTags
                            examStability={row.examStability}
                            examStabilityNote={row.examStabilityNote}
                            examTotalScoreNum={row.examTotalScoreNum}
                            examPublicCourse={row.examPublicCourse}
                          />
                          <span className="text-[var(--c-muted-fg)]">
                            {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
                          </span>
                          <span className="text-[var(--c-muted-fg)]">
                            普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)}
                            {row.planSkillNum != null && row.planSkillNum > 0 ? ` · 技能 ${fmt(row.planSkillNum)}` : ''}
                          </span>
                          {row.minScoreNum != null && (
                            <Tag color="green" className="m-0 text-xs font-semibold">
                              最低 {row.minScoreNum} 分{row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}
                            </Tag>
                          )}
                          {row.specialMinScoreNum != null && (
                            <Tag color="orange" className="m-0 text-xs">专项 {row.specialMinScoreNum} 分</Tag>
                          )}
                          {row.veteranMinScoreNum != null && (
                            <Tag className="m-0 text-xs">退役 {row.veteranMinScoreNum} 分</Tag>
                          )}
                          {row.specialAdmittedNum != null && (
                            <Tag color="blue" className="m-0 text-xs">专项实录 {row.specialAdmittedNum} 人</Tag>
                          )}
                        </div>

                        <PlanHistoryStrip history={history} activeYear={selectedYear} mode="regular" maxRecent={5} />

                        {hasDrawer && (
                          <Collapse
                            ghost
                            size="small"
                            destroyOnHidden
                            className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
                            items={[
                              {
                                key: 'd',
                                label: (
                                  <span className="block truncate text-xs text-[var(--c-fg-sub)]">
                                    <span className="font-medium">{drawerTags.join(' · ')}</span>
                                    {row.scope && (
                                      <span className="text-[var(--c-muted-fg)]">
                                        {' '}— {row.scope.length > 42 ? `${row.scope.slice(0, 42)}…` : row.scope}
                                      </span>
                                    )}
                                  </span>
                                ),
                                children: (
                                  <div className="space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 text-xs leading-5">
                                    {row.scope && (
                                      <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">
                                        <strong className="font-semibold">报考范围：</strong>{row.scope}
                                      </p>
                                    )}
                                    {row.examBooks && (
                                      <p className="break-words text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">参考教材：</strong>{row.examBooks}
                                      </p>
                                    )}
                                    {customLine && (
                                      <p className="text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">专业单科线：</strong>{customLine}
                                      </p>
                                    )}
                                    {row.examQuestionLimit && (
                                      <p className="text-[var(--c-amber)]">
                                        <strong className="font-semibold">题型要求：</strong>{row.examQuestionLimit}
                                      </p>
                                    )}
                                    {row.note && <p className="text-[var(--c-muted-fg)]">备注：{row.note}</p>}
                                    {row.scoreNote && (
                                      <p className="text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">分数线与控线说明：</strong>{row.scoreNote}
                                      </p>
                                    )}
                                    <div className="flex flex-wrap items-center gap-4">
                                      {row.sourceUrl && (
                                        <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                                          简章原文 <ExternalLink size={11} aria-hidden />
                                        </a>
                                      )}
                                      {row.scoreSourceUrl && (
                                        <a href={row.scoreSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                                          分数线/控线公告 <ExternalLink size={11} aria-hidden />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ),
                              },
                            ]}
                          />
                        )}
                      </div>
                    </div>

                    <PlanMetric
                      plan={row.planTotalNum}
                      planLabel={`${selectedYear} 计划`}
                      applicants={row.applicantsNum}
                      ratePct={row.planRatePct}
                      subText={row.admittedNum != null ? `录取 ${fmt(row.admittedNum)} 人` : `${selectedYear} 招生计划`}
                      rateScopeNote={buildRateScopeNote({
                        track: 'regular',
                        applicantsSource: row.applicantsSource,
                        planIncludesAllTracks: true,
                      })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {discontinuedMajors.length > 0 && (
        <Collapse
          items={[
            {
              key: 'disc',
              label: (
                <span className="text-xs font-semibold text-[var(--c-amber)]">
                  避坑提醒：该校近年曾招、{latestYear} 年未招生的专业（{discontinuedMajors.length} 个）
                </span>
              ),
              children: (
                <div className="flex flex-wrap gap-2">
                  {discontinuedMajors.map((m) => (
                    <Link key={m.majorId} href={`/majors/${m.majorId}`}>
                      <Tag className="tnum m-0 cursor-pointer hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]">
                        <strong>{m.major}</strong> · 最近 {m.lastYear} 年招 {fmt(m.byYear[m.lastYear]?.total)} 人
                      </Tag>
                    </Link>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
