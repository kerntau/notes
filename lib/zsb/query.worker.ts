/// <reference lib="webworker" />

// 后台 Web Worker 计算线程：将 5929 条计划的匹配、多维分面统计、排序与赛道分析移出主线程。

import { buildItems, runQuery, type PlanRow, type QueryFilters, type QueryItem, type Track } from './query';
import { buildVocationalIndex, type VocationalIndex, type VocationalMajor } from './vocational';

export type SortMode = 'plan' | 'yoy' | 'rate' | 'score' | 'applicants' | 'tuition';

export type WorkerQueryRequest = {
  id: number;
  type: 'query';
  rows: PlanRow[];
  year: number;
  track: Track;
  juniorMajor: string;
  vocItems: VocationalMajor[] | null;
  filters: QueryFilters;
  sortMode: SortMode;
};

export type WorkerQueryResponse = {
  id: number;
  type: 'queryResult';
  sorted: QueryItem[];
  result: ReturnType<typeof runQuery>;
};

let cachedRowsRef: PlanRow[] | null = null;
let cachedBuildKey = '';
let cachedItems: QueryItem[] = [];
let cachedVocCount = -1;
let cachedVocIndex: VocationalIndex | null = null;

function sortList(items: QueryItem[], sort: SortMode): QueryItem[] {
  return [...items].sort((a, b) => {
    if (sort === 'yoy') return (b.yoyPct ?? -9999) - (a.yoyPct ?? -9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'rate') return (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'score') return (a.row.minScoreNum ?? 9999) - (b.row.minScoreNum ?? 9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'applicants') return (b.row.applicantsNum ?? -1) - (a.row.applicantsNum ?? -1);
    if (sort === 'tuition') return (a.row.tuitionNum ?? 999999) - (b.row.tuitionNum ?? 999999);
    return (b.plan ?? -1) - (a.plan ?? -1);
  });
}

self.addEventListener('message', (event: MessageEvent<WorkerQueryRequest>) => {
  const msg = event.data;
  if (!msg || msg.type !== 'query') return;

  if (msg.vocItems && msg.vocItems.length !== cachedVocCount) {
    cachedVocIndex = buildVocationalIndex(msg.vocItems);
    cachedVocCount = msg.vocItems.length;
  }

  const buildKey = `${msg.year}|${msg.track}|${msg.juniorMajor}|${cachedVocCount}`;
  if (cachedRowsRef !== msg.rows || cachedBuildKey !== buildKey) {
    cachedItems = buildItems(msg.rows, msg.year, msg.track, msg.juniorMajor, cachedVocIndex);
    cachedRowsRef = msg.rows;
    cachedBuildKey = buildKey;
  }

  const result = runQuery(cachedItems, msg.filters);
  const sorted = sortList(result.list, msg.sortMode);

  const response: WorkerQueryResponse = {
    id: msg.id,
    type: 'queryResult',
    sorted,
    result,
  };
  self.postMessage(response);
});
