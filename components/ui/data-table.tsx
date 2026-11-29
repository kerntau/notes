'use client';

// 全站统一数据表格原语：表头不折行、等宽数字、卡片无缝贴边及移动端横向滑动兼容。

import { Table, type TableProps } from 'antd';
import { cn } from './cn';

export function DataTable<T extends object>({
  flush = false,
  className,
  size = 'small',
  pagination = false,
  scroll,
  ...rest
}: TableProps<T> & {
  /** 是否无缝贴合父级 Card（padding: 0），自动消除顶圆角与末行双边框。 */
  flush?: boolean;
}) {
  return (
    <Table<T>
      size={size}
      pagination={pagination}
      scroll={scroll ?? { x: 'max-content' }}
      className={cn('zsb-table', flush && 'zsb-table-flush', className)}
      {...rest}
    />
  );
}
