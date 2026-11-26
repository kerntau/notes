'use client';

// 查询客户端：优先走 Web Worker；Worker 不可用/崩溃时回退主线程。
// 所有页面共用同一份结果缓存，切页/切图不重复计算。

import { useCallback, useEffect, useState } from 'react';
import type { AnalysisQuery, AnalysisResult, DatasetId } from './types';
import { getDimensionValues, getManifest, type DimensionValue, type Manifest } from './load';
import { withBase } from './base-path';

const CACHE_MAX = 80;
const resultCache = new Map<string, Promise<AnalysisResult>>();
let dataVersion = '';
const workerState: { instance: Worker | null; broken: boolean } = { instance: null, broken: false };
let sequence = 0;
const pending = new Map<number, { resolve: (r: AnalysisResult) => void; reject: (e: Error) => void; timer: number }>();

class WorkerTransportError extends Error {}

function queryKey(query: AnalysisQuery): string {
  const stable = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>)
          .filter(([, v]) => v !== undefined)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => [k, stable(v)]),
      );
    }
    return value;
  };
  return JSON.stringify(stable(query));
}

function rejectPending(error: Error) {
  for (const [, p] of pending) {
    window.clearTimeout(p.timer);
    p.reject(error);
  }
  pending.clear();
}

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || workerState.broken) return null;
  if (workerState.instance) return workerState.instance;
  try {
    const worker = new Worker(withBase('/workers/bi-worker.js'), { type: 'module' });
    worker.onmessage = (event: MessageEvent<{ id: number; result?: AnalysisResult; error?: string }>) => {
      const { id, result, error } = event.data;
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      window.clearTimeout(p.timer);
      if (error) p.reject(new Error(error));
      else if (result) p.resolve(result);
      else p.reject(new Error('计算线程返回空结果'));
    };
    worker.onerror = () => {
      workerState.broken = true;
      workerState.instance = null;
      rejectPending(new WorkerTransportError('计算线程不可用，已切换主线程'));
    };
    workerState.instance = worker;
    return worker;
  } catch {
    workerState.broken = true;
    return null;
  }
}

function runInWorker(worker: Worker, query: AnalysisQuery): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = window.setTimeout(() => {
      pending.delete(id);
      workerState.broken = true;
      workerState.instance = null;
      worker.terminate();
      rejectPending(new WorkerTransportError('计算线程超时，已切换主线程'));
    }, 45000);
    pending.set(id, { resolve, reject, timer });
    worker.postMessage({ id, query });
  });
}

async function runOnMainThread(query: AnalysisQuery): Promise<AnalysisResult> {
  const [{ executeQuery }, { loadDataset, neededYears }] = await Promise.all([
    import('./engine'),
    import('./load'),
  ]);
  const rows = await loadDataset(query.dataset, neededYears(query));
  return executeQuery(rows, query);
}

export async function runQuery(query: AnalysisQuery): Promise<AnalysisResult> {
  const manifest = await getManifest();
  if (dataVersion && dataVersion !== manifest.version) resultCache.clear();
  dataVersion = manifest.version;
  const key = `${manifest.version}|${queryKey(query)}`;
  const cached = resultCache.get(key);
  if (cached) return cached;

  const promise = (async () => {
    const worker = getWorker();
    if (worker) {
      try {
        return await runInWorker(worker, query);
      } catch (error) {
        if (!(error instanceof WorkerTransportError)) throw error;
      }
    }
    return runOnMainThread(query);
  })();

  resultCache.set(key, promise);
  if (resultCache.size > CACHE_MAX) {
    const first = resultCache.keys().next().value;
    if (first) resultCache.delete(first);
  }
  promise.catch(() => resultCache.delete(key));
  return promise;
}

export function invalidateQuery(): void {
  resultCache.clear();
}

export type AnalysisState = {
  result: AnalysisResult | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

/** 页面/图表统一入口：同一 query 只计算一次。 */
export function useAnalysis(query: AnalysisQuery | null): AnalysisState {
  const key = query ? queryKey(query) : '';
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<{ key: string; result: AnalysisResult | null; loading: boolean; error: string | null }>({
    key: '', result: null, loading: Boolean(query), error: null,
  });

  useEffect(() => {
    if (!query) {
      setState({ key: '', result: null, loading: false, error: null });
      return;
    }
    let alive = true;
    setState((prev) => prev.key === key
      ? { ...prev, loading: prev.result === null, error: null }
      : { key, result: null, loading: true, error: null });
    runQuery(query)
      .then((result) => {
        if (alive) setState({ key, result, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (alive) setState({ key, result: null, loading: false, error: error instanceof Error ? error.message : String(error) });
      });
    return () => { alive = false; };
    // query 已由 key 稳定序列化，nonce 仅用于强制刷新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce]);

  const reload = useCallback(() => {
    if (query) invalidateQuery();
    setNonce((n) => n + 1);
  }, [query]);

  return { result: state.result, loading: state.loading, error: state.error, reload };
}

/** 维度取值（筛选器）；结果按数据集缓存。 */
export function useDimensionValues(dataset: DatasetId): Record<string, DimensionValue[]> {
  const [values, setValues] = useState<Record<string, DimensionValue[]>>({});
  useEffect(() => {
    let alive = true;
    getDimensionValues(dataset)
      .then((v) => { if (alive) setValues(v); })
      .catch(() => { if (alive) setValues({}); });
    return () => { alive = false; };
  }, [dataset]);
  return values;
}

export function useManifest(): Manifest | null {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  useEffect(() => {
    let alive = true;
    getManifest()
      .then((m) => { if (alive) setManifest(m); })
      .catch(() => { if (alive) setManifest(null); });
    return () => { alive = false; };
  }, []);
  return manifest;
}
