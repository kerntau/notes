'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AutoComplete, Button, Input, Segmented } from 'antd';
import { Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { loadMajors, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { scoreFuzzyMatch } from '@/lib/zsb/fuzzy-match';
import { useZsbPrefs } from '@/lib/zsb/store';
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

  const options = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (!q) return [];
    const groups: { label: string; options: { value: string; label: React.ReactNode; route?: string; isJunior?: boolean }[] }[] = [];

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
      if (jHits.length) {
        groups.push({
          label: isEn ? 'Match by Associate Major' : '按专科专业查明确可报',
          options: jHits.map((item) => ({
            value: item.name,
            isJunior: true,
            label: (
              <div className="flex items-center justify-between gap-3 py-0.5">
                <span className="truncate font-medium text-[var(--c-fg)]">{trJuniorMajor(item.name)}</span>
                <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">{item.meta}</span>
              </div>
            ),
          })),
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

    if (eHits.length) {
      groups.push({
        label:
          mode === 'school'
            ? (isEn ? 'University Profiles' : '直达招生院校主页')
            : mode === 'major'
              ? (isEn ? 'Bachelor Major Profiles' : '直达本科专业档案')
              : (isEn ? 'Schools & Majors' : '直达院校 / 本科专业档案'),
        options: eHits.map((e) => ({
          value: `${e.kind}:${e.id}`,
          route: e.kind === 'school' ? `/schools/${e.id}` : `/majors/${e.id}`,
          label: (
            <div className="flex items-center justify-between gap-3 py-0.5">
              <span className="inline-flex min-w-0 items-center gap-2">
                {e.kind === 'school' ? (
                  <SchoolEmblem schoolId={e.id} badge={e.badge} name={e.name} type={e.type} size="xs" />
                ) : (
                  <MajorCategoryBadge name={e.name} category={e.category} size="xs" />
                )}
                <span className="truncate font-medium text-[var(--c-fg)]">
                  {e.kind === 'school' ? trSchool(e.name) : trMajor(e.name)}
                </span>
              </span>
              <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">
                {isEn && e.kind === 'school'
                  ? [trSchoolType(e.type), e.sub.includes('·') ? trCity(e.sub.split('·')[1]?.trim()) : null].filter(Boolean).join(' · ')
                  : e.sub}
              </span>
            </div>
          ),
        })),
      });
    }
    return groups;
  }, [text, mode, juniors, entities, isEn, trJuniorMajor, trSchool, trMajor, trSchoolType, trCity]);

  const current = modes[mode];

  return (
    <div className="min-w-0 w-full max-w-[660px] space-y-2.5">
      <div className="w-full sm:inline-block sm:w-auto">
        <Segmented<SearchMode>
          value={mode}
          onChange={(v) => { setMode(v); setText(''); ensureIndexLoaded(); }}
          className="zsb-seg-mobile-block"
          options={[
            { value: 'eligible', label: modes.eligible.label },
            { value: 'school', label: modes.school.label },
            { value: 'major', label: modes.major.label },
          ]}
        />
      </div>

      <form
        role="search"
        className="flex flex-col gap-2 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] p-1.5 transition-colors focus-within:border-[var(--c-accent)] sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <AutoComplete
          value={text}
          options={options}
          onFocus={ensureIndexLoaded}
          onChange={(v) => { ensureIndexLoaded(); setText(v); }}
          onSelect={(val, opt) => {
            const o = opt as { route?: string; isJunior?: boolean };
            if (o.route) {
              router.push(o.route);
              return;
            }
            if (o.isJunior) {
              goEligible(String(val));
              return;
            }
            submit(String(val));
          }}
          className="w-full sm:flex-1"
          popupMatchSelectWidth
        >
          <Input
            size="large"
            variant="borderless"
            allowClear
            prefix={<Search size={16} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder={current.placeholder}
            aria-label={current.placeholder}
          />
        </AutoComplete>
        <Button type="primary" size="large" htmlType="submit" className="min-h-[44px] w-full shrink-0 px-6 font-semibold sm:min-h-[40px] sm:w-auto">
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
            className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
          >
            {mode === 'school' ? trSchool(item) : mode === 'major' ? trMajor(item) : trJuniorMajor(item)}
          </button>
        ))}
      </div>
    </div>
  );
}
