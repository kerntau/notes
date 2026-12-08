'use client';

// 全站统一政务风数据表格原语：100% 满宽、支持点击表头排序、展开行、左侧固定列横向滚动与边缘渐隐提示。

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export type DataTableColumn<T extends Record<string, any> = Record<string, any>> = {
  title: ReactNode;
  dataIndex?: keyof T | string;
  key?: string;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  fixed?: 'left' | 'right';
  sorter?: (a: T, b: T) => number;
  render?: (value: any, record: T, index: number) => ReactNode;
};

export type DataTableProps<T extends Record<string, any>> = {
  columns: DataTableColumn<T>[];
  dataSource: T[];
  rowKey: keyof T | ((record: T, index: number) => string);
  /** 是否无缝贴合父级卡片容器，自动消除末行底边框。 */
  flush?: boolean;
  size?: 'small' | 'middle' | 'default';
  expandedRowKeys?: string[];
  expandedRowRender?: (record: T, index: number) => ReactNode;
  hideExpandedColumn?: boolean;
  className?: string;
};

type SortState = {
  colKey: string;
  dir: 'desc' | 'asc';
} | null;

function resolveRowKey<T extends Record<string, any>>(
  row: T,
  idx: number,
  rowKey: keyof T | ((record: T, index: number) => string),
): string {
  if (typeof rowKey === 'function') return rowKey(row, idx);
  const v = row[rowKey];
  return v != null ? String(v) : String(idx);
}

