// AG Grid 主题与模块注册（表格与看板共用）。
import { AllCommunityModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

export const biGridLocaleText = {
  noRowsToShow: '没有匹配的记录',
  loadingOoo: '载入中…',
  noMatches: '没有匹配项',
  totalRows: '总行数',
  totalAndFilteredRows: '行数',
  page: '页',
  to: '至',
  of: '/',
  next: '下一页',
  previous: '上一页',
  first: '首页',
  last: '末页',
};

export const biGridTheme = themeQuartz.withParams({
  accentColor: 'var(--c-accent)',
  backgroundColor: 'var(--c-card)',
  foregroundColor: 'var(--c-fg)',
  borderColor: 'var(--c-border)',
  headerBackgroundColor: 'var(--c-muted)',
  headerTextColor: 'var(--c-fg)',
  oddRowBackgroundColor: 'color-mix(in srgb, var(--c-muted) 38%, transparent)',
  rowHoverColor: 'color-mix(in srgb, var(--c-accent) 8%, transparent)',
  fontFamily: 'inherit',
  fontSize: '12px',
  headerFontSize: '12px',
  cellHorizontalPadding: '8px',
  headerHeight: '34px',
  rowHeight: '32px',
});
