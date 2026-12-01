'use client';

// 全站统一数据表格原语（基于 Semi Table）：无竖线清爽高密度表头、等宽数字、无缝贴边，以及横向可滚边缘渐隐与提示。

import { useEffect, useRef, useState } from 'react';
import { Table } from '@douyinfe/semi-ui';
import type { ColumnProps, TableProps } from '@douyinfe/semi-ui/lib/es/table/interface';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export type DataTableColumn<T extends Record<string, any> = Record<string, any>> = ColumnProps<T>;

export type DataTableProps<T extends Record<string, any>> = Omit<TableProps<T>, 'size'> & {
  /** 是否无缝贴合父级卡片容器，自动消除末行底边框。 */
  flush?: boolean;
  size?: 'small' | 'middle' | 'default';
};

export function DataTable<T extends Record<string, any>>({
  flush = false,
  className,
  size = 'small',
  pagination = false,
  scroll,
  dataSource,
  columns,
  ...rest
}: DataTableProps<T>) {
  const { t } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false, overflow: false });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const getScroller = () =>
      host.querySelector<HTMLElement>('.semi-table-body') ??
      host.querySelector<HTMLElement>('.semi-table-container');

    const update = () => {
      const scroller = getScroller();
      if (!scroller) return;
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
    const scroller = getScroller();
    scroller?.addEventListener('scroll', update, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(host);
      if (scroller) ro.observe(scroller);
      const tableEl = scroller?.querySelector('table');
      if (tableEl) ro.observe(tableEl);
    }

    return () => {
      scroller?.removeEventListener('scroll', update);
      ro?.disconnect();
    };
  }, [dataSource, columns]);

  return (
    <div ref={hostRef}>
      <div
        className="zsb-table-shell"
        data-scroll-left={scrollState.left ? 'true' : undefined}
        data-scroll-right={scrollState.right ? 'true' : undefined}
      >
        <Table<T>
          size={size}
          pagination={pagination}
          scroll={scroll ?? { x: 'max-content' }}
          dataSource={dataSource}
          columns={columns}
          className={cn('zsb-table', flush && 'zsb-table-flush', className)}
          {...rest}
        />
      </div>
      {scrollState.overflow && (
        <div
          aria-hidden
          className="flex items-center justify-end gap-1.5 border-t border-[var(--c-border)] bg-[var(--c-surface)]/50 px-3 py-1.5 text-xs text-[var(--c-muted-fg)]"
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
