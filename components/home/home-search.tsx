'use client';

// 首页「按专科专业一键查可报」政务快捷工作台：
// 复用真实专科/高校/本科专业模糊检索索引、考生类别偏好与高频直达标签。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { loadMajors, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import { TRACKS, type Track } from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { AutoComplete } from '@/components/ui/autocomplete';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { Segmented } from '@/components/ui/segmented';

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

export function HomeSearch({ vocCount = 811, latestYear = 2026 }: { vocCount?: number; latestYear?: number }) {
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
        label: t('查可报专业', 'Eligibility'),
        placeholder: t('输入专科专业名称、代码或首字母，如：护理、jsj', 'Enter associate major, code, or pinyin, e.g., 护理, jsj'),
        btn: t('立即查询', 'Search'),
      },
      school: {
        label: t('查招生院校', 'Schools'),
        placeholder: t('输入高校名称或简拼，如：湖北师范大学、hbsf', 'Enter university or pinyin, e.g., Hubei Normal, hbsf'),
        btn: t('搜院校', 'Find School'),
      },
      major: {
        label: t('查本科专业', 'Majors'),
        placeholder: t('输入本科专业或简拼，如：护理学、cwgl', 'Enter bachelor major or pinyin, e.g., Nursing, cwgl'),
        btn: t('搜专业', 'Find Major'),
      },
    }),
    [t],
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
          tag: isEn ? 'Associate' : '专科查可报',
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
        tag: e.kind === 'school' ? (isEn ? 'School' : '院校') : (isEn ? 'Major' : '本科专业'),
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
    <div className="civic-card flex flex-1 flex-col">
      <div className="civic-panel-head">
        <h2 className="text-base font-bold text-[var(--c-fg)]">
          {t('按专科专业一键查可报', 'Associate Major Eligibility Workbench')}
        </h2>
        <Link
          href="/eligible"
          className="tnum inline-flex items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:underline"
        >
          <span>{t(`${vocCount} 个教育部高职目录`, `${vocCount} MOE Voc Catalog`)}</span>
          <ChevronRight size={13} aria-hidden />
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented<SearchMode>
              size="small"
              value={mode}
              onChange={(v) => { setMode(v); setText(''); ensureIndexLoaded(); }}
              mobileBlock
              ariaLabel={t('检索维度切换', 'Search mode')}
              options={[
                { value: 'eligible', label: modes.eligible.label },
                { value: 'school', label: modes.school.label },
                { value: 'major', label: modes.major.label },
              ]}
            />
            <span className="tnum hidden text-xs text-[var(--c-muted-fg)] sm:inline">
              {t(`参考基准：${latestYear} 招考简章`, `Baseline: ${latestYear} Charters`)}
            </span>
          </div>

          <form
            role="search"
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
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
              className="w-full sm:flex-1"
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
                      <span className="rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-accent)]">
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
              className="w-full shrink-0 px-5 font-semibold sm:w-auto"
            >
              {current.btn}
            </Button>
          </form>

          {mode === 'eligible' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="hidden shrink-0 text-xs font-medium text-[var(--c-muted-fg)] sm:inline">
                  {t('考生类别：', 'Track:')}
                </span>
                <Segmented<Track>
                  size="small"
                  value={track}
                  onChange={(next) => setPrefs({ track: next })}
                  mobileBlock
                  ariaLabel={t('考生类别', 'Candidate track')}
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
              <Link
                href="/analysis"
                className="hidden text-xs font-medium text-[var(--c-accent)] hover:underline sm:inline"
              >
                {t('进入同考科目择校诊断 ›', 'Strategy Analysis ›')}
              </Link>
            </div>
          )}

          <div className="scroll-x-thin -mx-1 flex flex-nowrap items-center gap-1.5 px-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <span className="shrink-0 text-xs font-medium text-[var(--c-muted-fg)]">{t('常用：', 'Quick:')}</span>
            {HOT_BY_MODE[mode].map((item) => {
              const isSelected = mode === 'eligible' && text.trim() === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => runHot(item)}
                  className={cn(
                    'inline-flex min-h-[28px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border px-2.5 py-0.5 text-xs font-medium transition-colors',
                    isSelected
                      ? 'border-[var(--c-navy)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-navy)] dark:border-[var(--c-accent)] dark:text-[var(--c-accent)]'
                      : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-navy)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-navy)] dark:hover:border-[var(--c-accent)] dark:hover:text-[var(--c-accent)]',
                  )}
                >
                  {mode === 'school' ? trSchool(item) : mode === 'major' ? trMajor(item) : trJuniorMajor(item)}
                </button>
              );
            })}
          </div>
        </div>

        {/* 底部实时口径与直达引导条（干净细框，无粗彩条、无孤字折行） */}
        <div className="tnum flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-xs sm:flex-nowrap">
          <span className="min-w-0 text-pretty text-[var(--c-fg-sub)]">
            {text.trim() && mode === 'eligible'
              ? t(
                  `已选「${text.trim()}」，区分明确可报、大类覆盖与不限专业计划。`,
                  `Selected "${trJuniorMajor(text.trim())}" — matches direct, category & open plans.`,
                )
              : t(
                  '区分明确可报、大类覆盖与不限专业，附历年报录比与教材。',
                  'Separates Direct, Category & Open-Major plans with ratios and textbooks.',
                )}
          </span>
          <Link
            href={text.trim() && mode === 'eligible' ? `/eligible/?major=${encodeURIComponent(text.trim())}` : '/eligible'}
            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold text-[var(--c-accent)] hover:underline"
          >
            <span>{t('查看完整清单', 'Open Full List')}</span>
            <ChevronRight size={13} aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
