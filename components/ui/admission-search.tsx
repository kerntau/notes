'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { X } from './icons';
import { useMediaQuery } from '@/lib/use-media-query';
import { SectionTabs } from './section-tabs';
import { loadSearchIndex, type SearchIndexData, type SearchIndexEntry } from '@/lib/zsb/data';
import { resolveSearchEntry, searchEntries } from '@/lib/zsb/search';
import { useZsbPrefs } from '@/lib/zsb/store';
import { withBase } from '@/lib/zsb/base-path';
import { TRACKS } from '@/lib/zsb/query';
import { MajorSearch, searchOption, type SearchOption } from './major-search';

type SearchMode = 'eligible' | 'school' | 'major';

const MODES: Record<SearchMode, { label: string; placeholder: string; btn: string }> = {
  eligible: {
    label: '查可报',
    placeholder: '输入专科专业名称、简称、拼音或代码',
    btn: '查询可报院校',
  },
  school: {
    label: '查院校',
    placeholder: '输入院校名称、简称、城市或拼音',
    btn: '搜院校',
  },
  major: {
    label: '查专业',
    placeholder: '输入本科专业、考试科目或专业代码',
    btn: '搜专业',
  },
};

const HOT_BY_MODE: Record<SearchMode, string[]> = {
  eligible: ['护理', '计算机应用技术', '学前教育', '大数据与会计', '电子商务'],
  school: ['湖北师范大学', '湖北文理学院', '湖北第二师范学院', '江汉大学', '武昌首义学院'],
  major: ['计算机科学与技术', '护理学', '会计学', '汉语言文学', '财务管理'],
};

const HISTORY_KEY = 'zsb:recent-searches';

type History = Partial<Record<SearchMode, string[]>>;

function getHistory(): History {
  try {
    const raw = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '{}');
    const result: History = {};
    for (const key of Object.keys(MODES) as SearchMode[]) {
      if (Array.isArray(raw?.[key])) result[key] = raw[key].filter((term: unknown) => typeof term === 'string' && term.length <= 60).slice(0, 4);
    }
    return result;
  } catch {
    return {};
  }
}

const tabs = (Object.keys(MODES) as SearchMode[]).map((key) => ({ key, label: MODES[key].label }));