export function DataTable<T extends Record<string, any>>({
  columns,
  dataSource,
  rowKey,
  flush = false,
  size = 'small',
  expandedRowKeys,
  expandedRowRender,
  className,
}: DataTableProps<T>) {
  const { t } = useI18n();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [sortState, setSortState] = useState<SortState>(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false, overflow: false });

  const expandedSet = useMemo(() => new Set(expandedRowKeys ?? []), [expandedRowKeys]);

  const sortedRows = useMemo(() => {
    if (!sortState) return dataSource;
    const col = columns.find((c, i) => (c.key ?? String(c.dataIndex ?? i)) === sortState.colKey);
    if (!col?.sorter) return dataSource;
    const sorter = col.sorter;
    const mult = sortState.dir === 'asc' ? 1 : -1;
    return [...dataSource].sort((a, b) => sorter(a, b) * mult);
  }, [dataSource, columns, sortState]);

  const toggleSort = (colKey: string) => {
    setSortState((prev) => {
      if (!prev || prev.colKey !== colKey) return { colKey, dir: 'desc' };
      if (prev.dir === 'desc') return { colKey, dir: 'asc' };
      return null;
    });
  };

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const update = () => {
      const maxScroll = scroller.scrollWidth - scroller.clientWidth;
      const overflow = maxScroll > 6;
      const left = overflow && scroller.scrollLeft > 4;
      const right = overflow && scroller.scrollLeft < maxScroll - 4;
      setScrollState((prev) =>
        prev.left === left && prev.right === right && prev.overflow === overflow
          ? prev
          : { left, right, overflow },
      );
    };

    update();
    scroller.addEventListener('scroll', update, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(scroller);
      const tableEl = scroller.querySelector('table');
      if (tableEl) ro.observe(tableEl);
    }

    return () => {
      scroller.removeEventListener('scroll', update);
      ro?.disconnect();
    };
  }, [sortedRows, columns]);

  const vPad = size === 'small' ? 'py-2.5 sm:py-3' : 'py-3 sm:py-3.5';
  const getHPad = (ci: number) => {
    const isFirst = ci === 0;
    const isLast = ci === columns.length - 1;
    if (!flush) return size === 'small' ? 'px-3.5' : 'px-4';
    if (isFirst && isLast) return 'px-4 sm:px-5';
    if (isFirst) return 'pl-4 pr-3 sm:pl-5 sm:pr-3.5';
    if (isLast) return 'pl-3 pr-4 sm:pl-3.5 sm:pr-5';
    return 'px-3 sm:px-3.5';
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        className="zsb-table-shell"
        data-scroll-left={scrollState.left ? 'true' : undefined}
        data-scroll-right={scrollState.right ? 'true' : undefined}
      >
        <div ref={scrollerRef} className="w-full overflow-x-auto">
          <table className="w-full min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--c-border)] bg-[var(--c-surface)]">
                {columns.map((col, ci) => {
                  const colKey = col.key ?? String(col.dataIndex ?? ci);
                  const isSortable = typeof col.sorter === 'function';
                  const isSorted = sortState?.colKey === colKey;
                  const alignCls =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';
                  const stickyCls =
                    col.fixed === 'left'
                      ? 'sticky left-0 z-[4] bg-[var(--c-surface)] shadow-[2px_0_6px_-2px_rgba(20,38,72,0.08)] dark:shadow-[2px_0_8px_-2px_rgba(0,0,0,0.45)]'
                      : col.fixed === 'right'
                        ? 'sticky right-0 z-[4] bg-[var(--c-surface)] shadow-[-2px_0_6px_-2px_rgba(20,38,72,0.08)] dark:shadow-[-2px_0_8px_-2px_rgba(0,0,0,0.45)]'
                        : '';
                  const widthStyle =
                    col.width !== undefined
                      ? { minWidth: typeof col.width === 'number' ? `${col.width}px` : col.width }
                      : undefined;

                  return (
                    <th
                      key={colKey}
                      scope="col"
                      style={widthStyle}
                      aria-sort={
                        isSorted
                          ? sortState.dir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                      className={cn(
                        'whitespace-nowrap text-xs font-semibold text-[var(--c-muted-fg)]',
                        vPad,
                        getHPad(ci),
                        alignCls,
                        stickyCls,
                      )}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(colKey)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 font-semibold transition-colors hover:text-[var(--c-fg)]',
                            isSorted && 'text-[var(--c-navy)] dark:text-[var(--c-accent)]',
                            col.align === 'right' && 'flex-row-reverse',
                          )}
                        >
                          <span>{col.title}</span>
                          {isSorted ? (
                            sortState.dir === 'asc' ? (
                              <ArrowUp size={12} strokeWidth={2.2} aria-hidden />
                            ) : (
                              <ArrowDown size={12} strokeWidth={2.2} aria-hidden />
                            )
                          ) : (
                            <ArrowUpDown size={12} strokeWidth={1.8} className="opacity-55" aria-hidden />
                          )}
                        </button>
                      ) : (
                        col.title
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row, ri) => {
                const key = resolveRowKey(row, ri, rowKey);
                const isExpanded = Boolean(expandedRowRender && expandedSet.has(key));
                const isLast = ri === sortedRows.length - 1;

                return (
                  <Fragment key={key}>
                    <tr
                      className={cn(
                        'group transition-colors hover:bg-[var(--c-surface)]/65',
                        (!flush || !isLast || isExpanded) && 'border-b border-[var(--c-border)]',
                      )}
                    >
                      {columns.map((col, ci) => {
                        const colKey = col.key ?? String(col.dataIndex ?? ci);
                        const rawVal = col.dataIndex ? row[col.dataIndex as keyof T] : undefined;
                        const content = col.render ? col.render(rawVal, row, ri) : (rawVal as ReactNode);
                        const alignCls =
                          col.align === 'right'
                            ? 'text-right whitespace-nowrap'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left';
                        const stickyCls =
                          col.fixed === 'left'
                            ? 'sticky left-0 z-[3] bg-[var(--c-card)] group-hover:bg-[var(--c-surface)] shadow-[2px_0_6px_-2px_rgba(20,38,72,0.08)] dark:shadow-[2px_0_8px_-2px_rgba(0,0,0,0.45)]'
                            : col.fixed === 'right'
                              ? 'sticky right-0 z-[3] bg-[var(--c-card)] group-hover:bg-[var(--c-surface)] shadow-[-2px_0_6px_-2px_rgba(20,38,72,0.08)] dark:shadow-[-2px_0_8px_-2px_rgba(0,0,0,0.45)]'
                              : '';

                        return (
                          <td
                            key={colKey}
                            className={cn(
                              'align-middle text-sm text-[var(--c-fg)]',
                              vPad,
                              getHPad(ci),
                              alignCls,
                              stickyCls,
                            )}
                          >
                            {content}
                          </td>
                        );
                      })}
                    </tr>
                    {isExpanded && expandedRowRender && (
                      <tr className={cn((!flush || !isLast) && 'border-b border-[var(--c-border)]', 'bg-[var(--c-bg)]')}>
                        <td colSpan={columns.length} className="p-4 sm:p-5">
                          {expandedRowRender(row, ri)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {scrollState.overflow && (
        <div
          aria-hidden
          className="flex items-center justify-end gap-1.5 border-t border-[var(--c-border)] bg-[var(--c-surface)]/55 px-4 py-1.5 text-xs text-[var(--c-muted-fg)] sm:px-5"
        >
          <span>
            {scrollState.right
              ? t('左右滑动查看更多列 →', 'Swipe horizontally for more columns →')
              : t('← 向左滑动返回首列', '← Swipe left to return')}
          </span>
        </div>
      )}
    </div>
  );
}
