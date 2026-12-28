'use client';

import { RotateCcw, X } from '@/components/ui/icons';
import type { PLAN_QUERY } from '@/lib/zsb/query';

type Condition = keyof typeof PLAN_QUERY;

/** 删除单个条件时，清除随其派生的精确匹配或学费限制。 */
export function AppliedConditions({ tags, clear, update }: {
  tags: { key: Condition; label: string }[];
  clear: () => void;
  update: (patch: Partial<typeof PLAN_QUERY>) => void;
}) {
  if (!tags.length) return null;
  return (
    <div role="group" aria-label="已选条件" className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
      {tags.map(({ key, label }) => (
        <button type="button" key={key} aria-label={`移除条件，${label}`}
          className="group flex min-h-11 min-w-11 max-w-full items-center text-left text-primary"
          onClick={() => update({ [key]: '', ...(key === 'course' && { exactCourse: '' }), ...(key === 'maxTuition' && { priced: '' }) })}>
          <span className="flex min-h-8 items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-caption font-medium group-hover:bg-[var(--c-accent-mid)]">
            <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span><X size={14} aria-hidden />
          </span>
        </button>
      ))}
      {tags.length > 1 && <button type="button" onClick={clear} className="ml-auto flex min-h-11 items-center gap-1 px-1 font-medium text-muted-foreground hover:text-primary">
        <RotateCcw size={14} aria-hidden />清空
      </button>}
    </div>
  );
}
