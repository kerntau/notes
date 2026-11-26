// 轻量偏好：localStorage，失败时静默回退。

export type Preferences = {
  lastDataset?: string;
  lastChartType?: string;
  lastDashboardId?: string;
  pageSize?: number;
};

const KEY = 'hubei-zsb-bi:prefs';

export function loadPreferences(): Preferences {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Preferences) : {};
  } catch {
    return {};
  }
}

export function savePreferences(partial: Partial<Preferences>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadPreferences(), ...partial }));
  } catch {
    /* 忽略配额与隐私模式错误 */
  }
}
