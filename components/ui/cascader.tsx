'use client';

// 基于 @base-ui/react/popover 封装的教育部高职专科三列级联选择器：
// 支持实时搜索过滤、19 大类 -> 专业类 -> 具体专业三栏点选、一键清空，零横向溢出。

import { useMemo, useState } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { Check, ChevronDown, ChevronRight, Layers, Search, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export type CascaderNode = {
  value: string;
  label: string;
  children?: CascaderNode[];
};

export interface CascaderProps {
  value?: string[];
  treeData: CascaderNode[];
  placeholder?: string;
  displayRender?: (labels: string[]) => string;
  onChange?: (value: string[] | undefined) => void;
  showClear?: boolean;
  className?: string;
}

export function Cascader({
  value,
  treeData,
  placeholder,
  displayRender,
  onChange,
  showClear = true,
  className,
}: CascaderProps) {
  const { t } = useI18n();
  const resolvedPlaceholder = placeholder ?? t('请选择', 'Select');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [l1, setL1] = useState<string | null>(value?.[0] ?? null);
  const [l2, setL2] = useState<string | null>(value?.[1] ?? null);

  const selectedLabels = useMemo(() => {
    if (!value?.length) return [];
    const out: string[] = [];
    let list: CascaderNode[] | undefined = treeData;
    for (const v of value) {
      const hit: CascaderNode | undefined = list?.find((n) => n.value === v);
      if (!hit) break;
      out.push(hit.label);
      list = hit.children;
    }
    return out;
  }, [value, treeData]);

  const activeL1 = useMemo(
    () => treeData.find((n) => n.value === (l1 ?? value?.[0])) ?? treeData[0] ?? null,
    [treeData, l1, value],
  );

  const activeL2 = useMemo(() => {
    const classes = activeL1?.children ?? [];
    return classes.find((n) => n.value === (l2 ?? value?.[1])) ?? classes[0] ?? null;
  }, [activeL1, l2, value]);

  const flatHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out: { path: string[]; labels: string[] }[] = [];
    for (const c1 of treeData) {
      for (const c2 of c1.children ?? []) {
        for (const c3 of c2.children ?? []) {
          const hay = `${c1.label} ${c2.label} ${c3.label}`.toLowerCase();
          if (hay.includes(q)) {
            out.push({
              path: [c1.value, c2.value, c3.value],
              labels: [c1.label, c2.label, c3.label],
            });
            if (out.length >= 40) return out;
          }
        }
      }
    }
    return out;
  }, [query, treeData]);

  const displayText = selectedLabels.length
    ? displayRender
      ? displayRender(selectedLabels)
      : selectedLabels.join(' / ')
    : '';

  const canClear = showClear && Boolean(value?.length);

  return (
    <div className={cn('relative inline-flex w-full items-center', className)}>
      <BasePopover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setQuery('');
            setL1(value?.[0] ?? treeData[0]?.value ?? null);
            setL2(value?.[1] ?? null);
          }
        }}
      >
        <BasePopover.Trigger
          className={cn(
            'inline-flex min-h-[36px] w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] px-3 py-1.5 text-left text-sm text-[var(--c-fg)] shadow-[var(--shadow-xs)] transition-all duration-150',
            'hover:border-[var(--c-navy)]/45 dark:hover:border-[var(--c-accent)]/60 focus-visible:border-[var(--c-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-accent-soft)]',
            'data-[popup-open]:border-[var(--c-accent)] data-[popup-open]:ring-2 data-[popup-open]:ring-[var(--c-accent-soft)]',
            canClear && 'pr-8',
          )}
        >
          <span className="inline-flex min-w-0 flex-1 items-center gap-2">
            <Layers size={14} strokeWidth={1.85} className="shrink-0 text-[var(--c-navy)] dark:text-[var(--c-accent)]" aria-hidden />
            <span className={cn('truncate', !displayText && 'text-[var(--c-muted-fg)]')}>
              {displayText || resolvedPlaceholder}
            </span>
          </span>
          {!canClear && <ChevronDown size={14} strokeWidth={2} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />}
        </BasePopover.Trigger>

        <BasePopover.Portal>
          <BasePopover.Positioner side="bottom" align="end" sideOffset={6} className="z-[90] outline-none">
            <BasePopover.Popup className="soft-fade w-[min(680px,calc(100vw-24px))] overflow-hidden rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-popover)] outline-none">
              <div className="flex items-center gap-2 border-b border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2">
                <Search size={14} strokeWidth={2} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('输入大类、专业名称或 6 位代码过滤…', 'Filter by category, major name, or 6-digit code…')}
                  className="civic-input-field min-w-0 flex-1 bg-transparent text-sm text-[var(--c-fg)] outline-none placeholder:text-[var(--c-muted-fg)]"
                />
                {query && (
                  <button
                    type="button"
                    aria-label={t('清空过滤', 'Clear filter')}
                    onClick={() => setQuery('')}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <X size={13} aria-hidden />
                  </button>
                )}
              </div>

              {query.trim() ? (
                <div className="max-h-[300px] overflow-y-auto p-1.5">
                  {flatHits.length > 0 ? (
                    <ul className="space-y-0.5">
                      {flatHits.map((hit) => {
                        const isSel = value?.[2] === hit.path[2];
                        return (
                          <li key={hit.path.join('/')}>
                            <button
                              type="button"
                              onClick={() => {
                                onChange?.(hit.path);
                                setOpen(false);
                              }}
                              className={cn(
                                'flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-sm transition-colors',
                                isSel
                                  ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                                  : 'hover:bg-[var(--c-surface)]',
                              )}
                            >
                              <span className="min-w-0 truncate">
                                <span className="font-medium text-[var(--c-fg)]">{hit.labels[2]}</span>
                                <span className="ml-2 text-xs text-[var(--c-muted-fg)]">
                                  {hit.labels[0]} / {hit.labels[1]}
                                </span>
                              </span>
                              {isSel && <Check size={14} className="shrink-0 text-[var(--c-accent)]" aria-hidden />}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="py-8 text-center text-xs text-[var(--c-muted-fg)]">
                      {t('无匹配的标准专科专业', 'No matching associate major found')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid h-[310px] grid-cols-[1fr_1fr_1.25fr] divide-x divide-[var(--c-border)]">
                  {/* 第一列：19 专业大类 */}
                  <ul className="overflow-y-auto p-1.5 space-y-0.5">
                    {treeData.map((c1) => {
                      const active = activeL1?.value === c1.value;
                      return (
                        <li key={c1.value}>
                          <button
                            type="button"
                            onMouseEnter={() => {
                              setL1(c1.value);
                              setL2(c1.children?.[0]?.value ?? null);
                            }}
                            onClick={() => {
                              setL1(c1.value);
                              setL2(c1.children?.[0]?.value ?? null);
                            }}
                            className={cn(
                              'flex w-full cursor-pointer items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-left text-xs transition-colors',
                              active
                                ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                                : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                            )}
                          >
                            <span className="truncate">{c1.label}</span>
                            <ChevronRight size={12} className="shrink-0 opacity-60" aria-hidden />
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* 第二列：专业类 */}
                  <ul className="overflow-y-auto p-1.5 space-y-0.5">
                    {(activeL1?.children ?? []).map((c2) => {
                      const active = activeL2?.value === c2.value;
                      return (
                        <li key={c2.value}>
                          <button
                            type="button"
                            onMouseEnter={() => setL2(c2.value)}
                            onClick={() => setL2(c2.value)}
                            className={cn(
                              'flex w-full cursor-pointer items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-left text-xs transition-colors',
                              active
                                ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                                : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                            )}
                          >
                            <span className="truncate">{c2.label}</span>
                            <ChevronRight size={12} className="shrink-0 opacity-60" aria-hidden />
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* 第三列：具体专科专业 */}
                  <ul className="overflow-y-auto p-1.5 space-y-0.5">
                    {(activeL2?.children ?? []).map((c3) => {
                      const selected = value?.[2] === c3.value;
                      return (
                        <li key={c3.value}>
                          <button
                            type="button"
                            onClick={() => {
                              if (activeL1 && activeL2) {
                                onChange?.([activeL1.value, activeL2.value, c3.value]);
                                setOpen(false);
                              }
                            }}
                            className={cn(
                              'flex w-full cursor-pointer items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-left text-xs transition-colors',
                              selected
                                ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                                : 'text-[var(--c-fg)] hover:bg-[var(--c-surface)]',
                            )}
                          >
                            <span className="truncate">{c3.label}</span>
                            {selected && <Check size={13} className="shrink-0 text-[var(--c-accent)]" aria-hidden />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>

      {canClear && (
        <button
          type="button"
          aria-label={t('清空已选专科', 'Clear selected associate major')}
          onClick={(e) => {
            e.stopPropagation();
            onChange?.(undefined);
          }}
          className="absolute right-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
        >
          <X size={13} strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  );
}
