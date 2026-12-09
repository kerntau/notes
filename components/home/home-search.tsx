'use client';

// 首页唯一主查询工作台：
// 去掉冗余面板头与底部灰框，聚焦“选维度 → 输专科/院校/专业 → 立即查询”主路径。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { loadMajors, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import { TRACKS, type Track } from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { AutoComplete } from '@/components/ui/autocomplete';
import { ActionLink } from '@/components/ui/action-link';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';

type SearchMode = 'eligible' | 'school' | 'major';
type JuniorHit = { name: string; meta: string; py?: string; pyInit?: string; aliases?: string[] };
type EntityHit = {
  id: string;
  name: string;
  sub: string;
  kind: 'school' | 'major';
  py?: string;
  pyInit?: string;
  aliases?: string[];
  badge?: string | null;
  type?: string | null;
  category?: string | null;
};

type SuggestItem = {
  value: string;
  displayValue: string;
  tag: string;
  sub?: string;
  route?: string;
  isJunior?: boolean;
  entity?: EntityHit;
};

const HOT_BY_MODE: Record<SearchMode, string[]> = {
  eligible: ['计算机应用技术', '护理', '大数据与会计', '学前教育', '机电一体化技术'],
  school: ['湖北师范大学', '湖北文理学院', '湖北第二师范学院', '汉江师范学院', '武昌首义学院'],
  major: ['计算机科学与技术', '护理学', '会计学', '汉语言文学', '财务管理'],
};

