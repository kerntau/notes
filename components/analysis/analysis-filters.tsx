'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select';
import { useMediaQuery } from '@/lib/use-media-query';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';
import { ChevronDown, GraduationCap, SlidersHorizontal } from '@/components/ui/icons';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { parseTrack, parseSchoolType, PLAN_YEARS, TRACKS, type QueryFilters, type Track } from '@/lib/zsb/query';
import { resolveJuniorMajor, type VocationalCategoryGroup, type VocationalIndex } from '@/lib/zsb/vocational';
import type { ScopeTab } from '@/lib/zsb/use-eligible-plans';

type Criteria = { year: string; track: Track; type: QueryFilters['schoolType']; tab: ScopeTab };

const RANGES = [
  { value: 'all', label: '全部可报' },
  { value: 'matched', label: '专业对口' },
  { value: 'unrestricted', label: '不限专业' },
] satisfies { value: ScopeTab; label: string }[];

const SCHOOL_TYPES = [
  { value: 'all', label: '全部院校' },
  { value: '公办', label: '公办' },
  { value: '民办', label: '民办' },
] satisfies { value: Criteria['type']; label: string }[];

function ScopeFields({ scope, onChange, compact = false, major }: {
  scope: Criteria;
  major: string;
  onChange: (next: Criteria) => void;
  compact?: boolean;
}) {
  return (
    <>
      <SelectField
        label="招生年份"
        isLabelHidden={compact}
        value={scope.year}
        options={PLAN_YEARS}
        onChange={(year) => onChange({ ...scope, year })}
        containerClassName={compact ? 'w-28' : 'w-full'}
      />
      <SelectField
        label="考生类别"
        isLabelHidden={compact}
        value={scope.track}
        options={TRACKS}
        onChange={(track) => onChange({ ...scope, track: parseTrack(track) })}
        containerClassName={compact ? 'w-36' : 'w-full'}
      />
      <SelectField
        label="报考范围"
        isLabelHidden={compact}
        value={scope.tab}
        options={major ? RANGES : [{ value: 'all', label: '全部招生' }, RANGES[2]]}
        onChange={(tab) => onChange({ ...scope, tab: RANGES.find((range) => range.value === tab)?.value ?? 'all' })}
        containerClassName={compact ? 'w-32' : 'w-full'}
      />
      <SelectField
        label="院校性质"
        isLabelHidden={compact}
        value={scope.type}
        options={SCHOOL_TYPES}
        onChange={(type) => onChange({ ...scope, type: parseSchoolType(type) })}
        containerClassName={compact ? 'w-32' : 'w-full'}
      />
    </>
  );
}

/** 专业选定后直接分析。窄屏上的考生类别与院校性质在确认后共同生效。 */
export function AnalysisFilters({ major, scope, onMajorChange, onScopeChange, vocIndex, vocGroups, extraDict }: {
  major: string;
  scope: Criteria;
  onMajorChange: (value: string) => void;
  onScopeChange: (value: Criteria) => void;
  vocIndex: VocationalIndex;
  vocGroups: VocationalCategoryGroup[];
  extraDict: { name: string; count: number }[];
}) {
  const narrow = useMediaQuery('(max-width: 959px)');
  const [selecting, setSelecting] = useState(false);
  const [input, setInput] = useState('');
  const [draft, setDraft] = useState<Criteria | null>(null);
  const trackLabel = TRACKS.find((opt) => opt.value === scope.track)?.short;
  const schoolLabel = SCHOOL_TYPES.find((opt) => opt.value === scope.type)?.label;
  const rangeLabel = !major && scope.tab === 'all' ? '全部招生' : RANGES.find((opt) => opt.value === scope.tab)?.label;

  function choose(value: string) {
    setSelecting(false);
    onMajorChange(value);
  }

  return (
    <>
      <div className="analysis-filters flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-haspopup="dialog"
          title={major ? '切换专科专业' : '选择专科专业'}
          onClick={() => { setInput(''); setSelecting(true); }}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md text-left hover:text-primary sm:gap-3"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[var(--c-accent-soft)] text-[var(--c-accent)] max-[360px]:hidden sm:size-10">
            <GraduationCap size={23} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-md font-bold leading-6">
              <span className="min-w-0 break-words">{major || '选择专科专业'}</span>
              {major && <span className="sr-only">切换专科专业</span>}
              <ChevronDown className="shrink-0 text-[var(--c-accent)]" size={16} aria-hidden />
            </span>
            <span className="tnum mt-0.5 block text-pretty text-xs text-[var(--c-muted-fg)] sm:text-caption">
              {narrow ? `${scope.year} 年 · ${trackLabel} · ${schoolLabel === '全部院校' ? '' : schoolLabel + ' · '}${rangeLabel}` : scope.tab === 'all' && major ? '专业对口及不限专业' : rangeLabel}
            </span>
          </span>
        </button>
        {narrow ? (
          <Button
            aria-haspopup="dialog"
            variant="secondary"
            onClick={() => setDraft(scope)}
          >
            <SlidersHorizontal size={17} aria-hidden />筛选
          </Button>
        ) : <ScopeFields major={major} scope={scope} onChange={onScopeChange} compact />}
      </div>
      <AdaptiveDialog
        title="选择专科专业"
        focusInput
        open={selecting}
        close={() => setSelecting(false)}
        footer={major && (
          <div className="flex w-full items-center justify-between gap-2 text-sm">
            <span className="min-w-0 break-words">当前专科　{major}</span>
            <Button variant="outline" onClick={() => choose('')}>清除专业</Button>
          </div>
        )}
      >
        <JuniorMajorPicker
          majorOnly
          currentMajor={major}
          value={input}
          onCommit={(value) => {
            setInput(value);
            if (value && resolveJuniorMajor(value, vocIndex).isStandard) choose(value);
          }}
          vocIndex={vocIndex}
          vocGroups={vocGroups}
          extraDict={extraDict}
          submitLabel="查看分析"
        />
        {input && <Button variant="default" className="mt-3" onClick={() => choose(input)}>按简章原文分析</Button>}
      </AdaptiveDialog>
      <AdaptiveDialog
        title="分析范围"
        fitContent
        open={!!draft}
        close={() => setDraft(null)}
        footer={
          <div className="flex w-full items-center gap-3">
            <Button variant="outline" onClick={() => setDraft({ year: '2026', track: 'regular', type: 'all', tab: major ? 'matched' : 'all' })}>重置</Button>
            <Button
              className="flex-1"
              onClick={() => {
                if (draft) onScopeChange(draft);
                setDraft(null);
              }}
            >
              查看分析
            </Button>
          </div>
        }
      >
        {draft && <div className="grid gap-4"><ScopeFields major={major} scope={draft} onChange={setDraft} /></div>}
      </AdaptiveDialog>
    </>
  );
}
