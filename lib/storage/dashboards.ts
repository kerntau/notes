// 仪表盘本地存储：IndexedDB 为主，localStorage 兜底；JSON 导入导出。

import type { AnalysisQuery, Filter } from '@/lib/bi/types';
import type { ChartTypeId } from '@/lib/charts/options';

export const DASHBOARD_SCHEMA = 1;

export type DashboardCard = {
  id: string;
  title: string;
  query: AnalysisQuery;
  chartType: ChartTypeId;
  width: 4 | 6 | 12;
  height: number;
};

export type DashboardConfig = {
  schemaVersion: 1;
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  globalFilters: Filter[];
  globalYearRange: [number, number] | null;
  cards: DashboardCard[];
};

const DB_NAME = 'hubei-zsb-bi';
const DB_VERSION = 1;
const STORE = 'dashboards';
const LS_KEY = 'hubei-zsb-bi:dashboards';

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB 打开失败'));
  });
}

function canUseIdb(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

function readLocal(): DashboardConfig[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDashboard) : [];
  } catch {
    return [];
  }
}

function writeLocal(list: DashboardConfig[]): void {
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch { /* 忽略配额错误 */ }
}

export function isDashboard(value: unknown): value is DashboardConfig {
  if (!value || typeof value !== 'object') return false;
  const d = value as DashboardConfig;
  return d.schemaVersion === DASHBOARD_SCHEMA
    && typeof d.id === 'string'
    && typeof d.name === 'string'
    && Array.isArray(d.cards)
    && d.cards.every((c) => c && typeof c.id === 'string' && c.query && typeof c.chartType === 'string')
    && Array.isArray(d.globalFilters);
}

export async function listDashboards(): Promise<DashboardConfig[]> {
  if (!canUseIdb()) return readLocal();
  try {
    const db = await openDb();
    const items = await new Promise<DashboardConfig[]>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result as DashboardConfig[]).filter(isDashboard));
      req.onerror = () => reject(req.error);
    });
    db.close();
    const merged = new Map<string, DashboardConfig>();
    for (const d of readLocal()) merged.set(d.id, d);
    for (const d of items) merged.set(d.id, d);
    return [...merged.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return readLocal();
  }
}

export async function getDashboard(id: string): Promise<DashboardConfig | null> {
  const all = await listDashboards();
  return all.find((d) => d.id === id) ?? null;
}

export async function saveDashboard(config: DashboardConfig): Promise<DashboardConfig> {
  const next: DashboardConfig = { ...config, schemaVersion: 1, updatedAt: new Date().toISOString() };
  if (canUseIdb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(next);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      const mirror = readLocal();
      const idx = mirror.findIndex((d) => d.id === next.id);
      if (idx >= 0) mirror[idx] = next; else mirror.push(next);
      writeLocal(mirror);
      return next;
    } catch {
      /* 回退 localStorage */
    }
  }
  const list = readLocal();
  const idx = list.findIndex((d) => d.id === next.id);
  if (idx >= 0) list[idx] = next; else list.push(next);
  writeLocal(list);
  return next;
}

export async function deleteDashboard(id: string): Promise<void> {
  if (canUseIdb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      writeLocal(readLocal().filter((d) => d.id !== id));
      return;
    } catch { /* 回退 */ }
  }
  writeLocal(readLocal().filter((d) => d.id !== id));
}

export function newDashboard(name: string): DashboardConfig {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: uid('dash'),
    name,
    createdAt: now,
    updatedAt: now,
    globalFilters: [],
    globalYearRange: null,
    cards: [],
  };
}

export function newCard(title: string, query: AnalysisQuery, chartType: ChartTypeId, width: 4 | 6 | 12 = 6): DashboardCard {
  return { id: uid('card'), title, query, chartType, width, height: 380 };
}

export function exportDashboard(config: DashboardConfig): string {
  return JSON.stringify(config, null, 2);
}

export function importDashboard(text: string): DashboardConfig {
  const parsed = JSON.parse(text) as unknown;
  if (!isDashboard(parsed)) throw new Error('不是有效的看板 JSON');
  const now = new Date().toISOString();
  return {
    ...parsed,
    id: uid('dash'),
    name: `${parsed.name}（导入）`,
    createdAt: now,
    updatedAt: now,
    cards: parsed.cards.map((c) => ({
      ...c,
      id: uid('card'),
      width: [4, 6, 12].includes(c.width) ? c.width : 6,
      height: typeof c.height === 'number' ? c.height : 380,
      chartType: c.chartType || 'bar',
    })),
  };
}
