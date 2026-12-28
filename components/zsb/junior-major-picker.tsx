'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import { BookOpen } from '@/components/ui/icons';
import { TRACKS, parseTrack, type Track } from '@/lib/zsb/query';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select';
import { loadSearchIndex, type SearchIndexEntry } from '@/lib/zsb/data';
import { fuzzyMatchFields, resolveSearchEntry, searchEntries, suggestJuniorMajors } from '@/lib/zsb/search';
import {
  resolveJuniorMajor,
  type ResolvedJuniorMajor,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { MajorSearch, searchOption, type SearchOption } from '@/components/ui/major-search';
import { Panel } from '@/components/ui/panel';

export const DEFAULT_HOT_JUNIORS = [
  '护理',
  '计算机应用技术',
  '学前教育',
  '大数据与会计',
  '电子商务',
  '机电一体化技术',
];

function CatalogPicker({ groups, selected, onCommit }: {
  groups: VocationalCategoryGroup[];
  selected: ResolvedJuniorMajor | null;
  onCommit: (name: string) => void;
}) {
  // 浏览目录时保留已提交的查询，只有选定具体专业才切换结果。
  const [path, setPath] = useState<{ category: string; majorClass?: string } | null>(null);
  const categoryCode = path ? path.category : selected?.categoryCode;
  const classCode = path ? path.majorClass : selected?.classCode;
  const category = groups.find((group) => group.categoryCode === categoryCode);
  const majorClass = category?.classes.find((item) => item.classCode === classCode);
  const total = groups.reduce((count, group) => count + group.count, 0);
  const common = {
    isLabelHidden: true, hasSearch: true,
    emptySearchText: '未找到匹配项', searchPlaceholder: '输入名称或代码',
  } as const;

  return (
    <div className="grid min-w-0 gap-2 sm:grid-cols-3">
      <SelectField
        {...common}
        label="专业大类"
        placeholder={`选大类（${groups.length} 个大类，${total} 个专业）`}
        hasClear
        value={categoryCode ?? null}
        options={groups.map((group) => ({
          value: group.categoryCode,
          label: `${group.categoryCode} ${group.category}（${group.count}）`,
        }))}
        onChange={(code) => {
          setPath({ category: code });
          if (!code) onCommit('');
        }}
      />
      <SelectField
        {...common}
        label="专业类"
        hasClear
        placeholder="选专业类"
        isDisabled={!category}
        disabledMessage="请先选择专业大类"
        value={classCode ?? null}
        options={category?.classes.map((item) => ({
          value: item.classCode, label: `${item.classCode} ${item.majorClass}`,
        })) ?? []}
        onChange={(code) => {
          if (category) setPath({ category: category.categoryCode, majorClass: code ?? undefined });
        }}
      />
      <SelectField
        {...common}
        label="专科专业名称"
        hasClear
        placeholder="选专科专业"
        isDisabled={!majorClass}
        disabledMessage="请先选择专业类"
        value={path ? null : selected?.code ?? null}
        options={majorClass?.majors.map((item) => ({
          value: item.code, label: `${item.code} ${item.name}`,
        })) ?? []}
        onChange={(code) => {
          if (!code) {
            if (category && majorClass) setPath({ category: category.categoryCode, majorClass: majorClass.classCode });
            onCommit('');
            return;
          }
          const major = majorClass?.majors.find((item) => item.code === code);
          if (major) {
            setPath(null);
            onCommit(major.name);
          }
        }}
      />
    </div>
  );
}

/** 在查可报与择校分析页面共享专业检索、三级目录和非标准名称纠偏。 */
export function JuniorMajorPicker({
  value,
  currentMajor = '',
  onCommit,
  vocIndex,
  vocGroups,
  extraDict = [],
  hotMajors = DEFAULT_HOT_JUNIORS,
  submitLabel = '查询',
  track,
  onTrackChange,
  extraControls,
  footer,
  majorOnly = false,
  inline = false,
}: {
  value: string;
  currentMajor?: string;
  onCommit: (next: string) => void;
  vocIndex: VocationalIndex | null;
  vocGroups: VocationalCategoryGroup[];
  extraDict?: { name: string; count: number }[];
  hotMajors?: string[];
  submitLabel?: string;
  track?: Track;
  onTrackChange?: (value: Track) => void;
  extraControls?: React.ReactNode;
  majorOnly?: boolean;
  inline?: boolean;
  footer?: React.ReactNode;
}) {
  const narrow = useMediaQuery('(max-width: 639px)');
  const [juniorEntries, setJuniorEntries] = useState<SearchIndexEntry[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searching, setSearching] = useState(!inline);
  const [invalid, setInvalid] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(majorOnly && !inline);

  useEffect(() => {
    if (!searching) return;
    let alive = true;
    loadSearchIndex()
      .then((idx) => {
        if (alive) setJuniorEntries(idx.juniors);
      })
      .catch(() => {
        if (alive) setLoadFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [searching]);

  const search = useCallback((q: string) => {
    const seen = new Set<string>();
    const out: SearchOption[] = [];
    if (juniorEntries.length > 0) {
      for (const hit of searchEntries(juniorEntries, q, 8)) {
        if (seen.has(hit.item.name)) continue;
        seen.add(hit.item.name);
        out.push(searchOption(hit));
      }
    } else if (vocIndex) {
      for (const item of vocIndex.items) {
        if (seen.has(item.name) || !fuzzyMatchFields([item.name, item.code, item.majorClass, ...(item.aliases ?? [])], q)) continue;
        seen.add(item.name);
        out.push({ id: item.code, label: item.name, sub: `${item.code} · ${item.majorClass}` });
        if (out.length >= 8) break;
      }
    }
    for (const item of extraDict) {
      if (out.length >= 10) break;
      if (seen.has(item.name) || !fuzzyMatchFields([item.name], q)) continue;
      seen.add(item.name);
      out.push({ id: `scope:${item.name}`, label: item.name, sub: `简章原文 ${item.count} 处` });
    }
    return out;
  }, [extraDict, juniorEntries, vocIndex]);

  // 切换专业时保留目录路径，搜索框仍可直接输入新的名称或代码。
  const catalogValue = value.trim() || currentMajor;
  const catalogSelection = useMemo(
    () => (catalogValue.length >= 2 ? resolveJuniorMajor(catalogValue, vocIndex) : null),
    [catalogValue, vocIndex],
  );
  const resolved = value.trim() ? catalogSelection : null;

  /** 回车提交了非标准名称时，给出最接近的教育部标准专科专业一键纠偏候选。 */
  const suggestions = useMemo(() => {
    if (!value.trim() || resolved?.isStandard || juniorEntries.length === 0) return [];
    return suggestJuniorMajors(juniorEntries, value.trim(), 5);
  }, [value, resolved, juniorEntries]);

  const commit = (next: string) => {
    const cleaned = next.trim();
    setInvalid(cleaned.length === 1);
    if (cleaned.length === 1) return;
    if (!cleaned) {
      onCommit('');
      return;
    }
    setCatalogOpen(majorOnly && !inline);
    const direct = resolveJuniorMajor(cleaned, vocIndex);
    const entry = direct.isStandard ? null : resolveSearchEntry(juniorEntries, cleaned);
    onCommit(direct.isStandard ? direct.name : entry?.name ?? cleaned);
  };

  const Frame = majorOnly ? Fragment : Panel;
  return (
    <Frame>
      <div className="space-y-2.5 sm:space-y-3.5">
        <MajorSearch
          key={`search-${value}`}
          value={value}
          label="专科专业"
          isLabelHidden={majorOnly || (narrow && !!resolved?.isStandard)}
          placeholder={narrow ? '专科专业名或代码' : '输入专科专业名、简称、拼音或专业代码'}
          submitLabel={submitLabel}
          search={search}
          onFocus={() => setSearching(true)}
          onSubmit={commit}
          onSelect={(item) => commit(item.label)}
          onClear={() => commit('')}
          extraControls={!majorOnly && track && onTrackChange && (
            <>
              <SelectField
                label="考生类别"
                isLabelHidden={narrow}
                size="lg"
                value={track}
                options={TRACKS}
                onChange={(value) => onTrackChange(parseTrack(value))}
                containerClassName="w-full min-w-0 sm:w-40"
              />
              {extraControls}
            </>
          )}
          className={majorOnly ? 'flex items-center gap-2' : 'flex flex-col gap-2 sm:gap-3 lg:flex-row lg:items-end'}
        />
        {invalid && <p role="alert" className="text-sm text-[var(--c-amber)]">请至少输入两个字，或从专业目录中选择。</p>}
        {loadFailed && <p role="status" className="text-sm text-[var(--c-muted-fg)]">搜索建议加载失败，请输入完整专业名称或从目录选择。</p>}

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          {resolved?.isStandard ? (
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)] sm:text-sm">
              <span className="tnum font-semibold text-[var(--c-accent)]">{resolved.code}</span>
              <span><span className="hidden sm:inline">{resolved.category} / </span>{resolved.majorClass}</span>
              {resolved.aliases.length > 0 && <span className="hidden sm:inline">旧称 {resolved.aliases.join('、')}</span>}
              <Button className="hidden sm:inline-flex" onClick={() => commit('')} variant="ghost" size="sm">切换专业</Button>
            </div>
          ) : (
            <div className={inline ? 'quick-juniors' : majorOnly ? 'flex flex-wrap items-center gap-2 py-2' : 'scroll-x-thin flex min-w-0 max-w-full items-center gap-1 pb-0.5'}>
              <span className="mr-1 shrink-0 text-sm text-[var(--c-muted-fg)]">常用</span>
              {(inline ? hotMajors.slice(0, narrow ? 2 : 4) : hotMajors).map((name) => (
                <Button key={name} className="shrink-0" onClick={() => commit(name)} variant={majorOnly && !inline ? 'secondary' : 'ghost'} size="sm">
                  {name}
                </Button>
              ))}
              {value && <Button onClick={() => commit('')} variant="ghost" size="sm">清空</Button>}
            </div>
          )}
          {vocGroups.length > 0 && (
            <Button aria-expanded={catalogOpen} onClick={() => setCatalogOpen((open) => !open)} variant={inline ? 'ghost' : 'secondary'} size="sm">
              {narrow ? undefined : <BookOpen size={16} />}{narrow || inline ? '专业目录' : '按专业目录选择'}<span className="disclosure-mark" aria-hidden />
            </Button>
          )}
        </div>
        {catalogOpen && <CatalogPicker key={catalogValue} groups={vocGroups} selected={catalogSelection} onCommit={commit} />}
        {value.trim().length >= 2 && vocIndex && resolved && !resolved.isStandard && (
          <Alert
            status="warning"
            title={`「${value}」不在教育部 2021 高职专业标准目录中`}
            description="当前仅按简章原文匹配，无法自动识别所属专业类与大类。"
          >
            {suggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--c-fg)]">你是不是要查</span>
                {suggestions.map((s) => (
                  <Button key={s.item.id} onClick={() => commit(s.item.name)} variant="secondary" size="sm">
                    {`${s.item.code} ${s.item.name}`}
                  </Button>
                ))}
              </div>
            )}
          </Alert>
        )}
        {footer && (
          <div className="border-t border-[var(--c-border)] pt-3">
            {footer}
          </div>
        )}
      </div>
    </Frame>
  );
}
