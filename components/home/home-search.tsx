'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AutoComplete, Button } from '@douyinfe/semi-ui';
import { Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { loadMajors, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import { useZsbPrefs } from '@/lib/zsb/store';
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
  eligible: ['护理', '计算机应用技术', '信息安全技术应用', '学前教育', '大数据与会计'],
  school: ['湖北师范大学', '湖北文理学院', '湖北第二师范学院', '汉江师范学院', '武昌首义学院'],
  major: ['计算机科学与技术', '护理学', '会计学', '汉语言文学', '财务管理'],
};

export function HomeSearch() {
  const router = useRouter();
  const { t, isEn, trSchool, trMajor, trJuniorMajor, trSchoolType, trCity } = useI18n();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const [mode, setMode] = useState<SearchMode>('eligible');
  const [text, setText] = useState('');
  const [juniors, setJuniors] = useState<JuniorHit[]>([]);
  const [entities, setEntities] = useState<EntityHit[]>([]);
  const loadedRef = useRef(false);

  const modes: Record<SearchMode, { label: string; placeholder: string; btn: string }> = useMemo(
    () => ({
      eligible: {
        label: t('查可报专业', 'Eligibility'),
        placeholder: t('输入专科专业或首字母，如：护理、jsj', 'Enter associate major, e.g., Nursing, 护理, jsj'),
        btn: t('查可报院校', 'Check Schools'),
      },
      school: {
        label: t('查招生院校', 'Schools'),
        placeholder: t('输入高校名或简拼，如：湖北师范大学、hbsf', 'Enter university, e.g., Hubei Normal, hbsf'),
        btn: t('搜院校', 'Find School'),
      },
      major: {
        label: t('查本科专业', 'Majors'),
        placeholder: t('输入本科专业或简拼，如：护理学、cwgl', 'Enter bachelor major, e.g., Nursing, cwgl'),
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

  /** 仅在用户聚焦或输入时按需载入轻量索引（不加载 1.3MB 计划明细），首屏零多余网络请求。 */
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
    q.set('track', prefs.track || 'regular');
    router.push(`/eligible/?${q.toString()}`);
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
    <div className="min-w-0 w-full max-w-[660px] space-y-3">
      <div className="w-full sm:inline-block sm:w-auto">
        <Segmented<SearchMode>
          value={mode}
          onChange={(v) => { setMode(v); setText(''); ensureIndexLoaded(); }}
          mobileBlock
          options={[
            { value: 'eligible', label: modes.eligible.label },
            { value: 'school', label: modes.school.label },
            { value: 'major', label: modes.major.label },
          ]}
        />
      </div>

      <form
        role="search"
        className="flex flex-col gap-2 rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] p-1.5 shadow-[var(--shadow-card)] transition-colors focus-within:border-[var(--c-accent)] sm:flex-row sm:items-center"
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
          prefix={<Search size={16} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
          placeholder={current.placeholder}
          aria-label={current.placeholder}
          className="w-full sm:flex-1"
          style={{ width: '100%' }}
          onFocus={ensureIndexLoaded}
          onChange={(v) => {
            ensureIndexLoaded();
            setText(typeof v === 'string' ? v : String(v ?? ''));
          }}
          onSelectWithObject
          onSelect={(opt) => {
            const o = opt as SuggestItem;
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
          renderSelectedItem={(opt) => (opt as SuggestItem).displayValue ?? (opt as SuggestItem).value}
          renderItem={(opt) => {
            const item = opt as SuggestItem;
            const e = item.entity;
            return (
              <div className="flex w-full items-center justify-between gap-3 py-1">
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
                  {item.sub && <span className="max-w-[220px] truncate">{item.sub}</span>}
                  <span className="rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                    {item.tag}
                  </span>
                </span>
              </div>
            );
          }}
        />
        <Button
          theme="solid"
          type="primary"
          size="large"
          htmlType="submit"
          className="min-h-[42px] w-full shrink-0 px-6 font-semibold sm:w-auto"
        >
          {current.btn}
        </Button>
      </form>

      <div className="scroll-x-thin -mx-1 flex flex-nowrap items-center gap-1.5 px-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <span className="shrink-0 text-xs font-medium text-[var(--c-muted-fg)]">{t('常用：', 'Popular:')}</span>
        {HOT_BY_MODE[mode].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => runHot(item)}
            className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full bg-[var(--c-surface)] px-3 py-0.5 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
          >
            {mode === 'school' ? trSchool(item) : mode === 'major' ? trMajor(item) : trJuniorMajor(item)}
          </button>
        ))}
      </div>
    </div>
  );
}
