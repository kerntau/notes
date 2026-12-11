'use client';

import { useMemo } from 'react';
import { Alert, Card, Tag } from 'antd';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { POLICY_MARK_LINES } from '@/lib/zsb/metrics';
import { RichLine } from '@/components/ui/rich-text';
import { SimpleChart } from '@/components/ui/simple-chart';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

export function TabHistory({
  entity,
  profile,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
}) {
  const yearEntries = useMemo(
    () => entity.years.map((y) => ({
      year: y,
      plan: entity.planByYear[String(y)] ?? null,
      applicants: entity.applicantsByYear[String(y)] ?? null,
    })),
    [entity],
  );
  const hasApplicantsSeries = yearEntries.some((e) => e.applicants != null);

  const historyLines = profile?.sections.history ?? [];
  const admissionLines = profile?.sections.admissionNotes ?? [];
  const discrepancyNotes = profile?.sections.discrepancyNotes ?? [];

  return (
    <div className="space-y-5">
      {!entity.isActive2026 && (
        <Alert
          type="info"
          showIcon
          title={
            <span className="text-xs">
              <strong>停招边界说明：</strong>该校普通专升本最后招生年份为 {entity.lastYear ?? '—'} 年。“停止普通专升本招生”仅指未列入当年湖北省普通专升本招生院校名单，不等同于学校停办或停止普通全日制本科招生。
            </span>
          }
        />
      )}

      <div className={entity.transitions.length > 0 ? 'grid gap-5 lg:grid-cols-12' : ''}>
        {yearEntries.length > 1 && (
          <div className={entity.transitions.length > 0 ? 'lg:col-span-8' : ''}>
            <Card
              title="历年全校招生计划与报名走势"
              extra={
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  累计总计划 {fmt(entity.planTotal)} 人 · {entity.firstYear}—{entity.lastYear}
                </span>
              }
            >
              <SimpleChart
                height={240}
                markLines={POLICY_MARK_LINES}
                xData={yearEntries.map((e) => e.year)}
                series={
                  hasApplicantsSeries
                    ? [
                        { name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1c5bd6' },
                        { name: '全校报名人数', data: yearEntries.map((e) => e.applicants), type: 'line', color: '#d46b17' },
                      ]
                    : [{ name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'line', color: '#1c5bd6' }]
                }
              />
            </Card>
          </div>
        )}

        {entity.transitions.length > 0 && (
          <div className="lg:col-span-4">
            <Card title="专升本招考节点变迁" className="h-full">
              <ul className="divide-y divide-[var(--c-border)]">
                {entity.transitions.map((tr, idx) => (
                  <li key={`${tr.year}-${idx}`} className="py-3 text-xs first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className="tnum font-bold text-[var(--c-fg)]">{tr.year ?? '—'} 年</span>
                      <Tag
                        color={tr.event === '停招' ? 'red' : tr.event === '转设' || tr.event === '更名' ? 'orange' : 'blue'}
                        className="m-0 text-xs"
                      >
                        {tr.event}
                      </Tag>
                    </div>
                    <p className="mt-1.5 leading-5 text-[var(--c-fg-sub)]">{tr.detail}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {historyLines.length > 0 && (
          <Card title="学校历史沿革">
            <ol className="relative space-y-3 border-l border-[var(--c-border-strong)] pl-4 text-sm leading-7 text-[var(--c-fg-sub)]">
              {historyLines.map((item, idx) => (
                <li key={idx} className="relative">
                  <span
                    aria-hidden
                    className="absolute -left-[21px] top-2.5 h-2 w-2 rounded-full border-2 border-[var(--c-card)] bg-[var(--c-accent)]"
                  />
                  <RichLine text={item} />
                </li>
              ))}
            </ol>
          </Card>
        )}

        {admissionLines.length > 0 && (
          <Card title="历年分数线、录取规则与实录记录">
            <div className="space-y-2.5 text-sm leading-7 text-[var(--c-fg-sub)]">
              {admissionLines.map((line, idx) =>
                line.startsWith('【') && line.endsWith('】') ? (
                  <h4 key={idx} className="pt-2 text-xs font-semibold tracking-wide text-[var(--c-fg)] first:pt-0">
                    {line.slice(1, -1)}
                  </h4>
                ) : (
                  <p key={idx}><RichLine text={line} /></p>
                ),
              )}
            </div>
          </Card>
        )}
      </div>

      {discrepancyNotes.length > 0 && (
        <Card title="跨年度统计口径与数据核对说明">
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-6 text-[var(--c-fg-sub)]">
            {discrepancyNotes.map((n, i) => (
              <li key={i}><RichLine text={n} /></li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
