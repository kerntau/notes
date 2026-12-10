'use client';

// 轻量本地状态：记住当前查询的专科专业与考生类别，跨页浏览院校、专业与趋势时自动联动，无需重复输入。

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Track } from './query';

export type UserPrefs = {
  juniorMajor: string;
  track: Track;
  year: number;
};

const DEFAULT_PREFS: UserPrefs = { juniorMajor: '', track: 'regular', year: 2026 };
const STORAGE_KEY = 'zsb_2027_prefs';

type PrefsCtx = {
  ready: boolean;
  prefs: UserPrefs;
  setPrefs: (patch: Partial<UserPrefs>) => void;
};

const Ctx = createContext<PrefsCtx | null>(null);

export function ZsbProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [prefs, setState] = useState<UserPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserPrefs>;
        setState({
          juniorMajor: typeof parsed.juniorMajor === 'string' ? parsed.juniorMajor : DEFAULT_PREFS.juniorMajor,
          track:
            parsed.track === 'regular' ||
            parsed.track === 'special' ||
            parsed.track === 'veteran' ||
            parsed.track === 'skill' ||
            parsed.track === 'all'
              ? parsed.track
              : DEFAULT_PREFS.track,
          year: typeof parsed.year === 'number' && Number.isFinite(parsed.year) ? parsed.year : DEFAULT_PREFS.year,
        });
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }, [ready, prefs]);

  const setPrefs = useCallback((patch: Partial<UserPrefs>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo(() => ({ ready, prefs, setPrefs }), [ready, prefs, setPrefs]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useZsbPrefs(): PrefsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useZsbPrefs must be used inside ZsbProvider');
  return ctx;
}
