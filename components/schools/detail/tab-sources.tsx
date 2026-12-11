'use client';

import { useMemo } from 'react';
import { Card, Collapse, Tag, Tooltip } from 'antd';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { ProfileMethodology, SchoolProfileDetail, SchoolProfileSource } from '@/lib/zsb/data';

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0];
  }
}

const TIER_META: Record<SchoolProfileSource['tier'], { title: string; color: string; desc: string }> = {
  official: { title: '官方原始来源', color: 'green', desc: '湖北省教育厅、教育部及高校官网/专升本工作网/教务处原始公告' },
  repost: { title: '官方转载与存档', color: 'blue', desc: '阳光高考、信息公开存档及高校/政府网站转载' },
  third_party: { title: '第三方线索参考', color: 'orange', desc: '培训机构与升学平台整理，仅供线索参考，不替代官方原文' },
};

export function TabSources({
  profile,
  methodology,
}: {
  profile: SchoolProfileDetail | null;
  methodology: ProfileMethodology | null;
}) {
  const sources = profile?.sources ?? [];
  const grouped = useMemo(() => {
    const map: Record<SchoolProfileSource['tier'], SchoolProfileSource[]> = {
      official: [],
      repost: [],
      third_party: [],
    };
    for (const s of sources) map[s.tier].push(s);
    return (['official', 'repost', 'third_party'] as const)
      .map((tier) => ({ tier, meta: TIER_META[tier], list: map[tier] }))
      .filter((g) => g.list.length > 0);
  }, [sources]);

  return (
    <div className="space-y-5">
      <Card size="small">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-fg)]">
              <ShieldCheck size={15} className="text-[var(--c-emerald)]" aria-hidden />
              本档案共核验去重来源 {sources.length} 条
            </span>
            {profile?.confidence && (
              <Tag color={profile.confidence === '高' ? 'green' : 'orange'} className="m-0 text-xs">
                整体置信度：{profile.confidence}
              </Tag>
            )}
          </div>
          <span className="tnum text-[var(--c-muted-fg)]">
            信息核验截止：{profile?.updatedAt ?? '2026-12-11'}
          </span>
        </div>
      </Card>

      {grouped.map((g) => (
        <Card
          key={g.tier}
          size="small"
          title={
            <div className="flex flex-wrap items-center gap-2">
              <Tag color={g.meta.color} className="m-0 text-xs font-semibold">
                {g.meta.title}（{g.list.length}）
              </Tag>
              <span className="text-xs font-normal text-[var(--c-muted-fg)]">{g.meta.desc}</span>
            </div>
          }
        >
          <ol className="divide-y divide-[var(--c-border)]">
            {g.list.map((src, idx) => (
              <li key={`${src.url}-${idx}`} className="py-2.5 text-xs first:pt-0 last:pb-0">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                      >
                        <span className="break-words">{src.title}</span>
                        <ExternalLink size={11} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                      </a>
                      <Tooltip title={src.url}>
                        <span className="rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--c-muted-fg)]">
                          {extractHost(src.url)}
                        </span>
                      </Tooltip>
                    </div>
                    {src.support && (
                      <p className="leading-5 text-[var(--c-fg-sub)]">支撑内容：{src.support}</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      ))}

      {methodology && (
        <Collapse
          items={[
            {
              key: 'method',
              label: (
                <span className="text-xs font-semibold text-[var(--c-fg)]">
                  档案调查口径、来源优先级与缺失数据定义说明
                </span>
              ),
              children: (
                <div className="space-y-3 text-xs leading-6 text-[var(--c-fg-sub)]">
                  <p>{methodology.coverage}</p>
                  <div>
                    <p className="mb-1 font-semibold text-[var(--c-fg)]">缺失数据四种标准口径：</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {methodology.missingDefinitions.map((m) => (
                        <li key={m.label} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2">
                          <strong className="text-[var(--c-fg)]">{m.label}：</strong>{m.meaning}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 font-semibold text-[var(--c-fg)]">统一统计原则：</p>
                    <ul className="list-disc space-y-1 pl-4">
                      {methodology.principles.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
