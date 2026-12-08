'use client';

// 全局 Ctrl/⌘+K 与移动端全站检索弹窗（基于 @base-ui/react/dialog）：
// 与页头实时搜索共用同一套多维度检索索引与极简结果列表。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Search, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  clearRecentSearches,
  getRecentSearches,
  loadGlobalSearchIndex,
  pushRecentSearch,
  runGlobalSearch,
  type GlobalSearchIndex,
  type SearchHit,
  type SearchScope,
} from '@/lib/zsb/global-search';
import { useZsbPrefs } from '@/lib/zsb/store';
import { SearchResultsPanel } from './search-results-panel';

const OPEN_CMD_EVENT = 'zsb:open-command-palette';

export function openCommandPalette(initialQuery?: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<string | undefined>(OPEN_CMD_EVENT, { detail: initialQuery }));
  }
}

export function CommandPaletteHost() {
  const router = useRouter();
  const { t, isEn, trSchool, trMajor, trJuniorMajor, trCity, trSchoolType } = useI18n();
  const { setPrefs } = useZsbPrefs();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [index, setIndex] = useState<GlobalSearchIndex | null>(null);
  const [indexLoading, setIndexLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const ensureLoaded = useCallback(() => {
    setRecent(getRecentSearches());
    if (index) return;
    setIndexLoading(true);
    loadGlobalSearchIndex()
      .then((idx) => setIndex(idx))
      .catch(() => {
        // 静默降级，用户仍可直接回车查可报
      })
      .finally(() => setIndexLoading(false));
  }, [index]);

  useEffect(() => {
    const onOpenEvent = (e: Event) => {
      const q = (e as CustomEvent<string | undefined>).detail;
      ensureLoaded();
      setQuery(typeof q === 'string' ? q : '');
      setScope('all');
      setActiveIdx(0);
      setOpen(true);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ensureLoaded();
        setScope('all');
        setActiveIdx(0);
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener(OPEN_CMD_EVENT, onOpenEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(OPEN_CMD_EVENT, onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [ensureLoaded]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const { hits, counts } = useMemo(
    () =>
      runGlobalSearch(index, query, scope, {
        isEn,
        trSchool,
        trMajor,
        trJuniorMajor,
        trCity,
        trSchoolType,
      }),
    [index, query, scope, isEn, trSchool, trMajor, trJuniorMajor, trCity, trSchoolType],
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [query, scope]);

  const navigate = (hit: SearchHit) => {
    setRecent(pushRecentSearch(query.trim() || hit.title));
    if (hit.juniorName) {
      setPrefs({ juniorMajor: hit.juniorName });
    }
    setOpen(false);
    router.push(hit.href);
  };

  const directEligible = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setRecent(pushRecentSearch(cleaned));
    setPrefs({ juniorMajor: cleaned });
    setOpen(false);
    router.push(`/eligible/?major=${encodeURIComponent(cleaned)}`);
  };

  return (
    <BaseDialog.Root open={open} onOpenChange={setOpen}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-[94] bg-[var(--c-navy-deep)]/40 backdrop-blur-[2px] dark:bg-black/60" />
        <BaseDialog.Viewport className="fixed inset-0 z-[96] flex items-start justify-center px-3 pt-[10vh] pb-6 sm:pt-[12vh]">
          <BaseDialog.Popup className="soft-reveal w-full max-w-[540px] overflow-hidden rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] shadow-[var(--shadow-popover)] outline-none">
            <BaseDialog.Title className="sr-only">{t('全站检索', 'Global Search')}</BaseDialog.Title>
            <div className="flex items-center gap-2.5 border-b border-[var(--c-border)] px-3.5 py-2.5">
              <Search size={16} strokeWidth={2} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setScope('all');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && hits.length > 0) {
                    e.preventDefault();
                    setActiveIdx((i) => (i + 1) % hits.length);
                  } else if (e.key === 'ArrowUp' && hits.length > 0) {
                    e.preventDefault();
                    setActiveIdx((i) => (i <= 0 ? hits.length - 1 : i - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const picked = hits[activeIdx] ?? hits[0];
                    if (picked) {
                      navigate(picked);
                    } else if (query.trim()) {
                      directEligible(query);
                    }
                  }
                }}
                placeholder={t(
                  '搜专科、高校、本科专业、考试科目或地市…',
                  'Search associate, university, major, exam subject, or city…',
                )}
                className="civic-input-field min-w-0 flex-1 bg-transparent text-sm text-[var(--c-fg)] outline-none placeholder:text-[var(--c-muted-fg)]"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t('清空搜索词', 'Clear query')}
                  onClick={() => setQuery('')}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                >
                  <X size={14} aria-hidden />
                </button>
              )}
              <button
                type="button"
                aria-label={t('关闭检索窗口', 'Close search')}
                onClick={() => setOpen(false)}
                className="hidden cursor-pointer rounded-sm border border-[var(--c-border)] bg-[var(--c-surface)] px-1.5 py-0.5 font-mono text-xs leading-none text-[var(--c-muted-fg)] hover:text-[var(--c-fg)] sm:inline-block"
              >
                ESC
              </button>
            </div>

            <SearchResultsPanel
              query={query}
              scope={scope}
              onScopeChange={setScope}
              hits={hits}
              counts={counts}
              activeIdx={activeIdx}
              onHoverIdx={setActiveIdx}
              onSelect={navigate}
              onApplyQuery={(next) => {
                setQuery(next);
                setScope('all');
                inputRef.current?.focus();
              }}
              onDirectEligible={directEligible}
              recent={recent}
              onClearRecent={() => {
                clearRecentSearches();
                setRecent([]);
              }}
              loading={indexLoading}
              footer={
                <div className="flex items-center justify-between border-t border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-1.5 text-xs text-[var(--c-muted-fg)]">
                  <span>{t('↑↓ 选择 · Enter 直达', '↑↓ Navigate · Enter Open')}</span>
                  <span className="tnum">{t('专科 / 高校 / 本科 / 科目 / 地市', 'Voc · Schools · Majors · Exams')}</span>
                </div>
              }
            />
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