export function HomeSearch({ vocCount = 811 }: { vocCount?: number; latestYear?: number }) {
  const router = useRouter();
  const { t, isEn, trTrack, trSchool, trMajor, trJuniorMajor, trSchoolType, trCity } = useI18n();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const [mode, setMode] = useState<SearchMode>('eligible');
  const [text, setText] = useState('');
  const [juniors, setJuniors] = useState<JuniorHit[]>([]);
  const [entities, setEntities] = useState<EntityHit[]>([]);
  const loadedRef = useRef(false);

  const track: Track = prefs.track || 'regular';

  const modes: Record<SearchMode, { label: string; placeholder: string; btn: string }> = useMemo(
    () => ({
      eligible: {
        label: t('按专科查可报', 'By Associate Major'),
        placeholder: t(`输入专科专业、代码或简拼（覆盖 ${vocCount} 个目录，如 jsj）`, `Associate major, code, or pinyin (${vocCount} catalog)`),
        btn: t('查可报', 'Check'),
      },
      school: {
        label: t('查招生院校', 'Universities'),
        placeholder: t('输入高校名称或简拼（如 hbsf）', 'University name or pinyin (hbsf)'),
        btn: t('搜院校', 'Search'),
      },
      major: {
        label: t('查本科专业', 'Bachelor Majors'),
        placeholder: t('输入本科专业或简拼（如 cwgl）', 'Bachelor major or pinyin (cwgl)'),
        btn: t('搜专业', 'Search'),
      },
    }),
    [t, vocCount],
  );

  useEffect(() => {
    if (ready && prefs.juniorMajor && mode === 'eligible' && !text) {
      setText(prefs.juniorMajor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /** 仅在用户聚焦或输入时按需载入轻量索引，首屏零多余网络请求。 */
  const ensureIndexLoaded = useCallback(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    Promise.all([loadSchools(), loadMajors(), loadVocationalIndex()])
      .then(([schools, majors, vocIdx]) => {
        setEntities([
          ...schools.map((s) => ({
            id: s.id,
            name: s.name,
            py: s.py,
            pyInit: s.pyInit,
            aliases: s.aliases,
            sub: [s.type, s.location, s.latestPlan ? `${s.lastYear}年 ${s.latestPlan}人` : null].filter(Boolean).join(' · '),
            kind: 'school' as const,
            badge: s.badge,
            type: s.type,
          })),
          ...majors.map((m) => ({
            id: m.id,
            name: m.name,
            py: m.py,
            pyInit: m.pyInit,
            sub: m.latestSchoolCount > 0 ? `2026年 ${m.latestSchoolCount} 校 · ${m.latestPlan?.toLocaleString('zh-CN') ?? '—'} 人` : `${m.schoolCount} 所院校`,
            kind: 'major' as const,
            category: m.majorCategory,
          })),
        ]);
        setJuniors(
          vocIdx.items.map((it) => ({
            name: it.name,
            py: it.py,
            pyInit: it.pyInit,
            aliases: it.aliases,
            meta: `${it.code} · ${it.majorClass}${it.aliases?.length ? ` · 含${it.aliases[0]}` : ''}`,
          })),
        );
      })
      .catch(() => {
        loadedRef.current = false;
      });
  }, []);

  function goEligible(term: string) {
    const cleaned = term.trim();
    setPrefs({ juniorMajor: cleaned });
    const q = new URLSearchParams();
    if (cleaned) q.set('major', cleaned);
    if (track && track !== 'regular') q.set('track', track);
    router.push(`/eligible/${q.toString() ? `?${q.toString()}` : ''}`);
  }

  function runHot(item: string) {
    if (mode === 'eligible') {
      goEligible(item);
      return;
    }
    const target = entities.find((e) => e.kind === mode && e.name === item);
    if (target) {
      router.push(mode === 'school' ? `/schools/${target.id}` : `/majors/${target.id}`);
      return;
    }
    router.push(mode === 'school' ? `/schools/?q=${encodeURIComponent(item)}` : `/majors/?q=${encodeURIComponent(item)}`);
  }

  function submit(value?: string) {
    const q = (value ?? text).trim();
    if (mode === 'school') {
      const exact = entities.find((e) => e.kind === 'school' && e.name === q);
      if (exact) { router.push(`/schools/${exact.id}`); return; }
      router.push(q ? `/schools/?q=${encodeURIComponent(q)}` : '/schools/');
      return;
    }
    if (mode === 'major') {
      const exact = entities.find((e) => e.kind === 'major' && e.name === q);
      if (exact) { router.push(`/majors/${exact.id}`); return; }
      router.push(q ? `/majors/?q=${encodeURIComponent(q)}` : '/majors/');
      return;
    }
    if (!q) { router.push('/eligible/'); return; }
    const exactSchool = entities.find((e) => e.kind === 'school' && e.name === q);
    if (exactSchool) { router.push(`/schools/${exactSchool.id}`); return; }
    goEligible(q);
  }

  const suggestions: SuggestItem[] = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (!q) return [];
    const list: SuggestItem[] = [];

    if (mode === 'eligible') {
      const jHits = juniors
        .map((n) => ({
          item: n,
          score: scoreFuzzyMatch(q, n.name, [trJuniorMajor(n.name), n.meta, ...(n.aliases ?? [])], n),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((x) => x.item);

      for (const item of jHits) {
        list.push({
          value: item.name,
          displayValue: trJuniorMajor(item.name),
          tag: isEn ? 'Associate' : '专科',
          sub: item.meta,
          isJunior: true,
        });
      }
    }

    const eHits = entities
      .filter((e) => {
        if (mode === 'school' && e.kind !== 'school') return false;
        if (mode === 'major' && e.kind !== 'major') return false;
        return true;
      })
      .map((e) => {
        const displayName = e.kind === 'school' ? trSchool(e.name) : trMajor(e.name);
        return {
          item: e,
          score: scoreFuzzyMatch(q, e.name, [displayName, ...(e.aliases ?? []), e.sub], e),
        };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.item);

    for (const e of eHits) {
      list.push({
        value: `${e.kind}:${e.id}`,
        displayValue: e.kind === 'school' ? trSchool(e.name) : trMajor(e.name),
        tag: e.kind === 'school' ? (isEn ? 'School' : '院校') : (isEn ? 'Major' : '本科'),
        sub:
          isEn && e.kind === 'school'
            ? [trSchoolType(e.type), e.sub.includes('·') ? trCity(e.sub.split('·')[1]?.trim()) : null].filter(Boolean).join(' · ')
            : e.sub,
        route: e.kind === 'school' ? `/schools/${e.id}` : `/majors/${e.id}`,
        entity: e,
      });
    }

    return list;
  }, [text, mode, juniors, entities, isEn, trJuniorMajor, trSchool, trMajor, trSchoolType, trCity]);

  const current = modes[mode];

  return (
    <div className="civic-card p-4 sm:p-5">
      {/* 顶部极简维度切页 + 考生类别轻切换（移动端上下清晰分层，防止 Tab 底线穿模） */}
      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-[var(--c-border)] sm:pb-2.5">
        <div
          role="tablist"
          aria-label={t('检索维度切换', 'Search mode')}
          className="flex items-center gap-4 border-b border-[var(--c-border)] pb-2 sm:border-b-0 sm:pb-0"
        >
          {(['eligible', 'school', 'major'] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(m);
                  setText('');
                  ensureIndexLoaded();
                }}
                className={cn(
                  'relative -mb-[9px] cursor-pointer whitespace-nowrap pb-2 text-sm transition-colors sm:-mb-[11px] sm:pb-2.5',
                  active
                    ? 'font-semibold text-[var(--c-fg)]'
                    : 'font-medium text-[var(--c-muted-fg)] hover:text-[var(--c-fg)]',
                )}
              >
                {modes[m].label}
                {active && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--c-navy)] dark:bg-[var(--c-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {mode === 'eligible' && (
          <div
            role="radiogroup"
            aria-label={t('考生类别', 'Candidate track')}
            className="scroll-x-thin flex items-center gap-1"
          >
            {TRACKS.map((tr) => {
              const active = track === tr.value;
              return (
                <button
                  key={tr.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPrefs({ track: tr.value })}
                  className={cn(
                    'min-h-[32px] shrink-0 cursor-pointer whitespace-nowrap rounded-sm px-2.5 py-1 text-xs transition-colors sm:min-h-[28px] sm:px-2 sm:py-0.5',
                    active
                      ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                      : 'text-[var(--c-muted-fg)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {isEn ? trTrack(tr.value) : tr.short}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 主检索输入表单 */}
      <form
        role="search"
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <AutoComplete<SuggestItem>
          data={suggestions}
          value={text}
          size="large"
          showClear
          prefix={<Search size={16} strokeWidth={1.85} aria-hidden />}
          placeholder={current.placeholder}
          ariaLabel={current.placeholder}
          className="min-w-0 flex-1"
          onFocus={ensureIndexLoaded}
          onChange={(v) => {
            ensureIndexLoaded();
            setText(v);
          }}
          onSelect={(o) => {
            if (o.route) {
              router.push(o.route);
              return;
            }
            if (o.isJunior) {
              goEligible(o.value);
              return;
            }
            submit(o.value);
          }}
          renderItem={(item) => {
            const e = item.entity;
            return (
              <div className="flex w-full items-center justify-between gap-3 py-0.5">
                <span className="inline-flex min-w-0 items-center gap-2">
                  {e ? (
                    e.kind === 'school' ? (
                      <SchoolEmblem schoolId={e.id} badge={e.badge} name={e.name} type={e.type} size="xs" />
                    ) : (
                      <MajorCategoryBadge name={e.name} category={e.category} size="xs" />
                    )
                  ) : null}
                  <span className="truncate font-medium text-[var(--c-fg)]">{item.displayValue}</span>
                </span>
                <span className="tnum hidden shrink-0 items-center gap-2 text-xs text-[var(--c-muted-fg)] sm:inline-flex">
                  {item.sub && <span className="max-w-[200px] truncate">{item.sub}</span>}
                  <span className="rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-fg-sub)]">
                    {item.tag}
                  </span>
                </span>
              </div>
            );
          }}
        />
        <Button
          variant="navy"
          size="large"
          htmlType="submit"
          className="shrink-0 px-4 font-semibold sm:px-6"
        >
          {current.btn}
        </Button>
      </form>

      {/* 底部极轻常用直达行（移动端自然换行，不裁切热门专业且保留择校诊断入口） */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="shrink-0 text-[var(--c-muted-fg)]">{t('常用：', 'Popular:')}</span>
          {HOT_BY_MODE[mode].map((item) => {
            const isSelected = mode === 'eligible' && text.trim() === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => runHot(item)}
                className={cn(
                  'shrink-0 cursor-pointer whitespace-nowrap transition-colors',
                  isSelected
                    ? 'font-semibold text-[var(--c-accent)]'
                    : 'text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]',
                )}
              >
                {mode === 'school' ? trSchool(item) : mode === 'major' ? trMajor(item) : trJuniorMajor(item)}
              </button>
            );
          })}
        </div>

        <ActionLink
          href={text.trim() && mode === 'eligible' ? `/analysis/?major=${encodeURIComponent(text.trim())}` : '/analysis'}
          className="shrink-0 text-xs"
        >
          {t('同考科目择校诊断', 'Strategy Analysis')}
        </ActionLink>
      </div>
    </div>
  );
}
