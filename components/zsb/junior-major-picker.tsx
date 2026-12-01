'use client';

// 通用专科专业检索与教育部 19 大类级联选择条：
// 桌面端使用三列 Cascader，移动端切换为底部步进 Drawer，避免窄屏级联浮层横向出屏。

import { useEffect, useMemo, useState } from 'react';
import { Alert, AutoComplete, Button, Cascader, Drawer, Input, Tag } from 'antd';
import { Check, ChevronLeft, ChevronRight, Layers, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/components/ui/cn';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import {
  resolveJuniorMajor,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';

export const DEFAULT_HOT_JUNIORS = [
  '护理',
  '计算机应用技术',
  '学前教育',
  '会计',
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
  submitLabel,
  extraControls,
  emptyHint,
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
}) {
  const { t, isEn, trVocCategory, trJuniorMajor } = useI18n();
  const [input, setInput] = useState(value);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');
  const [pickedCatCode, setPickedCatCode] = useState<string | null>(null);
  const [pickedClassCode, setPickedClassCode] = useState<string | null>(null);
  const resolvedSubmitLabel = submitLabel ?? t('查询', 'Search');

  useEffect(() => {
    setInput(value);
  }, [value]);

  const autoOptions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const out: { value: string; label: React.ReactNode }[] = [];
    if (vocIndex) {
      const ranked = vocIndex.items
        .map((it) => {
          const aliasHit = (it.aliases ?? []).find((a) => a.toLowerCase().includes(q));
          const score = scoreFuzzyMatch(q, it.name, [trJuniorMajor(it.name), it.code, it.majorClass, trJuniorMajor(it.majorClass), ...(it.aliases ?? [])], it);
          return { it, aliasHit, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      for (const { it, aliasHit } of ranked) {
        if (seen.has(it.name)) continue;
        seen.add(it.name);
        out.push({
          value: it.name,
          label: (
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-[var(--c-fg)]">{trJuniorMajor(it.name)}</span>
              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                {it.code} · {trJuniorMajor(it.majorClass)}{aliasHit ? (isEn ? ` · formerly ${trJuniorMajor(aliasHit)}` : ` · 原「${aliasHit}」`) : ''}
              </span>
            </div>
          ),
        });
      }
    }
    for (const i of extraDict) {
      if (out.length >= 10) break;
      if (seen.has(i.name) || !i.name.toLowerCase().includes(q)) continue;
      seen.add(i.name);
      out.push({
        value: i.name,
        label: (
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[var(--c-fg)]">{i.name}</span>
            <span className="tnum text-xs text-[var(--c-muted-fg)]">
              {isEn ? `${i.count} charter ${i.count === 1 ? 'ref' : 'refs'}` : `简章原文 ${i.count} 处`}
            </span>
          </div>
        ),
      });
    }
    return out;
  }, [extraDict, input, vocIndex, isEn]);

  const vocTotal = useMemo(() => vocGroups.reduce((s, g) => s + g.count, 0), [vocGroups]);

  const cascaderOptions = useMemo(
    () =>
      vocGroups.map((g) => ({
        value: g.categoryCode,
        label: isEn ? `${g.categoryCode} ${trVocCategory(g.category)} (${g.count})` : `${g.categoryCode} ${g.category}（${g.count}）`,
        children: g.classes.map((cls) => ({
          value: cls.classCode,
          label: `${cls.classCode} ${trJuniorMajor(cls.majorClass)}`,
          children: cls.majors.map((m) => ({
            value: m.name,
            label: `${m.code} ${trJuniorMajor(m.name)}`,
          })),
        })),
      })),
    [vocGroups, isEn, trVocCategory, trJuniorMajor],
  );

  const resolved = useMemo(
    () => (value.trim().length >= 2 ? resolveJuniorMajor(value.trim(), vocIndex) : null),
    [value, vocIndex],
  );

  const cascaderValue = useMemo(() => {
    if (!resolved?.isStandard || !resolved.categoryCode || !resolved.classCode) return undefined;
    return [resolved.categoryCode, resolved.classCode, resolved.name];
  }, [resolved]);

  const commit = (next: string) => {
    const cleaned = next.trim();
    setInput(cleaned);
    onCommit(cleaned);
  };

  const openMobileDrawer = () => {
    setDrawerQuery('');
    if (resolved?.isStandard && resolved.categoryCode && resolved.classCode) {
      setPickedCatCode(resolved.categoryCode);
      setPickedClassCode(resolved.classCode);
    } else {
      setPickedCatCode(null);
      setPickedClassCode(null);
    }
    setDrawerOpen(true);
  };

  const activeCategory = useMemo(
    () => vocGroups.find((g) => g.categoryCode === pickedCatCode) ?? null,
    [vocGroups, pickedCatCode],
  );

  const activeClass = useMemo(
    () => activeCategory?.classes.find((c) => c.classCode === pickedClassCode) ?? null,
    [activeCategory, pickedClassCode],
  );

  const drawerSearchHits = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: { code: string; name: string; majorClass: string; category: string }[] = [];
    for (const g of vocGroups) {
      for (const cls of g.classes) {
        for (const m of cls.majors) {
          if (
            m.name.toLowerCase().includes(q) ||
            trJuniorMajor(m.name).toLowerCase().includes(q) ||
            m.code.toLowerCase().includes(q) ||
            cls.majorClass.toLowerCase().includes(q) ||
            trJuniorMajor(cls.majorClass).toLowerCase().includes(q) ||
            g.category.toLowerCase().includes(q) ||
            trVocCategory(g.category).toLowerCase().includes(q)
          ) {
            hits.push({ code: m.code, name: m.name, majorClass: cls.majorClass, category: g.category });
            if (hits.length >= 40) return hits;
          }
        }
      }
    }
    return hits;
  }, [drawerQuery, vocGroups]);

  const placeholderText = t(
    `按 19 大类级联选择（${vocTotal || '标准目录'}）`,
    `Browse 19 MOE Categories (${vocTotal || 'Catalog'})`,
  );

  return (
    <div className="rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)] p-3.5 sm:p-5">
      <div className="space-y-3 sm:space-y-4">
        <form
          className="flex flex-col gap-2.5 sm:gap-3 lg:flex-row lg:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            commit(input);
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="zsb-major-q" className="mb-1.5 block text-xs font-semibold text-[var(--c-fg-sub)]">
              {t('专科专业', 'Associate Major')}
            </label>
            <div className="flex items-center gap-2">
              <AutoComplete
                value={input}
                options={autoOptions}
                onChange={(v) => setInput(v)}
                onSelect={(v) => commit(String(v))}
                className="min-w-0 flex-1"
              >
                <Input
                  id="zsb-major-q"
                  size="large"
                  allowClear
                  onClear={() => commit('')}
                  prefix={<Search size={16} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                  placeholder={t('输入专科专业或首字母，如：护理、jsj', 'Enter associate major or pinyin, e.g., 护理, jsj')}
                />
              </AutoComplete>
              <Button type="primary" size="large" htmlType="submit" className="min-h-[42px] shrink-0 px-4 font-semibold lg:hidden">
                {resolvedSubmitLabel}
              </Button>
            </div>
          </div>

          {extraControls}

          <Button type="primary" size="large" htmlType="submit" className="hidden min-h-[42px] shrink-0 px-5 font-semibold lg:inline-flex">
            {resolvedSubmitLabel}
          </Button>
        </form>

        <div className="flex flex-col gap-2.5 border-t border-[var(--c-border)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:pt-3.5">
          <div className="scroll-x-thin -mx-1 flex flex-nowrap items-center gap-1.5 px-1 text-sm sm:mx-0 sm:flex-wrap sm:gap-2 sm:px-0">
            <span className="shrink-0 text-xs font-medium text-[var(--c-muted-fg)]">{t('常用：', 'Popular:')}</span>
            {hotMajors.map((name) => (
              <Tag.CheckableTag
                key={name}
                checked={value === name}
                onChange={() => commit(value === name ? '' : name)}
                className="shrink-0 whitespace-nowrap"
              >
                {trJuniorMajor(name)}
              </Tag.CheckableTag>
            ))}
            {value && (
              <Button type="link" size="small" onClick={() => commit('')} className="shrink-0 px-1 text-xs sm:text-sm">
                {t('清空', 'Clear')}
              </Button>
            )}
          </div>

          {cascaderOptions.length > 0 && (
            <>
              {/* 桌面端三列级联 */}
              <div className="hidden sm:block">
                <Cascader
                  value={cascaderValue}
                  options={cascaderOptions}
                  displayRender={(labels) =>
                    labels.length >= 2
                      ? `${labels[labels.length - 1]} / ${String(labels[labels.length - 2]).replace(/^\d+\s*/, '')}`
                      : labels.join(' / ')
                  }
                  showSearch={{
                    filter: (inputValue, path) =>
                      path.some((option) => String(option.label ?? '').toLowerCase().includes(inputValue.toLowerCase())),
                  }}
                  placeholder={placeholderText}
                  onChange={(val) => {
                    const chosen = val?.[val.length - 1];
                    commit(chosen ? String(chosen) : '');
                  }}
                  className="w-[310px]"
                />
              </div>

              {/* 移动端底部抽屉触发条（紧凑 40px 触控） */}
              <button
                type="button"
                onClick={openMobileDrawer}
                className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-bg)] px-3 py-1.5 text-left text-xs transition-colors active:bg-[var(--c-surface)] sm:hidden"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Layers size={14} strokeWidth={1.85} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                  <span
                    className={cn(
                      'truncate',
                      resolved?.isStandard ? 'font-medium text-[var(--c-fg)]' : 'text-[var(--c-fg-sub)]',
                    )}
                  >
                    {resolved?.isStandard
                      ? `${trVocCategory(resolved.category)} / ${trJuniorMajor(resolved.majorClass)} / ${trJuniorMajor(resolved.name)}`
                      : placeholderText}
                  </span>
                </span>
                <ChevronRight size={14} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
              </button>
            </>
          )}
        </div>

        {resolved?.isStandard && (
          <div className="tnum flex items-start gap-2 rounded-sm border border-[var(--c-emerald)]/35 bg-[var(--c-bg)] px-3 py-2 text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
            <Check size={14} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--c-emerald)]" aria-hidden />
            <span className="min-w-0">
              {t('标准目录：', 'MOE Catalog: ')}
              <strong className="font-semibold text-[var(--c-fg)]">{resolved.code} {trJuniorMajor(resolved.name)}</strong> / {resolved.classCode} {trJuniorMajor(resolved.majorClass)} / {resolved.categoryCode} {trVocCategory(resolved.category)}
              {resolved.aliases.length > 0
                ? t(`（含旧称：${resolved.aliases.join('、')}）`, ` (Aliases: ${resolved.aliases.map((a) => trJuniorMajor(a)).join(', ')})`)
                : ''}
            </span>
          </div>
        )}
        {value.trim().length >= 2 && vocIndex && resolved && !resolved.isStandard && (
          <Alert
            type="warning"
            showIcon
            title={
              <span className="text-sm">
                {t(
                  `「${value}」不在教育部 2021 高职目录中，当前仅按简章原文精确匹配；建议通过「按 19 大类级联选择」选取标准名称。`,
                  `"${value}" is not in the 2021 MOE vocational catalog; matching charter text verbatim. Use the 19-category selector for standard names.`,
                )}
              </span>
            }
          />
        )}
        {!value.trim() && emptyHint}
      </div>

      {/* 移动端三步钻取式专科目录抽屉 */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="bottom"
        size="large"
        destroyOnHidden
        title={t('选择高职专科专业（教育部 19 大类）', 'Browse Associate Majors (19 MOE Categories)')}
        styles={{
          wrapper: { height: '76vh' },
          body: { padding: 0, display: 'flex', flexDirection: 'column' },
        }}
      >
        <div className="space-y-2 border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3">
          <Input
            allowClear
            value={drawerQuery}
            onChange={(e) => setDrawerQuery(e.target.value)}
            prefix={<Search size={15} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder={t('筛选目录专业名或代码', 'Filter by major name or code')}
          />

          {!drawerQuery.trim() && (activeCategory || activeClass) && (
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => { setPickedCatCode(null); setPickedClassCode(null); }}
                className="inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)]"
              >
                <ChevronLeft size={13} aria-hidden />
                {t('全部门类', 'All Categories')}
              </button>
              {activeCategory && (
                <>
                  <span className="text-[var(--c-muted-fg)]">/</span>
                  <button
                    type="button"
                    onClick={() => setPickedClassCode(null)}
                    className={cn(
                      activeClass ? 'font-medium text-[var(--c-accent)]' : 'font-semibold text-[var(--c-fg)]',
                    )}
                  >
                    {trVocCategory(activeCategory.category)}
                  </button>
                </>
              )}
              {activeClass && (
                <>
                  <span className="text-[var(--c-muted-fg)]">/</span>
                  <span className="font-semibold text-[var(--c-fg)]">{trJuniorMajor(activeClass.majorClass)}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          {drawerQuery.trim() ? (
            drawerSearchHits.length > 0 ? (
              <ul className="divide-y divide-[var(--c-border)]">
                {drawerSearchHits.map((m) => {
                  const selected = value === m.name;
                  return (
                    <li key={`${m.code}-${m.name}`}>
                      <button
                        type="button"
                        onClick={() => { commit(m.name); setDrawerOpen(false); }}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-bg)]"
                      >
                        <div className="min-w-0">
                          <p className={cn('text-sm font-medium', selected ? 'text-[var(--c-accent)]' : 'text-[var(--c-fg)]')}>
                            {trJuniorMajor(m.name)}
                          </p>
                          <p className="tnum mt-0.5 text-xs text-[var(--c-muted-fg)]">
                            {m.code} · {trVocCategory(m.category)} / {trJuniorMajor(m.majorClass)}
                          </p>
                        </div>
                        {selected && <Check size={16} className="shrink-0 text-[var(--c-accent)]" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-xs text-[var(--c-muted-fg)]">
                {t('未找到匹配的标准专科专业', 'No matching associate major found')}
              </p>
            )
          ) : !activeCategory ? (
            <ul className="divide-y divide-[var(--c-border)]">
              {vocGroups.map((g) => (
                <li key={g.categoryCode}>
                  <button
                    type="button"
                    onClick={() => { setPickedCatCode(g.categoryCode); setPickedClassCode(null); }}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-bg)]"
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-[var(--c-fg)]">
                      <span className="tnum mr-2 font-mono text-xs text-[var(--c-muted-fg)]">{g.categoryCode}</span>
                      {trVocCategory(g.category)}
                    </span>
                    <span className="tnum inline-flex shrink-0 items-center gap-1 text-xs text-[var(--c-muted-fg)]">
                      {g.count}
                      <ChevronRight size={14} aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : !activeClass ? (
            <ul className="divide-y divide-[var(--c-border)]">
              {activeCategory.classes.map((cls) => (
                <li key={cls.classCode}>
                  <button
                    type="button"
                    onClick={() => setPickedClassCode(cls.classCode)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-bg)]"
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-[var(--c-fg)]">
                      <span className="tnum mr-2 font-mono text-xs text-[var(--c-muted-fg)]">{cls.classCode}</span>
                      {trJuniorMajor(cls.majorClass)}
                    </span>
                    <span className="tnum inline-flex shrink-0 items-center gap-1 text-xs text-[var(--c-muted-fg)]">
                      {cls.majors.length}
                      <ChevronRight size={14} aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-[var(--c-border)]">
              {activeClass.majors.map((m) => {
                const selected = value === m.name;
                return (
                  <li key={m.code}>
                    <button
                      type="button"
                      onClick={() => { commit(m.name); setDrawerOpen(false); }}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-bg)]"
                    >
                      <span className={cn('min-w-0 text-sm', selected ? 'font-semibold text-[var(--c-accent)]' : 'text-[var(--c-fg)]')}>
                        <span className="tnum mr-2 font-mono text-xs text-[var(--c-muted-fg)]">{m.code}</span>
                        {trJuniorMajor(m.name)}
                      </span>
                      {selected && <Check size={16} className="shrink-0 text-[var(--c-accent)]" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Drawer>
    </div>
  );
}
