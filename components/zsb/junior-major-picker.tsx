'use client';

// 通用专科专业检索与教育部 19 大类级联选择条：供「查可报」与「择校分析」共享，保持交互与匹配口径一致。

import { useEffect, useMemo, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Cascader, Input, Tag } from 'antd';
import { Search } from 'lucide-react';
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
  submitLabel = '查询',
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
  const [input, setInput] = useState(value);

  useEffect(() => {
    setInput(value);
  }, [value]);

  const autoOptions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const out: { value: string; label: React.ReactNode }[] = [];
    if (vocIndex) {
      for (const it of vocIndex.items) {
        const aliasHit = (it.aliases ?? []).find((a) => a.toLowerCase().includes(q));
        if (it.name.toLowerCase().includes(q) || it.code.toLowerCase().startsWith(q) || aliasHit) {
          if (seen.has(it.name)) continue;
          seen.add(it.name);
          out.push({
            value: it.name,
            label: (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-[var(--c-fg)]">{it.name}</span>
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  {it.code} · {it.majorClass}{aliasHit ? ` · 原「${aliasHit}」` : ''}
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
      if (seen.has(i.name) || !i.name.toLowerCase().includes(q)) continue;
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
  }, [extraDict, input, vocIndex]);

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
              专科专业（支持输入检索，或下方按 19 大类级联选择）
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
                placeholder="输入专科专业，如：护理、信息安全技术应用"
              />
            </AutoComplete>
          </div>

          {extraControls}

          <Button type="primary" size="large" htmlType="submit" className="w-full shrink-0 lg:w-auto">
            {submitLabel}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--c-border)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--c-muted-fg)]">常用专科：</span>
            {hotMajors.map((name) => (
              <Tag.CheckableTag
                key={name}
                checked={value === name}
                onChange={() => commit(value === name ? '' : name)}
                className="m-0 border border-[var(--c-border)]"
              >
                {name}
              </Tag.CheckableTag>
            ))}
            {value && (
              <Button type="link" size="small" onClick={() => commit('')} className="px-1 text-xs">
                清空并看全部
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
              placeholder={`按 19 大类级联选专科（${vocTotal || '标准目录'}）`}
              onChange={(val) => {
                const chosen = val?.[val.length - 1];
                commit(chosen ? String(chosen) : '');
              }}
              className="w-full sm:w-[280px]"
            />
          )}
        </div>

        {resolved?.isStandard && (
          <Alert
            type="success"
            showIcon
            title={
              <span className="text-xs">
                已识别教育部标准专科专业：<strong>{resolved.code} {resolved.name}</strong> · 专业类{' '}
                <strong>{resolved.classCode} {resolved.majorClass}</strong> · 大类{' '}
                <strong>{resolved.categoryCode} {resolved.category}</strong>
                {resolved.aliases.length > 0 ? ` · 含旧称：${resolved.aliases.join('、')}` : ''}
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
                「{value}」不在教育部 2021 高职专业目录中，当前只按简章原文精确匹配，不会识别所属大类。建议使用右侧「按 19 大类级联选专科」选择标准名称。
              </span>
            }
          />
        )}
        {!value.trim() && emptyHint}
      </div>
    </Card>
  );
}
