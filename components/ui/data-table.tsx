'use client';

import { Fragment, useMemo, type ReactNode } from 'react';
import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable } from '@tanstack/react-table';
import { useMediaQuery } from '@/lib/use-media-query';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from './icons';
import { Button } from './button';
import { cn } from './cn';

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });

/** 固定列与按权重分配剩余空间的列均保留保证可读的最小宽度。 */
export const pixel = (minWidth: number) => ({ minWidth, weight: 0 });
export const proportional = (weight: number, { minWidth }: { minWidth: number }) => ({ minWidth, weight });

export type DataColumn<T> = {
  key: string;
  header: ReactNode;
  align?: 'start' | 'end' | 'center';
  width: ReturnType<typeof pixel>;
  renderCell: (row: T) => ReactNode;
  sortValue?: (row: T) => number | null | undefined;
};

type Expansion<T> = {
  expandedKeys: Set<string>;
  getRowKey: (row: T) => string;
  getRowLabel: (row: T) => string;
  onToggle: (key: string) => void;
  renderExpanded: (row: T) => ReactNode;
};

type Props<T> = {
  label: string;
  idKey: keyof T | ((row: T) => string);
  data: T[];
  columns: DataColumn<T>[];
  pinFirst?: boolean;
  limit?: number;
  expansion?: Expansion<T>;
};

/** 按完整结果排序后再截取显示行。窄屏保留首列，长年份轴仅在表格内横向滚动。 */
export function DataTable<T extends object>({ label, idKey, data, columns, pinFirst, limit, expansion }: Props<T>) {
  const narrow = useMediaQuery('(max-width: 639px)');
  const definitions = useMemo(() => columns.map(({ key, sortValue }) => ({
    id: key,
    accessorFn: (item: T) => sortValue?.(item) ?? undefined,
    enableSorting: !!sortValue,
    sortDescFirst: false,
    sortUndefined: 'last' as const,
    sortFn: sortValue ? (a: { original: T }, b: { original: T }) =>
      (sortValue(a.original) ?? 0) - (sortValue(b.original) ?? 0) : undefined,
  })), [columns]);
  const table = useTable({
    features, columns: definitions, data,
    getRowId: (item) => String(typeof idKey === 'function' ? idKey(item) : item[idKey]),
  });
  const all = table.getRowModel().rows;
  const visible = limit ? all.slice(0, limit) : all;
  const sizes = columns.map(({ width }, i) => pinFirst && narrow && !i ? pixel(Math.min(width.minWidth, 136)) : width);
  const minWidth = sizes.reduce((sum, size) => sum + size.minWidth, expansion ? 48 : 0);
  const totalWeight = sizes.reduce((sum, size) => sum + size.weight, 0);
  const placement = (column: DataColumn<T>, index: number) => cn(
    'px-3 py-2.5 whitespace-normal break-words',
    column.align === 'end' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left',
    pinFirst && index === 0 && 'sticky left-0 z-10 shadow-[1px_0_var(--c-border)] max-sm:px-2',
  );

  return (
    <Table aria-label={label} className="tnum table-fixed border-separate border-spacing-0" style={{ minWidth }}>
      <colgroup>
        {expansion && <col style={{ width: 48 }} />}
        {sizes.map(({ minWidth: base, weight }, i) => (
          <col key={columns[i].key} style={{ width: weight ? `calc(${base}px + (100% - ${minWidth}px) * ${weight / totalWeight})` : base }} />
        ))}
      </colgroup>
      <TableHeader>
        <TableRow>
          {expansion && <TableHead className="border-b border-border bg-muted"><span className="sr-only">展开</span></TableHead>}
          {columns.map((field, index) => {
            const column = table.getColumn(field.key);
            const direction = column?.getIsSorted();
            const SortIcon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
            return (
              <TableHead key={field.key} scope="col"
                aria-sort={!field.sortValue ? undefined : direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}
                className={cn(placement(field, index), 'border-b border-border bg-muted text-xs text-[var(--c-fg-sub)] sm:text-sm', field.sortValue && 'px-1 py-0')}>
                {field.sortValue ? (
                  <button type="button" onClick={column?.getToggleSortingHandler()}
                    className={cn('inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-sm px-1 hover:text-primary', direction && 'font-bold text-primary')}>
                    {field.header}<SortIcon size={13} aria-hidden className="shrink-0" />
                  </button>
                ) : field.header}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {visible.map(({ id, original }) => {
          const key = expansion?.getRowKey(original);
          const expanded = key !== undefined && expansion?.expandedKeys.has(key);
          return (
            <Fragment key={id}>
              <TableRow className="group/row">
                {expansion && key !== undefined && (
                  <TableCell className="border-b border-border px-0 text-right">
                    <Button size="icon-sm" variant="ghost" aria-expanded={expanded}
                      aria-label={(expanded ? '收起' : '展开') + expansion.getRowLabel(original)}
                      onClick={() => expansion.onToggle(key)}>
                      <ChevronDown size={15} aria-hidden className={expanded ? 'rotate-180' : ''} />
                    </Button>
                  </TableCell>
                )}
                {columns.map((field, index) => (
                  <TableCell key={field.key} className={cn(placement(field, index), 'border-b border-border bg-card group-hover/row:bg-accent')}>
                    {field.renderCell(original)}
                  </TableCell>
                ))}
              </TableRow>
              {expanded && expansion && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} className="border-b border-border bg-muted p-3 whitespace-normal">
                    {expansion.renderExpanded(original)}
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
        {!visible.length && (
          <TableRow><TableCell colSpan={columns.length + Number(!!expansion)} className="py-8 text-center text-muted-foreground">暂无符合条件的数据</TableCell></TableRow>
        )}
      </TableBody>
    </Table>
  );
}
