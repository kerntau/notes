'use client';

// Web Worker 异步查询 Hook：在支持的浏览器中把匹配/筛选/排序移入后台线程，自动丢弃过时请求并支持无 Worker 降级。

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildItems, runQuery, type PlanRow, type QueryFilters, type QueryItem, type Track } from './query';
import type { VocationalIndex } from './vocational';
import type { SortMode, WorkerInitMessage, WorkerQueryRequest, WorkerQueryResponse } from './query.worker';

function sortListSync(items: QueryItem[], sort: SortMode): QueryItem[] {
  return [...items].sort((a, b) => {
    if (sort === 'yoy') return (b.yoyPct ?? -9999) - (a.yoyPct ?? -9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'rate') return (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'score') return (a.row.minScoreNum ?? 9999) - (b.row.minScoreNum ?? 9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'applicants') return (b.row.applicantsNum ?? -1) - (a.row.applicantsNum ?? -1);
    if (sort === 'tuition') return (a.row.tuitionNum ?? 999999) - (b.row.tuitionNum ?? 999999);
    return (b.plan ?? -1) - (a.plan ?? -1);
  });
}

const EMPTY_RESULT = runQuery([], {
  juniorMajor: '',
  track: 'regular',
  matchLevels: ['yes', 'category', 'unrestricted'],
  schoolType: 'all',
  category: '',
  city: '',
  maxTuition: null,
  courseCount: 'all',
  englishWeight: 'all',
  onlyStable: false,
  excludeMath: false,
  courseQuery: '',
  keyword: '',
  onlyPositive: true,
});

export function useQueryWorker({
  rows,
  year,
  track,
  juniorMajor,
  vocIndex,
  filters,
  sortMode,
}: {
  rows: PlanRow[];
  year: number;
  track: Track;
  juniorMajor: string;
  vocIndex: VocationalIndex | null;
  filters: QueryFilters;
  sortMode: SortMode;
}) {
  const workerRef = useRef<Worker | null>(null);
  const syncedRowsRef = useRef<PlanRow[] | null>(null);
  const syncedVocRef = useRef<VocationalIndex | null>(null);
  const reqIdRef = useRef(0);
  const [useFallback, setUseFallback] = useState(false);
  const [workerState, setWorkerState] = useState<{
    result: ReturnType<typeof runQuery>;
    sorted: QueryItem[];
    computing: boolean;
  }>({
    result: EMPTY_RESULT,
    sorted: [],
    computing: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      setUseFallback(true);
      return;
    }
    try {
      const worker = new Worker(new URL('./query.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<WorkerQueryResponse>) => {
        const data = e.data;
        if (!data || data.type !== 'queryResult') return;
        if (data.id !== reqIdRef.current) return;
        setWorkerState({ result: data.result, sorted: data.sorted, computing: false });
      };
      worker.onerror = () => {
        worker.terminate();
        workerRef.current = null;
        setUseFallback(true);
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      setUseFallback(true);
      return;
    }
  }, []);

  useEffect(() => {
    if (useFallback) return;
    if (!rows.length) {
      setWorkerState({ result: EMPTY_RESULT, sorted: [], computing: false });
      return;
    }

    const worker = workerRef.current;
    if (worker) {
      if (syncedRowsRef.current !== rows || syncedVocRef.current !== vocIndex) {
        const initMsg: WorkerInitMessage = {
          type: 'init',
          rows: syncedRowsRef.current !== rows ? rows : undefined,
          vocItems: syncedVocRef.current !== vocIndex && vocIndex ? vocIndex.items : undefined,
        };
        worker.postMessage(initMsg);
        syncedRowsRef.current = rows;
        syncedVocRef.current = vocIndex;
      }

      const id = ++reqIdRef.current;
      setWorkerState((prev) => ({ ...prev, computing: true }));
      const payload: WorkerQueryRequest = {
        id,
        type: 'query',
        year,
        track,
        juniorMajor,
        filters,
        sortMode,
      };
      worker.postMessage(payload);
    }
  }, [rows, year, track, juniorMajor, vocIndex, filters, sortMode, useFallback]);

  // 无 Worker 或 Worker 加载失败时的同步回退
  const fallback = useMemo(() => {
    if (!useFallback) return null;
    if (!rows.length) return { result: EMPTY_RESULT, sorted: [], computing: false };
    const allItems = buildItems(rows, year, track, juniorMajor, vocIndex);
    const result = runQuery(allItems, filters);
    const sorted = sortListSync(result.list, sortMode);
    return { result, sorted, computing: false };
  }, [useFallback, rows, year, track, juniorMajor, vocIndex, filters, sortMode]);

  return fallback ?? workerState;
}
