'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import { Button } from '@/components/ui/button';
import { Popover } from 'radix-ui';
import { cn } from './cn';
import { Search, X } from '@/components/ui/icons';
import { MATCH_KIND_LABEL, type SearchHit } from '@/lib/zsb/search';
import { HighlightText } from './highlight-text';
import { MajorCategoryBadge, SchoolEmblem } from './domain-badges';
import { StatusTag } from './status-tag';

export type SearchOption = {
  id: string;
  label: string;
  auxiliaryData?: { group?: string };
  hit?: SearchHit;
  sub?: string;
};

/** 保留院校、本科和专科的独立标识，支持同名条目按分组展示。 */
export function searchOption(hit: SearchHit, group?: string): SearchOption {
  const { kind, id, name, sub } = hit.item;
  return { id: `${kind}:${id}`, label: name, hit, sub, auxiliaryData: { group } };
}

function renderOption({ label, hit, sub, auxiliaryData }: SearchOption) {
  const entry = hit?.item;
  const tag = hit && MATCH_KIND_LABEL[hit.matchKind];
  const course = hit?.matchKind === 'course' ? hit.matchedTerm : '';
  const alias = hit?.matchKind === 'short_alias' || hit?.matchKind === 'old_alias';
  const mobileHint = entry?.kind === 'school' ? entry.city : hit?.matchKind === 'code' ? hit.matchedTerm : entry?.code;
  return (
    <span className="flex w-full min-w-0 items-center justify-between gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5">
        {entry && auxiliaryData?.group && (
          <StatusTag className="shrink-0" color={entry.kind === 'junior' ? 'blue' : 'default'}>
            {entry.kind === 'junior' ? '专科' : entry.kind === 'major' ? '本科' : '院校'}
          </StatusTag>
        )}
        {entry?.kind === 'school' && (
          <SchoolEmblem schoolId={entry.id} badge={entry.badge} name={entry.name} type={entry.type} size="xs" />
        )}
        {entry?.kind === 'major' && <MajorCategoryBadge name={entry.name} category={entry.category} size="xs" />}
        <span className="min-w-0">
          <HighlightText text={label} indices={hit?.matchIndices} className="break-words font-medium text-[var(--c-fg)]" />
          {course && <span className="mt-0.5 block text-caption break-words text-primary">考 {course}</span>}
          {entry?.isActive === false && <span className="block text-xs text-muted-foreground sm:hidden">历史招生</span>}
        </span>
        {tag && <StatusTag className={cn('shrink-0 text-xs', mobileHint && 'max-sm:hidden')}>{alias && hit.matchedTerm ? `${tag} · ${hit.matchedTerm}` : tag}</StatusTag>}
      </span>
      {mobileHint && <span className="tnum shrink-0 text-xs text-muted-foreground sm:hidden">{mobileHint}</span>}
      {sub && <span className="tnum hidden max-w-[45%] shrink-0 text-right text-xs text-muted-foreground sm:inline">{sub}</span>}
    </span>
  );
}

