// URL 分享状态：分析查询与图表类型编码到 search params。
// 只保存轻量状态，不写入服务端。

import type { AnalysisQuery } from './types';
import { DATASETS } from './registry';
import { CHART_TYPES, type ChartTypeId } from '@/lib/charts/options';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function isQuery(value: unknown): value is AnalysisQuery {
  if (!value || typeof value !== 'object') return false;
  const q = value as AnalysisQuery;
  return Boolean(
    q.dataset && DATASETS[q.dataset]
    && Array.isArray(q.metrics) && q.metrics.length > 0
    && Array.isArray(q.dimensions)
    && Array.isArray(q.filters),
  );
}

export function encodeSearch(query: AnalysisQuery, chartType: ChartTypeId): string {
  const params = new URLSearchParams();
  params.set('q', toBase64Url(JSON.stringify(query)));
  params.set('chart', chartType);
  return `?${params.toString()}`;
}

export function decodeSearch(search: string): { query: AnalysisQuery; chartType: ChartTypeId } | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('q');
    const chart = params.get('chart') as ChartTypeId | null;
    if (!raw) return null;
    const parsed = JSON.parse(fromBase64Url(raw));
    if (!isQuery(parsed)) return null;
    const chartType = chart && CHART_TYPES.some((c) => c.id === chart) ? chart : 'bar';
    return { query: parsed, chartType };
  } catch {
    return null;
  }
}

export function updateUrl(query: AnalysisQuery, chartType: ChartTypeId): void {
  if (typeof window === 'undefined') return;
  const next = `${window.location.pathname}${encodeSearch(query, chartType)}`;
  window.history.replaceState(null, '', next);
}
