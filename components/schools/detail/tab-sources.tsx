'use client';

import { Button } from '@/components/ui/button';
import { SearchField } from '@/components/ui/search-field';
import { Tooltip } from '@/components/ui/tooltip';
import { useMemo, useState } from 'react';
import { Panel } from '@/components/ui/panel';
import { StatusTag } from '@/components/ui/status-tag';
import { Details } from '@/components/ui/details';
import { EmptyState } from '@/components/ui/feedback';
import { ExternalLink, Search, ShieldCheck } from '@/components/ui/icons';
import type { ProfileMethodology, SchoolProfileDetail, SchoolProfileSource } from '@/lib/zsb/data';

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0];
  }
}

const TIER_META: Record<SchoolProfileSource['tier'], { title: string; desc: string }> = {
  official: { title: '官方原始来源', desc: '湖北省教育厅、教育部及高校官网/专升本工作网/教务处原始公告' },
  repost: { title: '官方转载与存档', desc: '阳光高考、信息公开存档及高校/政府网站转载' },
  third_party: { title: '第三方线索参考', desc: '培训机构与升学平台整理，仅供线索参考，不替代官方原文' },
};

/** 按公告标题、域名和内容筛选，始终优先列出官方原文。 */
export function TabSources({
  profile,
  methodology,
}: {
  profile: SchoolProfileDetail | null;
  methodology: ProfileMethodology | null;
}) {
  const [keyword, setKeyword] = useState('');
  const sources = profile?.sources ?? [];
  const grouped = useMemo(() => {
    const map: Record<SchoolProfileSource['tier'], SchoolProfileSource[]> = {
      official: [],
      repost: [],
      third_party: [],
    };
    const query = keyword.trim().toLowerCase();
    for (const source of sources) {
      if (query && ![source.title, source.url, source.support].some((text) => text?.toLowerCase().includes(query))) continue;
      map[source.tier].push(source);
    }
    return (['official', 'repost', 'third_party'] as const)
      .map((tier) => ({ tier, meta: TIER_META[tier], list: map[tier] }))
      .filter((g) => g.list.length > 0);
  }, [sources, keyword]);
  const matches = grouped.reduce((sum, group) => sum + group.list.length, 0);

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField
          label="搜索公告与来源"
          isLabelHidden
          placeholder="搜索公告、网站或关键词"
          value={keyword}
          onChange={setKeyword}
          startIcon={<Search size={17} aria-hidden />}
          hasClear
          containerClassName="w-full sm:w-80"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span role="status" className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-fg)]">
              <ShieldCheck size={15} className="text-[var(--c-emerald)]" aria-hidden />
              {keyword.trim() ? `找到 ${matches} 条` : `参考来源 ${sources.length} 条`}
            </span>
            {profile?.confidence && (
              <StatusTag color={profile.confidence === '高' ? 'green' : 'orange'} className="m-0 text-base">
                可信度 · {profile.confidence}
              </StatusTag>
            )}
          </div>
          <span className="tnum text-[var(--c-muted-fg)]">
            {profile?.updatedAt && `更新于 ${profile.updatedAt}`}
          </span>
        </div>
      </div>
      {matches === 0 && (
        <EmptyState
          title={keyword.trim() ? '未找到相关公告' : '暂无参考来源'}
          action={keyword.trim() ? <Button onClick={() => setKeyword('')} variant="outline">查看全部来源</Button> : undefined}
        />
      )}

      {grouped.map((g) => (
        <Panel
          key={g.tier}
          title={`${g.meta.title} · ${g.list.length} 条`}
          extra={<span className="text-sm text-[var(--c-muted-fg)]">{g.meta.desc}</span>}
        >
          <ol className="divide-y divide-[var(--c-border)]">
            {g.list.map((src, idx) => (
              <li key={`${src.url}-${idx}`} className="py-3 text-base first:pt-0 last:pb-0">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 min-w-0 items-center gap-2 font-semibold sm:min-h-8 text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                      >
                        <span className="min-w-0 break-all">{src.title}</span>
                        <ExternalLink size={15} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                      </a>
                      <Tooltip content={src.url}>
                        <span className="max-w-full break-all text-xs text-[var(--c-muted-fg)] sm:text-sm">
                          {extractHost(src.url)}
                        </span>
                      </Tooltip>
                    </div>
                    {src.support && (
                      <p className="text-sm leading-6 text-[var(--c-fg-sub)]">{src.support}</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      ))}

      {methodology && (
        <Details
          trigger={
            <span className="text-base font-semibold text-[var(--c-fg)]">
              来源选择与缺失数据说明
            </span>
          }
        >
          <div className="space-y-3 text-base leading-6 text-[var(--c-fg-sub)]">
            <p>{methodology.coverage}</p>
            <div>
              <p className="mb-1 font-semibold text-[var(--c-fg)]">缺失数据说明</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {methodology.missingDefinitions.map((m) => (
                  <li key={m.label} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2">
                    <strong className="text-[var(--c-fg)]">{m.label}</strong>　{m.meaning}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1 font-semibold text-[var(--c-fg)]">统一统计原则</p>
              <ul className="list-disc space-y-1 pl-4">
                {methodology.principles.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          </div>
        </Details>
      )}
    </div>
  );
}