/** 搜索词与已选项分开保存，回车可提交原文，方向键可选中候选项。 */
export function MajorSearch({
  value, label, placeholder, submitLabel, search, onSelect, onSubmit, onClear, onFocus, fallback,
  extraControls, onDraftChange, isLabelHidden = false, autoFocus = false, className,
}: {
  value: string;
  fallback?: { action: string; name: string };
  label: string;
  placeholder: string;
  submitLabel: string;
  search: (query: string) => SearchOption[] | Promise<SearchOption[]>;
  onSelect: (item: SearchOption) => void;
  onSubmit: (query: string) => void;
  onClear: () => void;
  onFocus?: () => void;
  onDraftChange?: (value: string) => void;
  extraControls?: ReactNode;
  isLabelHidden?: boolean;
  autoFocus?: boolean;
  className: string;
}) {
  const compact = useMediaQuery('(max-width: 1023px)');
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [composing, setComposing] = useState(false);
  const [{ term, matches }, setResults] = useState<{ term: string; matches: SearchOption[] }>({ term: '', matches: [] });
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const query = (draft ?? value).trim();
  const hasResults = open && !composing && !!query && matches.length > 0;
  const refreshing = term !== query;
  const selected = hasResults && !refreshing ? matches[active] : undefined;

  // 慢网下用户可能在脚本就绪之前已经输入，先接管浏览器里的实际内容。
  useLayoutEffect(() => {
    const field = input.current;
    if (!field || field.value === field.defaultValue) return;
    setDraft(field.value);
    onDraftChange?.(field.value);
    if (field === document.activeElement) setOpen(true);
  }, []);

  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [term]);

  useEffect(() => {
    if (!open || composing || !query) return;
    let current = true;
    const timer = window.setTimeout(() => { if (current) setPending(true); }, 180);
    // 输入法提交后才检索，迟到的响应不能覆盖新词或重新打开建议层。
    void Promise.resolve(search(query)).then((options) => {
      if (!current) return;
      window.clearTimeout(timer);
      setPending(false);
      const exact = options.findIndex((option) => option.label === query);
      const raw = { id: 'query', label: query };
      const next = [...options];
      if (exact > 0) next.unshift(...next.splice(exact, 1));
      if (exact < 0) {
        // 别名、拼音和缩写可能同名，提交时由检索器判断是否唯一。
        next.unshift(raw);
      }
      setResults({ term: query, matches: next });
      setActive(0);
    });
    return () => { current = false; window.clearTimeout(timer); };
  }, [open, composing, query, search]);

  function choose(item?: SearchOption) {
    setOpen(false);
    input.current?.blur();
    if (item && item.id !== 'query') {
      setDraft(item.label);
      onDraftChange?.(item.label);
      onSelect(item);
    } else {
      onSubmit(query);
    }
  }

  function move(index: number) {
    const next = (index + matches.length) % matches.length;
    setActive(next);
    document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' });
  }

  const submit = <Button type="submit" size="lg" className="shrink-0">{submitLabel}</Button>;
  return (
    <form ref={form} role="search" action={fallback?.action} aria-label={label} className={className} onSubmit={(event) => {
      event.preventDefault();
      if (!composing) choose(selected);
    }}>
      <div className="flex min-w-0 flex-1 items-end gap-1">
        <Popover.Root open={hasResults} onOpenChange={setOpen}>
          <div className="min-w-0 flex-1">
            {!isLabelHidden && <div className="mb-1.5 font-medium">{label}</div>}
            <Popover.Anchor virtualRef={extraControls ? field : form} />
            <div ref={field} data-slot="major-search" className="flex h-11 min-w-0 items-center gap-2 rounded-md border border-input bg-card pl-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
              <Search size={18} className="shrink-0 text-muted-foreground" />
              <input
                ref={input} name={fallback?.name} type="text" role="combobox" aria-label={label} aria-autocomplete="list"
                aria-expanded={hasResults} aria-controls={hasResults ? listId : undefined}
                aria-activedescendant={selected ? listId + '-' + active : undefined}
                placeholder={placeholder} autoFocus={autoFocus} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
                value={draft ?? value} className="h-full min-h-11 min-w-0 flex-1 text-md outline-none placeholder:text-muted-foreground"
                onFocus={(event) => {
                  onFocus?.();
                  if (value && draft == null) event.currentTarget.select();
                  setOpen(true);
                }}
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={() => setComposing(false)}
                onChange={(event) => {
                  const next = event.target.value;
                  setDraft(next);
                  onDraftChange?.(next);
                  setPending(false);
                  setOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || composing || event.keyCode === 229) {
                    event.stopPropagation();
                    return;
                  }
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    if (!hasResults || refreshing) setOpen(true);
                    else move(active + (event.key === 'ArrowDown' ? 1 : -1));
                  } else if (event.key === 'Enter') {
                    event.preventDefault();
                    choose(selected);
                  } else if (event.key === 'Tab' || event.key === 'Escape') {
                    setOpen(false);
                  }
                }}
              />
              {(draft ?? value) && (
                <Button type="button" size="icon" aria-label="清空搜索" variant="ghost" onClick={() => {
                  setDraft('');
                  setResults({ term: '', matches: [] });
                  setPending(false);
                  onClear();
                  input.current?.focus();
                }}>
                  <X size={16} />
                </Button>
              )}
            </div>
            <span className="sr-only" role="status">{open && !composing && query && (pending
              ? '正在查找' : hasResults ? `共 ${matches.length} 个选项，可用上下方向键选择` : '')}</span>
            <Popover.Portal>
              <Popover.Content sideOffset={6} align="start" collisionPadding={10} role="presentation"
                onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={(e) => e.preventDefault()}
                onInteractOutside={(e) => { if (form.current?.contains(e.target as Node)) e.preventDefault(); }}
                className="z-[80] w-[max(278px,var(--radix-popover-trigger-width))] max-w-[calc(100vw-20px)] overflow-hidden rounded-lg border border-border bg-popover shadow-md">
                <div ref={list} role="listbox" id={listId} aria-busy={refreshing} inert={refreshing} aria-label={label + '建议'} className="max-h-[min(364px,calc(var(--radix-popover-content-available-height)-2px))] overflow-y-auto overscroll-contain p-1.5">
                  {pending ? <div role="presentation" className="p-3 text-sm text-muted-foreground">正在查找…</div> : matches.length === 1 && matches[0].id === 'query' && (
                    <div role="presentation" className="px-2 py-2 text-caption text-muted-foreground">没有匹配的建议，可继续按关键词查询。</div>
                  )}
                  {!pending && matches.map((item, index) => (
                    <div key={item.id} id={listId + '-' + index} role="option" aria-selected={active === index} data-slot="search-option"
                      onMouseDown={(event) => event.preventDefault()}
                      onPointerMove={(event) => { if (event.pointerType === 'mouse') setActive(index); }}
                      onClick={() => choose(item)}
                      className={cn('flex min-h-11 cursor-pointer items-center rounded-md px-2 py-2 text-sm aria-selected:bg-accent', item.id === 'query' && 'text-primary')}>
                      {item.id === 'query' ? <span className="min-w-0 break-all">{submitLabel}「{item.label}」</span> : renderOption(item)}
                    </div>
                  ))}
                </div>
              </Popover.Content>
            </Popover.Portal>
          </div>
        </Popover.Root>
        {compact && extraControls && submit}
      </div>
      {extraControls && (
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:flex-nowrap">
          {extraControls}
        </div>
      )}
      {(!compact || !extraControls) && submit}
    </form>
  );
}
