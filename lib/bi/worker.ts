// Web Worker 入口：由 scripts/build-worker.mjs 打包为 public/workers/bi-worker.js。
// 复杂聚合在 Worker 内完成，避免阻塞页面；消息协议见 client.ts。

import { executeQuery } from './engine';
import { loadDataset, neededYears } from './load';
import type { AnalysisQuery } from './types';

type Request = { id: number; query: AnalysisQuery };
type Response =
  | { id: number; result: ReturnType<typeof executeQuery> }
  | { id: number; error: string };

self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, query } = event.data;
  try {
    const rows = await loadDataset(query.dataset, neededYears(query));
    const result = executeQuery(rows, query);
    (self as unknown as Worker).postMessage({ id, result } satisfies Response);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    (self as unknown as Worker).postMessage({ id, error: message } satisfies Response);
  }
};