/** 主页沿用上次的专科专业，站内检索和失效链接页从空查询开始。 */
export function AdmissionSearch({ home = false, onNavigate }: { home?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const navigate = (path: string) => {
    onNavigate?.();
    router.push(path);
  };
  const [recent, setRecent] = useState<History>({});
  useEffect(() => { setRecent(getHistory()); }, []);

  function saveHistory(kind: SearchMode, value?: string) {
    const saved = getHistory();
    const list = saved[kind] ?? [];
    saved[kind] = value ? [value, ...list.filter((name) => name !== value)].slice(0, 4) : [];
    setRecent(saved);
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(saved));
    } catch {
      // 禁用会话存储时，只更新当前界面。
    }
  }

  const [mode, setMode] = useState<SearchMode>('eligible');
  const [drafts, setDrafts] = useState<Partial<Record<SearchMode, string>>>({});
  const changeDraft = (value: string) => setDrafts((prev) => ({ ...prev, [mode]: value }));
  const index = useRef<SearchIndexData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  // 聚焦时预加载，首次输入与预加载复用同一份缓存请求。
  const ensureIndexLoaded = useCallback(async () => {
    if (index.current) return index.current;
    try {
      index.current = await loadSearchIndex();
      setLoadFailed(false);
      return index.current;
    } catch {
      setLoadFailed(true);
      return null;
    }
  }, []);

  const search = useCallback(async (q: string) => {
    const data = await ensureIndexLoaded();
    if (!data) return [];
    const options: SearchOption[] = [];
    if (mode === 'eligible') {
      for (const hit of searchEntries(data.juniors, q, 6)) {
        options.push(searchOption(hit, '按专科专业查可报'));
      }
    }
    const pool = mode === 'school' ? data.schools : mode === 'major' ? data.majors : [...data.schools, ...data.majors];
    const group = mode === 'school' ? '直达招生院校档案' : mode === 'major' ? '直达本科专业档案' : '直达院校 / 本科专业档案';
    for (const hit of searchEntries(pool, q, mode === 'eligible' ? 5 : 8)) {
      options.push(searchOption(hit, group));
    }
    return options;
  }, [mode, ensureIndexLoaded]);

  function visit(entry: SearchIndexEntry, course?: string) {
    if (entry.kind === 'junior') return goEligible(entry.name, true);
    saveHistory(entry.kind, entry.name);
    const search = course ? '?course=' + encodeURIComponent(course) + '&track=all' : '';
    navigate(`/${entry.kind === 'school' ? 'schools' : 'majors'}/${entry.id}/` + search);
  }

  function goEligible(term: string, recognized = false) {
    const cleaned = term.trim();
    if (cleaned.length < 2) {
      navigate('/eligible/#major-search');
      return;
    }
    if (recognized) saveHistory('eligible', cleaned);
    const scope = cleaned === prefs.juniorMajor ? prefs.scope : 'matched';
    setPrefs({ juniorMajor: cleaned, scope });
    const q = new URLSearchParams();
    if (cleaned) q.set('major', cleaned);
    q.set('track', prefs.track || 'regular');
    q.set('year', String(prefs.year));
    q.set('tab', scope);
    navigate(`/eligible/?${q.toString()}`);
  }

  async function submit(value: string) {
    const q = value.trim();
    if (!q) {
      navigate(mode === 'school' ? '/schools/' : mode === 'major' ? '/majors/' : '/eligible/#major-search');
      return;
    }
    const data = await ensureIndexLoaded();
    const course = mode !== 'school' && data?.majors.find((entry) => entry.isActive && entry.courses?.includes(q));
    function visitCourse() {
      saveHistory('major', q);
      navigate('/majors/?course=' + encodeURIComponent(q));
    }
    if (mode === 'eligible') {
      const junior = data && resolveSearchEntry(data.juniors, q);
      const school = !junior && data && resolveSearchEntry(data.schools, q);
      if (school) visit(school);
      else {
        const major = !junior && data && resolveSearchEntry(data.majors, q);
        if (major) visit(major);
        else if (!junior && course) visitCourse();
        else goEligible(junior?.name ?? q, !!junior);
      }
      return;
    }
    const path = mode === 'school' ? 'schools' : 'majors';
    const target = data && resolveSearchEntry(data[path], q);
    if (target) visit(target);
    else if (course) visitCourse();
    else navigate(`/${path}/?q=${encodeURIComponent(q)}`);
  }

  const narrow = useMediaQuery('(max-width: 850px)');
  const current = MODES[mode];
  const hasRecent = Boolean(recent[mode]?.length);
  const hints = { eligible: '输入专科专业或拼音', school: '输入院校名称或城市', major: '输入本科专业或科目' };
  const storedChoice = mode === 'eligible' && ready && (prefs.year !== 2026 || prefs.track !== 'regular');
  const value = drafts[mode] ?? (mode === 'eligible' && ready && home ? prefs.juniorMajor : '');

  return (
    <div className={home ? 'home-search' : 'site-search'}>
      <SectionTabs
        ariaLabel="搜索范围"
        activeKey={mode}
        items={tabs}
        onChange={(next) => {
          setMode(next);
          void ensureIndexLoaded();
        }}
        panelClassName={home ? 'pt-2' : 'pt-3'}
      >
        <MajorSearch
          key={mode}
          fallback={mode === 'eligible' ? { action: withBase('/eligible/'), name: 'major' } : undefined}
          value={value}
          label={current.label}
          isLabelHidden
          placeholder={narrow ? hints[mode] : current.placeholder}
          submitLabel={narrow ? '查询' : current.btn}
          search={search}
          onFocus={ensureIndexLoaded}
          onClear={() => changeDraft('')}
          onDraftChange={changeDraft}
          onSubmit={submit}
          onSelect={({ hit, label }) => {
            const item = hit?.item;
            if (item) visit(item, hit?.matchKind === 'course' ? hit.matchedTerm : undefined);
            else goEligible(label);
          }}
          className={home ? 'home-search-bar' : 'flex min-w-0 items-center gap-2'}
        />
        {storedChoice && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 text-caption text-secondary-foreground">
            <span>沿用 {prefs.year} 年 · {TRACKS.find((option) => option.value === prefs.track)?.label}</span>
            <button type="button" className="min-h-11 font-medium text-primary"
              onClick={() => setPrefs({ year: 2026, track: 'regular' })}>改为 2026 年普通考生</button>
          </div>
        )}
        {loadFailed && <p role="status" className="mt-2 text-sm text-[var(--c-warn-fg)]">搜索建议暂时无法加载，仍可输入完整名称查询。</p>}
        <div className={home ? 'home-hot' : 'mt-4 flex flex-wrap items-center gap-2'}>
          <span className="shrink-0 text-caption text-muted-foreground">{hasRecent ? '最近' : '常查'}</span>
          <div className={home ? 'home-terms' : 'contents'} data-recent={hasRecent || undefined} data-mode={mode}>
            {(hasRecent ? recent[mode]! : HOT_BY_MODE[mode]).map((item) => (
              <Button key={item} className="shrink-0" onClick={() => mode === 'eligible' ? goEligible(item, true) : submit(item)}
                variant={home ? 'ghost' : 'secondary'} size="sm">
                {item}
              </Button>
            ))}
          </div>
          {hasRecent && (
            <Button variant="ghost" size="icon" aria-label="清除当前分类的最近查询" onClick={() => saveHistory(mode)}>
              <X size={15} />
            </Button>
          )}
        </div>
      </SectionTabs>
    </div>
  );
}
