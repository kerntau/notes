'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AutoComplete, Button, Input, Segmented } from 'antd';
import { Search } from 'lucide-react';
import { loadMajors, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';

type SearchMode = 'eligible' | 'school' | 'major';
type JuniorHit = { name: string; meta: string };
type EntityHit = {
  id: string;
  name: string;
  sub: string;
  kind: 'school' | 'major';
  badge?: string | null;
  type?: string | null;
  category?: string | null;
};

const MODES: Record<SearchMode, { label: string; placeholder: string; btn: string }> = {
  eligible: {
    label: '查可报专业',
    placeholder: '输入专科专业，如：护理、计算机应用技术',
    btn: '查可报院校',
  },
  school: {
    label: '查招生院校',
    placeholder: '输入湖北本科高校，如：湖北师范大学',
    btn: '搜院校',
  },
  major: {
    label: '查本科专业',
    placeholder: '输入目标本科专业，如：护理学、财务管理',
    btn: '搜专业',
  },
};

const HOT_BY_MODE: Record<SearchMode, string[]> = {
  eligible: ['护理', '计算机应用技术', '信息安全技术应用', '学前教育', '大数据与会计'],
  school: ['湖北师范大学', '湖北文理学院', '湖北第二师范学院', '汉江师范学院', '武昌首义学院'],
  major: ['计算机科学与技术', '护理学', '会计学', '汉语言文学', '财务管理'],
};

export function HomeSearch() {
  const router = useRouter();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const [mode, setMode] = useState<SearchMode>('eligible');
  const [text, setText] = useState('');
  const [juniors, setJuniors] = useState<JuniorHit[]>([]);
  const [entities, setEntities] = useState<EntityHit[]>([]);
  const loadedRef = useRef(false);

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
            sub: [s.type, s.location, s.latestPlan ? `${s.lastYear}年 ${s.latestPlan}人` : null].filter(Boolean).join(' · '),
            kind: 'school' as const,
            badge: s.badge,
            type: s.type,
          })),
          ...majors.map((m) => ({
            id: m.id,
            name: m.name,
            sub: m.latestSchoolCount > 0 ? `2026年 ${m.latestSchoolCount} 校 · ${m.latestPlan?.toLocaleString('zh-CN') ?? '—'} 人` : `${m.schoolCount} 所院校`,
            kind: 'major' as const,
            category: m.majorCategory,
          })),
        ]);
        setJuniors(
          vocIdx.items.map((it) => ({
            name: it.name,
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
        .filter((n) => n.name.toLowerCase().includes(q) || n.meta.toLowerCase().includes(q))
        .slice(0, 6);
      if (jHits.length) {
        groups.push({
          label: '按专科专业查明确可报',
          options: jHits.map((item) => ({
            value: item.name,
            isJunior: true,
            label: (
              <div className="flex items-center justify-between gap-3 py-0.5">
                <span className="truncate font-medium text-[var(--c-fg)]">{item.name}</span>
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
        return e.name.toLowerCase().includes(q);
      })
      .slice(0, 6);

    if (eHits.length) {
      groups.push({
        label: mode === 'school' ? '直达招生院校主页' : mode === 'major' ? '直达本科专业档案' : '直达院校 / 本科专业档案',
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
                <span className="truncate font-medium text-[var(--c-fg)]">{e.name}</span>
              </span>
              <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">{e.sub}</span>
            </div>
          ),
        })),
      });
    }
    return groups;
  }, [text, mode, juniors, entities]);

  const current = MODES[mode];

  return (
    <div className="w-full max-w-[680px] space-y-2.5">
      <div className="w-full sm:inline-block sm:w-auto">
        <Segmented<SearchMode>
          block
          value={mode}
          onChange={(v) => { setMode(v); setText(''); ensureIndexLoaded(); }}
          options={[
            { value: 'eligible', label: MODES.eligible.label },
            { value: 'school', label: MODES.school.label },
            { value: 'major', label: MODES.major.label },
          ]}
        />
      </div>

      <form
        role="search"
        className="flex flex-col gap-1.5 rounded-lg bg-white p-1.5 shadow-lg sm:flex-row sm:items-center sm:gap-2"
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
            prefix={<Search size={16} strokeWidth={1.8} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder={current.placeholder}
            aria-label={current.placeholder}
          />
        </AutoComplete>
        <Button type="primary" size="large" htmlType="submit" className="w-full shrink-0 px-6 font-semibold sm:w-auto">
          {current.btn}
        </Button>
      </form>

      <div className="scroll-x-thin flex items-center gap-1.5 text-xs text-white/80 sm:flex-wrap sm:gap-2">
        <span className="shrink-0 text-white/75">热门：</span>
        {HOT_BY_MODE[mode].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => runHot(item)}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-white/95 transition-colors hover:border-[var(--c-banner-gold)]/50 hover:bg-white/15 hover:text-[var(--c-banner-gold)]"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
