'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input } from '@heroui/react';
import { ArrowUpRight, FileCheck2, Search } from 'lucide-react';
import { loadMajors, loadPlans, loadSchools, loadVocationalIndex } from '@/lib/zsb/data';
import { extractJuniorMajors } from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';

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

const HOT = ['护理', '计算机应用技术', '信息安全技术应用', '学前教育', '大数据与会计', '电子商务'];

export function HomeSearch() {
  const router = useRouter();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [juniors, setJuniors] = useState<JuniorHit[]>([]);
  const [entities, setEntities] = useState<EntityHit[]>([]);

  useEffect(() => {
    if (ready && prefs.juniorMajor) setText(prefs.juniorMajor);
  }, [ready, prefs.juniorMajor]);

  useEffect(() => {
    let alive = true;
    Promise.all([loadSchools(), loadMajors(), loadPlans([2026]), loadVocationalIndex()])
      .then(([schools, majors, plans2026, vocIdx]) => {
        if (!alive) return;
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
        const seen = new Set<string>();
        const jList: JuniorHit[] = [];
        for (const it of vocIdx.items) {
          seen.add(it.name);
          jList.push({
            name: it.name,
            meta: `${it.code} · ${it.majorClass}${it.aliases?.length ? ` · 含${it.aliases[0]}` : ''}`,
          });
        }
        for (const x of extractJuniorMajors(plans2026)) {
          if (seen.has(x.name)) continue;
          seen.add(x.name);
          jList.push({ name: x.name, meta: '简章常见专业' });
        }
        setJuniors(jList);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (!q) return { junior: [] as JuniorHit[], entity: [] as EntityHit[] };
    return {
      junior: juniors.filter((n) => n.name.toLowerCase().includes(q) || n.meta.toLowerCase().includes(q)).slice(0, 6),
      entity: entities.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [text, juniors, entities]);

  function goEligible(term: string) {
    const cleaned = term.trim();
    setPrefs({ juniorMajor: cleaned });
    const q = new URLSearchParams();
    if (cleaned) q.set('major', cleaned);
    q.set('track', prefs.track || 'regular');
    router.push(`/eligible/?${q.toString()}`);
  }

  function submit() {
    const q = text.trim();
    if (!q) {
      router.push('/eligible/');
      return;
    }
    const exactSchool = entities.find((e) => e.kind === 'school' && e.name === q);
    if (exactSchool) {
      router.push(`/schools/${exactSchool.id}`);
      return;
    }
    goEligible(q);
  }

  const hasDropdown = open && (matches.junior.length > 0 || matches.entity.length > 0);

  return (
    <div className="w-full max-w-[600px] space-y-3">
      <div className="relative">
        <form
          role="search"
          className="flex items-center gap-2 rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] p-1.5 shadow-sm transition-[border-color,box-shadow] duration-150 focus-within:border-[var(--c-accent)] focus-within:shadow-md"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            submit();
          }}
        >
          <div className="relative flex-1">
            <Search
              size={16}
              strokeWidth={1.8}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--c-muted-fg)]"
              aria-hidden
            />
            <Input
              fullWidth
              value={text}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 160)}
              onChange={(e) => { setText(e.target.value); setOpen(true); }}
              placeholder="输入专科专业查明确可报，或搜院校 / 本科专业"
              className="h-11 border-0 bg-transparent pr-3 pl-10 text-sm shadow-none focus:ring-0"
              aria-label="搜索专科专业、院校或本科专业"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            className="h-11 shrink-0 rounded-md px-5 text-sm font-semibold transition-transform duration-150 active:scale-[0.98]"
          >
            查可报
          </Button>
        </form>

        {hasDropdown && (
          <div className="ui-elevated absolute right-0 left-0 z-30 mt-2 max-h-80 overflow-y-auto rounded-lg p-1.5 text-left">
            {matches.junior.length > 0 && (
              <div>
                <p className="px-2.5 py-1 text-xs font-medium text-[var(--c-muted-fg)]">按专科专业查明确可报</p>
                {matches.junior.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onMouseDown={() => goEligible(item.name)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-[var(--c-muted)]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 font-medium text-[var(--c-fg)]">
                      <FileCheck2 size={14} strokeWidth={1.8} className="shrink-0 text-[var(--c-emerald)]" aria-hidden />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="tnum inline-flex shrink-0 items-center gap-1 text-xs text-[var(--c-muted-fg)]">
                      <span>{item.meta}</span>
                      <ArrowUpRight size={12} className="text-[var(--c-accent)]" aria-hidden />
                    </span>
                  </button>
                ))}
              </div>
            )}
            {matches.entity.length > 0 && (
              <div className={matches.junior.length > 0 ? 'mt-1.5 border-t border-[var(--c-border)] pt-1.5' : undefined}>
                <p className="px-2.5 py-1 text-xs font-medium text-[var(--c-muted-fg)]">直达院校 / 本科专业档案</p>
                {matches.entity.map((e) => (
                  <button
                    key={`${e.kind}-${e.id}`}
                    type="button"
                    onMouseDown={() => router.push(e.kind === 'school' ? `/schools/${e.id}` : `/majors/${e.id}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-[var(--c-muted)]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      {e.kind === 'school' ? (
                        <SchoolEmblem schoolId={e.id} badge={e.badge} name={e.name} type={e.type} size="xs" />
                      ) : (
                        <MajorCategoryBadge name={e.name} category={e.category} size="xs" />
                      )}
                      <span className="truncate font-medium text-[var(--c-fg)]">{e.name}</span>
                    </span>
                    <span className="tnum shrink-0 text-xs text-[var(--c-muted-fg)]">{e.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
        <span className="mr-1 text-[var(--c-muted-fg)]">热门专科：</span>
        {HOT.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => goEligible(item)}
            className="rounded-full border border-[var(--c-border)] bg-[var(--c-card)] px-2.5 py-0.5 text-[var(--c-fg-sub)] transition-[border-color,color,background-color] duration-150 hover:border-[var(--c-accent)]/40 hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
