'use client';

import { Button } from './button';
import { ChevronLeft, ChevronRight } from './icons';
import { SelectField } from './select';

/** 支持直接跳页，窄屏沿用系统选单，在固定宽度内显示当前位置。 */
export function Pagination({ label, page, pageSize, totalItems, onPageChange, pageSizeOptions, onPageSizeChange }: {
  label: string;
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
}) {
  const last = Math.max(1, Math.ceil(totalItems / pageSize));
  if (last === 1 && (!pageSizeOptions?.[0] || totalItems <= pageSizeOptions[0])) return null;
  return (
    <nav aria-label={label} className="tnum flex w-full flex-wrap items-center justify-center gap-2 sm:justify-between">
      <div className="flex items-center gap-2">
        <span className="hidden text-sm text-muted-foreground sm:block">共 {totalItems} 条</span>
        {pageSizeOptions && onPageSizeChange && (
          <SelectField label="每页条数" isLabelHidden value={String(pageSize)} containerClassName="w-28"
            options={pageSizeOptions.map((n) => ({ value: String(n), label: n + ' 条/页' }))}
            onChange={(next) => onPageSizeChange(Number(next))} />
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button aria-label="上一页" size="icon" variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft size={16} />
        </Button>
        <SelectField label="跳转到第几页" isLabelHidden value={String(page)}
          options={Array.from({ length: last }, (_, i) => ({ value: String(i + 1), label: '第 ' + (i + 1) + ' 页' }))}
          renderValue={() => <span>{page} / {last}</span>}
          onChange={(next) => onPageChange(Number(next))} />
        <Button aria-label="下一页" size="icon" variant="outline" disabled={page >= last} onClick={() => onPageChange(page + 1)}>
          <ChevronRight size={16} />
        </Button>
      </div>
    </nav>
  );
}
