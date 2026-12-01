'use client';

// 通用专科专业检索与教育部 19 大类级联选择条（Semi Design）：
// 桌面端使用三列 Cascader，移动端切换为底部步进 SideSheet，避免窄屏级联浮层横向出屏。

import { useEffect, useMemo, useState } from 'react';
import { AutoComplete, Banner, Button, Cascader, Input, SideSheet } from '@douyinfe/semi-ui';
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

type AutoOption = {
  value: string;
  displayLabel: string;
  meta: string;
};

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

  const autoOptions: AutoOption[] = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const out: AutoOption[] = [];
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
          displayLabel: trJuniorMajor(it.name),
          meta: `${it.code} · ${trJuniorMajor(it.majorClass)}${aliasHit ? (isEn ? ` · formerly ${trJuniorMajor(aliasHit)}` : ` · 原「${aliasHit}」`) : ''}`,
        });
      }
    }
    for (const i of extraDict) {
      if (out.length >= 10) break;
      if (seen.has(i.name) || !i.name.toLowerCase().includes(q)) continue;
      seen.add(i.name);
      out.push({
        value: i.name,
        displayLabel: i.name,
        meta: isEn ? `${i.count} charter ${i.count === 1 ? 'ref' : 'refs'}` : `简章原文 ${i.count} 处`,
      });
    }
    return out;
  }, [extraDict, input, vocIndex, isEn, trJuniorMajor]);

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
  }, [drawerQuery, vocGroups, trJuniorMajor, trVocCategory]);

  const placeholderText = t(
    `按 19 大类级联选择（${vocTotal || '标准目录'}）`,
    `Browse 19 MOE Categories (${vocTotal || 'Catalog'})`,
  );

  return (
    <div className="semi-card p-4 sm:p-5">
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
              <AutoComplete<AutoOption>
                id="zsb-major-q"
                size="large"
                showClear
                value={input}
                data={autoOptions}
                prefix={<Search size={16} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                placeholder={t('输入专科专业或首字母，如：护理、jsj', 'Enter associate major or pinyin, e.g., 护理, jsj')}
                className="min-w-0 flex-1"
                style={{ width: '100%' }}
                onChange={(v) => {
                  const next = typeof v === 'string' ? v : String(v ?? '');
                  setInput(next);
                  if (!next) commit('');
                }}
                onSelectWithObject
                onSelect={(opt) => commit((opt as AutoOption).value)}
                renderSelectedItem={(opt) => (opt as AutoOption).value}
                renderItem={(opt) => {
                  const item = opt as AutoOption;
                  return (
                    <div className="flex w-full items-center justify-between gap-3 py-0.5">
                      <span className="font-medium text-[var(--c-fg)]">{item.displayLabel}</span>
                      <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">{item.meta}</span>
                    </div>
                  );
                }}
              />
              <Button theme="solid" type="primary" size="large" htmlType="submit" className="min-h-[40px] shrink-0 px-4 font-semibold lg:hidden">
                {resolvedSubmitLabel}
              </Button>
            </div>
          </div>

          {extraControls}

          <Button theme="solid" type="primary" size="large" htmlType="submit" className="hidden min-h-[40px] shrink-0 px-5 font-semibold lg:inline-flex">
            {resolvedSubmitLabel}
          </Button>
        </form>

        <div className="flex flex-col gap-2.5 border-t border-[var(--c-border)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:pt-3.5">
          <div className="scroll-x-thin -mx-1 flex flex-nowrap items-center gap-1.5 px-1 text-sm sm:mx-0 sm:flex-wrap sm:gap-2 sm:px-0">
            <span className="shrink-0 text-xs font-medium text-[var(--c-muted-fg)]">{t('常用：', 'Popular:')}</span>
            {hotMajors.map((name) => {
              const active = value === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => commit(active ? '' : name)}
                  className={cn(
                    'inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[var(--c-accent)] text-white'
                      : 'bg-[var(--c-surface)] text-[var(--c-fg-sub)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]',
                  )}
                >
                  {trJuniorMajor(name)}
                </button>
              );
            })}
            {value && (
              <Button theme="borderless" type="primary" size="small" onClick={() => commit('')} className="shrink-0 px-1.5 text-xs sm:text-sm">
                {t('清空', 'Clear')}
              </Button>
            )}
          </div>

          {cascaderOptions.length > 0 && (
            <>
              {/* 桌面端 Semi 招牌三列级联 */}
              <div className="hidden sm:block">
                <Cascader
                  value={cascaderValue}
                  treeData={cascaderOptions}
                  filterTreeNode
                  showClear
                  displayRender={(list) => {
                    const labels = Array.isArray(list) ? list : [];
                    return labels.length >= 2
                      ? `${labels[labels.length - 1]} / ${String(labels[labels.length - 2]).replace(/^\d+\s*/, '')}`
                      : labels.join(' / ');
                  }}
                  placeholder={placeholderText}
                  onChange={(val) => {
                    if (Array.isArray(val) && val.length > 0) {
                      commit(String(val[val.length - 1]));
                    } else if (typeof val === 'string' && val) {
                      commit(val);
                    } else {
                      commit('');
                    }
                  }}
                  style={{ width: 320 }}
                />
              </div>

              {/* 移动端底部抽屉触发条 */}
              <button
                type="button"
                onClick={openMobileDrawer}
                className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-md bg-[var(--c-surface)] px-3 py-1.5 text-left text-xs transition-colors active:bg-[var(--c-muted)] sm:hidden"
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
          <div className="tnum flex items-start gap-2 rounded-md bg-[var(--c-emerald-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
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
          <Banner
            type="warning"
            fullMode={false}
            bordered
            closeIcon={null}
            description={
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

      {/* 移动端三步钻取式专科目录底部抽屉 */}
      <SideSheet
        visible={drawerOpen}
        onCancel={() => setDrawerOpen(false)}
        placement="bottom"
        height="76vh"
        keepDOM={false}
        title={t('选择高职专科专业（教育部 19 大类）', 'Browse Associate Majors (19 MOE Categories)')}
        bodyStyle={{ padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <div className="space-y-2 border-b border-[var(--c-border)] bg-[var(--c-bg)] px-4 py-3">
          <Input
            showClear
            value={drawerQuery}
            onChange={(val) => setDrawerQuery(val)}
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
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-surface)]"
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
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-surface)]"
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
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-surface)]"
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
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors active:bg-[var(--c-surface)]"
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
      </SideSheet>
    </div>
  );
}
