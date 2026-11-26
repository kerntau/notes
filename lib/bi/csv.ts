// CSV 导出：内容严格来自当前 AnalysisResult，并附带数据集、口径与覆盖率说明。

import type { AnalysisResult } from './types';

function escapeCell(value: unknown): string {
  if (value === null || value === undefined || value === '') return '未公布';
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(result: AnalysisResult): string {
  const dims = result.columns.filter((c) => c.type === 'dimension');
  const metrics = result.columns.filter((c) => c.type === 'metric');
  const lines: string[] = [];
  lines.push(`# 数据集：${result.meta.datasetLabel}；粒度：${result.meta.grain}`);
  for (const c of result.meta.caliber) lines.push(`# 口径 · ${c.label}：${c.value}`);
  for (const m of metrics) {
    const cov = result.meta.metricCoverage[m.id];
    if (cov) lines.push(`# 覆盖 · ${m.label}：${cov.have}/${cov.total} 行（${(cov.ratio * 100).toFixed(1)}%）`);
  }
  lines.push(`# 命中 ${result.sourceRows} 行，${result.groupCount} 组；缺失值不参与求和，不按 0 计`);
  if (result.meta.notes.length) lines.push(`# 说明：${result.meta.notes.join('；')}`);
  lines.push(`# 导出时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`);
  lines.push('');
  lines.push([...dims.map((c) => c.label), ...metrics.map((c) => `${c.label}${c.unit ? `（${c.unit}）` : ''}`)].map(escapeCell).join(','));
  for (const row of result.rows) {
    const cells = [
      ...dims.map((c) => row[c.id] ?? '未公布'),
      ...metrics.map((c) => (row[c.id] === null || row[c.id] === undefined ? '未公布' : row[c.id])),
    ];
    lines.push(cells.map(escapeCell).join(','));
  }
  return `﻿${lines.join('\r\n')}`;
}

export function downloadCsv(result: AnalysisResult, fileName?: string): void {
  if (typeof window === 'undefined') return;
  const csv = buildCsv(result);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName ?? `hubei-zsb_${result.dataset}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

