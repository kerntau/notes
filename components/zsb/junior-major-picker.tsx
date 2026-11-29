'use client';

// 通用专科专业检索与教育部 19 大类级联选择条：供「查可报」与「择校分析」共享，保持交互与匹配口径一致。

import { useEffect, useMemo, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Cascader, Input, Tag } from 'antd';
import { Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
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
  const { t, isEn } = useI18n();
  const [input, setInput] = useState(value);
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
          const score = scoreFuzzyMatch(q, it.name, [it.code, it.majorClass, ...(it.aliases ?? [])], it);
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
              <span className="font-medium text-[var(--c-fg)]">{it.name}</span>
              <span className="tnum text-xs text-[var(--c-muted-fg)]">
                {it.code} · {it.majorClass}{aliasHit ? (isEn ? ` · formerly ${aliasHit}` : ` · 原「${aliasHit}」`) : ''}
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
              {isEn ? `${i.count} charter refs` : `简章原文 ${i.count} 处`}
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

  const cascaderValue = useMemo(() => {
    if (!resolved?.isStandard || !resolved.categoryCode || !resolved.classCode) return undefined;
    return [resolved.categoryCode, resolved.classCode, resolved.name];
  }, [resolved]);

  const commit = (next: string) => {
    const cleaned = next.trim();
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
              {t('专科专业', 'Associate Major')}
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
                prefix={<Search size={16} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
                placeholder={t('输入专科专业或首字母，如：护理、jsj、xxaq', 'Enter associate major or pinyin, e.g., 护理, jsj')}
              />
            </AutoComplete>
          </div>

          {extraControls}

          <Button type="primary" size="large" htmlType="submit" className="w-full shrink-0 lg:w-auto">
            {resolvedSubmitLabel}
          </Button>
        </form>

        <div className="flex flex-col gap-2.5 border-t border-[var(--c-border)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="scroll-x-thin flex items-center gap-1.5 text-xs sm:flex-wrap">
            <span className="shrink-0 text-[var(--c-muted-fg)]">{t('常用：', 'Popular:')}</span>
            {hotMajors.map((name) => (
              <Tag.CheckableTag
                key={name}
                checked={value === name}
                onChange={() => commit(value === name ? '' : name)}
                className="shrink-0"
              >
                {name}
              </Tag.CheckableTag>
            ))}
            {value && (
              <Button type="link" size="small" onClick={() => commit('')} className="shrink-0 px-1 text-xs">
                {t('清空', 'Clear')}
              </Button>
            )}
          </div>

          {cascaderOptions.length > 0 && (
            <Cascader
              value={cascaderValue}
              options={cascaderOptions}
              showSearch={{
                filter: (inputValue, path) =>
                  path.some((option) => String(option.label ?? '').toLowerCase().includes(inputValue.toLowerCase())),
              }}
              placeholder={t(
                `按 19 大类级联选择（${vocTotal || '标准目录'}）`,
                `Browse 19 MOE Categories (${vocTotal || 'Catalog'})`,
              )}
              onChange={(val) => {
                const chosen = val?.[val.length - 1];
                commit(chosen ? String(chosen) : '');
              }}
              className="w-full sm:w-[272px]"
            />
          )}
        </div>

        {resolved?.isStandard && (
          <Alert
            type="success"
            showIcon
            title={
              <span className="text-xs">
                {t('标准目录：', 'MOE Catalog: ')}
                <strong>{resolved.code} {resolved.name}</strong> · {resolved.classCode} {resolved.majorClass} · {resolved.categoryCode} {resolved.category}
                {resolved.aliases.length > 0
                  ? t(`（含旧称：${resolved.aliases.join('、')}）`, ` (Aliases: ${resolved.aliases.join(', ')})`)
                  : ''}
              </span>
            }
          />
        )}
        {value.trim().length >= 2 && vocIndex && resolved && !resolved.isStandard && (
          <Alert
            type="warning"
            showIcon
            title={
              <span className="text-xs">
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
    </Card>
  );
}
