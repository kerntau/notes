'use client';

// 全局外观与语言偏好：统一管理暗色模式（支持 View Transitions 圆形揭幕）、长辈大字模式与中英双语状态。

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { UI_STORAGE_KEY } from './ui-settings-script';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type Locale = 'zh' | 'en';
export type TransitionOrigin = { x: number; y: number };

export type UiSettings = {
  themeMode: ThemeMode;
  locale: Locale;
  elderMode: boolean;
};

export { UI_STORAGE_KEY };

export const DEFAULT_UI_SETTINGS: UiSettings = {
  themeMode: 'light',
  locale: 'zh',
  elderMode: false,
};

type UiSettingsCtx = {
  ready: boolean;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  locale: Locale;
  isEn: boolean;
  elderMode: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: (origin?: TransitionOrigin) => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setElderMode: (elderMode: boolean) => void;
  toggleElderMode: () => void;
};

const Ctx = createContext<UiSettingsCtx | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function isValidThemeMode(v: unknown): v is ThemeMode {
  return v === 'light' || v === 'dark' || v === 'system';
}

function isValidLocale(v: unknown): v is Locale {
  return v === 'zh' || v === 'en';
}

function applyDomSettings(resolvedTheme: ResolvedTheme, locale: Locale, elderMode: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme;
  root.dataset.locale = locale;
  root.dataset.elder = elderMode ? 'true' : 'false';
  root.classList.toggle('dark', resolvedTheme === 'dark');
  root.style.colorScheme = resolvedTheme;
  root.lang = locale === 'en' ? 'en' : 'zh-Hans';
  if (document.title) {
    if (locale === 'en' && document.title.includes('2027 湖北专升本招考实录')) {
      document.title = document.title.replace('2027 湖北专升本招考实录', '2027 Hubei ZSB');
    } else if (locale === 'zh' && document.title.includes('2027 Hubei ZSB')) {
      document.title = document.title.replace('2027 Hubei ZSB', '2027 湖北专升本招考实录');
    }
  }
}

type DocWithViewTransition = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
    updateCallbackDone?: Promise<void>;
  };
};

export function UiSettingsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<UiSettings>(DEFAULT_UI_SETTINGS);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>('light');
  const userTouchedRef = useRef(false);

  useEffect(() => {
    setSystemTheme(getSystemTheme());
    try {
      const raw = window.localStorage.getItem(UI_STORAGE_KEY);
      if (raw && !userTouchedRef.current) {
        const parsed = JSON.parse(raw) as Partial<UiSettings>;
        setSettings({
          themeMode: isValidThemeMode(parsed.themeMode) ? parsed.themeMode : DEFAULT_UI_SETTINGS.themeMode,
          locale: isValidLocale(parsed.locale) ? parsed.locale : DEFAULT_UI_SETTINGS.locale,
          elderMode: parsed.elderMode === true,
        });
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
      }
      if (typeof mq.addListener === 'function') {
        mq.addListener(onChange);
        return () => mq.removeListener(onChange);
      }
    } catch {
      // 兼容旧版移动端 WebView
    }
  }, []);

  const resolvedTheme: ResolvedTheme =
    settings.themeMode === 'system' ? systemTheme : settings.themeMode;

  useEffect(() => {
    if (!ready) return;
    applyDomSettings(resolvedTheme, settings.locale, settings.elderMode);
    try {
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [ready, resolvedTheme, settings]);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    userTouchedRef.current = true;
    setSettings((prev) => ({ ...prev, themeMode }));
  }, []);

  /** 支持 View Transitions API 圆形揭幕扩散切肤；不支持或减弱动态偏好时自动降级。 */
  const toggleTheme = useCallback((origin?: TransitionOrigin) => {
    userTouchedRef.current = true;
    const doc = typeof document !== 'undefined' ? (document as DocWithViewTransition) : null;
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const commitNext = () => {
      setSettings((prev) => {
        const cur = prev.themeMode === 'system' ? getSystemTheme() : prev.themeMode;
        const next: ResolvedTheme = cur === 'dark' ? 'light' : 'dark';
        applyDomSettings(next, prev.locale, prev.elderMode);
        return { ...prev, themeMode: next };
      });
    };

    if (!doc?.startViewTransition || reduceMotion) {
      commitNext();
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const root = doc.documentElement;
    root.dataset.themeTransition = 'circle';

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(commitNext);
      });
      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${Math.ceil(maxRadius)}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {});
      transition.updateCallbackDone?.catch(() => {});
      transition.finished
        .catch(() => {})
        .finally(() => {
          delete root.dataset.themeTransition;
        });
    } catch {
      delete root.dataset.themeTransition;
      commitNext();
    }
  }, []);

  const setLocale = useCallback((locale: Locale) => {
    userTouchedRef.current = true;
    setSettings((prev) => ({ ...prev, locale }));
  }, []);

  const toggleLocale = useCallback(() => {
    userTouchedRef.current = true;
    setSettings((prev) => ({ ...prev, locale: prev.locale === 'zh' ? 'en' : 'zh' }));
  }, []);

  const setElderMode = useCallback((elderMode: boolean) => {
    userTouchedRef.current = true;
    setSettings((prev) => ({ ...prev, elderMode }));
  }, []);

  const toggleElderMode = useCallback(() => {
    userTouchedRef.current = true;
    setSettings((prev) => ({ ...prev, elderMode: !prev.elderMode }));
  }, []);

  const value = useMemo<UiSettingsCtx>(
    () => ({
      ready,
      themeMode: settings.themeMode,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      locale: settings.locale,
      isEn: settings.locale === 'en',
      elderMode: settings.elderMode,
      setThemeMode,
      toggleTheme,
      setLocale,
      toggleLocale,
      setElderMode,
      toggleElderMode,
    }),
    [
      ready,
      settings,
      resolvedTheme,
      setThemeMode,
      toggleTheme,
      setLocale,
      toggleLocale,
      setElderMode,
      toggleElderMode,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUiSettings(): UiSettingsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useUiSettings must be used inside UiSettingsProvider');
  return ctx;
}
