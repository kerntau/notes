'use client';

// 通用专科专业模糊检索与教育部 19 大类级联选择条：供「查可报」与「择校分析」共享。
// 搜索输入支持简称/旧称/拼音首字母/跳字/容错，回车未精确命中标准目录时提供 Top 5 智能纠偏候选。

import { useEffect, useMemo, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Cascader, Input, Tag } from 'antd';
import { Search } from 'lucide-react';
import { loadSearchIndex, type SearchIndexEntry } from '@/lib/zsb/data';
import { MATCH_KIND_LABEL, fuzzyMatchFields, searchEntries, suggestJuniorMajors } from '@/lib/zsb/search';
import {
  resolveJuniorMajor,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { HighlightText } from '@/components/ui/highlight-text';
import { cn } from '@/components/ui/cn';

export const DEFAULT_HOT_JUNIORS = [
  '护理',
  '计算机应用技术',
  '学前教育',
  '大数据与会计',
  '电子商务',
  '机电一体化技术',
];

export function JuniorMajorPicker({
  value,
  onCommit,
  vocIndex,
  vocGroups,
  extraDict = [],
  hotMajors = DEFAULT_HOT_JUNIORS,
  submitLabel = '查询',
  extraControls,
  emptyHint,
  footer,
}: {
  value: string;
  onCommit: (next: string) => void;
  vocIndex: VocationalIndex | null;
  vocGroups: VocationalCategoryGroup[];
  extraDict?: { name: string; count: number }[];
  hotMajors?: string[];
  submitLabel?: string;
  extraControls?: React.ReactNode;
  emptyHint?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [input, setInput] = useState(value);
  const [juniorEntries, setJuniorEntries] = useState<SearchIndexEntry[]>([]);

  useEffect(() => {
    setInput(value);
  }, [value]);

  useEffect(() => {
    let alive = true;
    loadSearchIndex()
      .then((idx) => {
        if (alive) setJuniorEntries(idx.juniors);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const autoOptions = useMemo(() => {
    const q = input.trim();
    if (!q) return [];
    const seen = new Set<string>();
    const out: { value: string; label: React.ReactNode }[] = [];

    if (juniorEntries.length > 0) {
      for (const hit of searchEntries(juniorEntries, q, 8)) {
        if (seen.has(hit.item.name)) continue;
        seen.add(hit.item.name);
        const kindLabel = MATCH_KIND_LABEL[hit.matchKind];
        out.push({
          value: hit.item.name,
          label: (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <HighlightText
                  text={hit.item.name}
                  indices={hit.matchIndices}
                  className="truncate font-medium text-[var(--c-fg)]"
                />
                {kindLabel && (
                  <Tag className="m-0 shrink-0 text-xs">
                    {hit.matchedTerm && (hit.matchKind === 'short_alias' || hit.matchKind === 'old_alias')
                      ? `${kindLabel}:${hit.matchedTerm}`
                      : kindLabel}
                  </Tag>
                )}
              </span>
              <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">
                {hit.item.sub}
              </span>
            </div>
          ),
        });
      }
    } else if (vocIndex) {
      for (const it of vocIndex.items) {
        if (fuzzyMatchFields([it.name, it.code, it.majorClass, ...(it.aliases ?? [])], q)) {
          if (seen.has(it.name)) continue;
          seen.add(it.name);
          out.push({
            value: it.name,
            label: (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-[var(--c-fg)]">{it.name}</span>
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  {it.code} · {it.majorClass}
                </span>
              </div>
            ),
          });
          if (out.length >= 8) break;
        }
      }
    }

    for (const i of extraDict) {
      if (out.length >= 10) break;
      if (seen.has(i.name) || !fuzzyMatchFields([i.name], q)) continue;
      seen.add(i.name);
      out.push({
        value: i.name,
        label: (
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[var(--c-fg)]">{i.name}</span>
            <span className="tnum text-xs text-[var(--c-muted-fg)]">简章原文 {i.count} 处</span>
          </div>
        ),
      });
    }
    return out;
  }, [extraDict, input, juniorEntries, vocIndex]);

  const vocTotal = useMemo(() => vocGroups.reduce((s, g) => s + g.count, 0), [vocGroups]);

  const cascaderOptions = useMemo(
    () =>
      vocGroups.map((g) => ({
        value: g.categoryCode,
        label: `${g.categoryCode} ${g.category}（${g.count}）`,
        children: g.classes.map((cls) => ({
          value: cls.classCode,
          label: `${cls.classCode} ${cls.majorClass}`,
          children: cls.majors.map((m) => ({
            value: m.name,
            label: `${m.code} ${m.name}`,
          })),
        })),
      })),
    [vocGroups],
  );

  const resolved = useMemo(
    () => (value.trim().length >= 2 ? resolveJuniorMajor(value.trim(), vocIndex) : null),
    [value, vocIndex],
  );

  /** 回车提交了非标准名称时，给出最接近的教育部标准专科专业一键纠偏候选。 */
  const suggestions = useMemo(() => {
    if (!value.trim() || resolved?.isStandard || juniorEntries.length === 0) return [];
    return suggestJuniorMajors(juniorEntries, value.trim(), 5);
  }, [value, resolved, juniorEntries]);

  const cascaderValue = useMemo(() => {
    if (!resolved?.isStandard || !resolved.categoryCode || !resolved.classCode) return undefined;
    return [resolved.categoryCode, resolved.classCode, resolved.name];
  }, [resolved]);

  const commit = (next: string) => {
    const cleaned = next.trim();
    if (!cleaned) {
      setInput('');
      onCommit('');
      return;
    }
    // 若用户直接输入了唯一精准简称（如 "计应"、"大数会计"），自动切入对应标准名称
    const directResolved = resolveJuniorMajor(cleaned, vocIndex);
    if (!directResolved.isStandard && juniorEntries.length > 0) {
      const hits = searchEntries(juniorEntries, cleaned, 2);
      if (
        hits.length > 0 &&
        hits[0].matchKind === 'short_alias' &&
        hits[0].score >= 92 &&
        (hits.length === 1 || hits[1].score < 92)
      ) {
        setInput(hits[0].item.name);
        onCommit(hits[0].item.name);
        return;
      }
    }
    setInput(cleaned);
    onCommit(cleaned);
  };

  return (
    <Card>
      <div className="space-y-3.5">
        <form
          className="flex flex-col gap-3 lg:flex-row lg:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            commit(input);
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="zsb-major-q" className="mb-1.5 block text-xs font-semibold text-[var(--c-fg-sub)]">
              专科专业
            </label>
            <AutoComplete
              value={input}
              options={autoOptions}
              onChange={(v) => setInput(v)}
              onSelect={(v) => commit(String(v))}
              className="w-full"
            >
              <Input
                id="zsb-major-q"
                size="large"
                allowClear
                onClear={() => commit('')}
                prefix={<Search size={15} strokeWidth={1.8} className="text-[var(--c-muted-fg)]" aria-hidden />}
                placeholder="搜专业名、简称、旧称、拼音首字母或代码，如：护理、计应、510207"
              />
            </AutoComplete>
          </div>

          {extraControls}

          <Button type="primary" size="large" htmlType="submit" className="w-full shrink-0 lg:w-auto">
            {submitLabel}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
          {resolved?.isStandard ? (
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[var(--c-fg-sub)]">
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--c-emerald)]" />
              <span className="font-mono font-semibold text-[var(--c-fg)]">{resolved.code}</span>
              <span className="font-semibold text-[var(--c-fg)]">{resolved.name}</span>
              <span className="text-[var(--c-muted-fg)]">
                · {resolved.majorClass} / {resolved.category}
                {resolved.aliases.length > 0 ? `（含旧称：${resolved.aliases.join('、')}）` : ''}
              </span>
              <button
                type="button"
                onClick={() => commit('')}
                className="cursor-pointer font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
              >
                切换
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--c-muted-fg)]">常用</span>
              {hotMajors.map((name) => {
                const active = value === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => commit(active ? '' : name)}
                    className={cn(
                      'inline-flex h-6 cursor-pointer items-center whitespace-nowrap rounded-sm px-2 text-xs transition-colors',
                      active
                        ? 'bg-[var(--c-accent)] font-medium text-white'
                        : 'bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                    )}
                  >
                    {name}
                  </button>
                );
              })}
              {value && (
                <button
                  type="button"
                  onClick={() => commit('')}
                  className="cursor-pointer px-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                >
                  清空
                </button>
              )}
            </div>
          )}

          {cascaderOptions.length > 0 && (
            <Cascader
              size="small"
              value={cascaderValue}
              options={cascaderOptions}
              showSearch={{
                filter: (inputValue, path) =>
                  path.some((option) => fuzzyMatchFields([String(option.label ?? '')], inputValue)),
              }}
              placeholder={`19 大类级联选专科（${vocTotal || '标准目录'}）`}
              onChange={(val) => {
                const chosen = val?.[val.length - 1];
                commit(chosen ? String(chosen) : '');
              }}
              className="w-full sm:w-[248px]"
            />
          )}
        </div>
        {value.trim().length >= 2 && vocIndex && resolved && !resolved.isStandard && (
          <Alert
            type="warning"
            showIcon
            title={
              <div className="space-y-2 text-xs">
                <div>
                  「{value}」不在教育部 2021 高职专业标准目录中，当前仅按简章原文精确匹配，无法自动识别所属专业类与大类。
                </div>
                {suggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[var(--c-fg)]">你是不是要查：</span>
                    {suggestions.map((s) => (
                      <Button
                        key={s.item.id}
                        size="small"
                        type="primary"
                        ghost
                        onClick={() => commit(s.item.name)}
                        className="h-auto px-2 py-0.5 text-xs"
                      >
                        {s.item.code} {s.item.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            }
          />
        )}
        {!value.trim() && emptyHint}
        {footer && (
          <div className="border-t border-[var(--c-border)] pt-3">
            {footer}
          </div>
        )}
      </div>
    </Card>
  );
}
