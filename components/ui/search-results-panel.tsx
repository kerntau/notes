'use client';

// 极简全站检索结果列表组件：被页头实时下拉与 Ctrl/⌘+K 面板共同复用。
// 取消逐行蓝色标签与冗余图标，以微分组标题 + 单行紧凑条目 + 命中词高亮实现高扫读效率。

import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronRight, Loader2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  HOT_SEARCH_CHIPS,
  type SearchGroup,
  type SearchHit,
  type SearchScope,
} from '@/lib/zsb/global-search';
import { cn } from './cn';
import { SchoolEmblem } from './domain-badges';

function HighlightText({ text, query }: { text: string; query: string }) {
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter((tk) => tk.length > 0);
  if (tokens.length === 0) return <>{text}</>;

  const lower = text.toLowerCase();
  const match = tokens
    .map((tk) => ({ tk, idx: lower.indexOf(tk.toLowerCase()) }))
    .filter((x) => x.idx >= 0)
    .sort((a, b) => a.idx - b.idx)[0];

  if (!match) return <>{text}</>;
  const end = match.idx + match.tk.length;
  return (
    <>
      {text.slice(0, match.idx)}
      <span className="font-semibold text-[var(--c-accent)]">{text.slice(match.idx, end)}</span>
      {text.slice(end)}
    </>
  );
}

const GROUP_LABEL: Record<SearchGroup, { zh: string; en: string }> = {
  junior: { zh: '专科查可报', en: 'Associate Eligibility' },
  school: { zh: '招生高校', en: 'Universities' },
  major: { zh: '本科专业', en: 'Bachelor Majors' },
  course: { zh: '考试科目', en: 'Exam Subjects' },
  city: { zh: '地市高校', en: 'By City' },
  shortcut: { zh: '快捷直达', en: 'Shortcuts' },
};

const SCOPE_TABS: { key: SearchScope; zh: string; en: string }[] = [
  { key: 'all', zh: '全部', en: 'All' },
  { key: 'junior', zh: '专科', en: 'Associate' },
  { key: 'school', zh: '高校', en: 'Schools' },
  { key: 'major', zh: '本科', en: 'Majors' },
  { key: 'course', zh: '科目', en: 'Subjects' },
];

export function SearchResultsPanel({
  query,
  scope,
  onScopeChange,
  hits,
  counts,
  activeIdx,
  onHoverIdx,
  onSelect,
  onApplyQuery,
  onDirectEligible,
  recent,
  onClearRecent,
  loading = false,
  listboxId,
  maxHeightClass = 'max-h-[360px]',
  footer,
}: {
  query: string;
  scope: SearchScope;
  onScopeChange: (next: SearchScope) => void;
  hits: SearchHit[];
  counts: Record<SearchScope, number>;
  activeIdx: number;
  onHoverIdx: (idx: number) => void;
  onSelect: (hit: SearchHit) => void;
  onApplyQuery: (q: string) => void;
  onDirectEligible: (q: string) => void;
  recent: string[];
  onClearRecent: () => void;
  loading?: boolean;
  listboxId?: string;
  maxHeightClass?: string;
  footer?: ReactNode;
}) {
  const { t, isEn } = useI18n();
  const hasQuery = query.trim().length > 0;
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  // 仅展示有命中的范围筛选项，避免无意义零计数标签
  const visibleScopes = SCOPE_TABS.filter((s) => s.key === 'all' || counts[s.key] > 0);

  return (
    <div className="text-[var(--c-fg)]">
      {hasQuery && visibleScopes.length > 2 && (
        <div className="flex items-center gap-1 border-b border-[var(--c-border)] px-3 py-1.5">
          {visibleScopes.map((tab) => {
            const active = scope === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onScopeChange(tab.key)}
                className={cn(
                  'tnum inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-0.5 text-xs transition-colors',
                  active
                    ? 'bg-[var(--c-navy)] font-medium text-white dark:bg-[var(--c-accent)]'
                    : 'text-[var(--c-muted-fg)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                )}
              >
                <span>{isEn ? tab.en : tab.zh}</span>
                {tab.key !== 'all' && <span className={active ? 'opacity-85' : 'opacity-70'}>{counts[tab.key]}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className={cn('overflow-y-auto p-1.5', maxHeightClass)}>
        {!hasQuery ? (
          <div className="space-y-3 p-2">
            {recent.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--c-muted-fg)]">
                    {t('最近搜索', 'Recent')}
                  </span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onClearRecent}
                    className="cursor-pointer text-xs text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)]"
                  >
                    {t('清空', 'Clear')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recent.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onApplyQuery(item)}
                      className="cursor-pointer rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-2 py-1 text-xs text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1.5 text-xs font-medium text-[var(--c-muted-fg)]">
                {t('快捷热搜（支持拼音首字母或空格组合，如「公办 武汉」）', 'Popular (supports pinyin & multi-word)')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {HOT_SEARCH_CHIPS.map((chip) => (
                  <button
                    key={chip.query}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onApplyQuery(chip.query)}
                    className="cursor-pointer rounded-sm border border-[var(--c-border)] bg-[var(--c-surface)]/70 px-2.5 py-1 text-xs font-medium text-[var(--c-fg)] transition-colors hover:border-[var(--c-accent)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
                  >
                    {isEn ? chip.labelEn : chip.labelZh}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : hits.length > 0 ? (
          <ul ref={listRef} id={listboxId} role="listbox" className="space-y-0.5">
            {hits.map((hit, idx) => {
              const active = idx === activeIdx;
              const prevGroup = idx > 0 ? hits[idx - 1].group : null;
              const showGroupHeader = scope === 'all' && hit.group !== prevGroup;
              const label = GROUP_LABEL[hit.group];

              return (
                <li key={hit.id} role="option" aria-selected={active}>
                  {showGroupHeader && (
                    <div
                      className={cn(
                        'px-2.5 pb-1 text-xs font-medium text-[var(--c-muted-fg)]',
                        idx > 0 ? 'mt-2 border-t border-[var(--c-border)] pt-2' : 'pt-1',
                      )}
                    >
                      {isEn ? label.en : label.zh}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => onHoverIdx(idx)}
                    onClick={() => onSelect(hit)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-left transition-colors',
                      active
                        ? 'bg-[var(--c-accent-soft)] text-[var(--c-fg)]'
                        : 'text-[var(--c-fg)] hover:bg-[var(--c-surface)]/75',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      {hit.school && (
                        <SchoolEmblem
                          schoolId={hit.school.id}
                          badge={hit.school.badge}
                          name={hit.school.name}
                          type={hit.school.type}
                          size="xs"
                          className="h-4 w-4"
                        />
                      )}
                      <span className="truncate text-sm font-medium">
                        <HighlightText text={hit.title} query={query} />
                      </span>
                    </span>
                    <span className="tnum shrink-0 text-xs text-[var(--c-muted-fg)]">{hit.meta}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 px-3 py-5 text-xs text-[var(--c-muted-fg)]">
            <Loader2 size={14} className="animate-spin text-[var(--c-accent)]" aria-hidden />
            <span>{t('正在载入检索目录…', 'Loading search catalog…')}</span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 px-3 py-4">
            <span className="truncate text-xs text-[var(--c-muted-fg)]">
              {t(`未在标准目录中命中「${query.trim()}」`, `No catalog match for "${query.trim()}"`)}
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onDirectEligible(query.trim())}
              className="group inline-flex shrink-0 cursor-pointer items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
            >
              <span>{t('直接查可报', 'Search eligibility')}</span>
              <ChevronRight size={13} strokeWidth={2} aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>

      {footer}
    </div>
  );
}
