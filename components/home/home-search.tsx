'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AutoComplete, Button, Input, Segmented, Tag } from 'antd';
import { Search } from 'lucide-react';
import { loadSearchIndex, type SearchIndexData } from '@/lib/zsb/data';
import { MATCH_KIND_LABEL, searchEntries, type SearchHit } from '@/lib/zsb/search';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { HighlightText } from '@/components/ui/highlight-text';

type SearchMode = 'eligible' | 'school' | 'major';

const MODES: Record<SearchMode, { label: string; placeholder: string; btn: string }> = {
  eligible: {
    label: '查可报专业',
    placeholder: '输入专科专业/简称/拼音，如：护理、计应、大数会计、huli',
    btn: '查可报院校',
  },
  school: {
    label: '查招生院校',
    placeholder: '输入高校全称/简称/城市/拼音，如：湖师大、江大、武汉 公办',
    btn: '搜院校',
  },
  major: {
    label: '查本科专业',
    placeholder: '输入本科专业/简称/代码，如：计科、护理学、080901',
    btn: '搜专业',
  },
};

const HOT_BY_MODE: Record<SearchMode, string[]> = {
  eligible: ['护理', '计算机应用技术', '信息安全技术应用', '学前教育', '大数据与会计'],
  school: ['湖北师范大学', '湖北文理学院', '湖北第二师范学院', '江汉大学', '武昌首义学院'],
  major: ['计算机科学与技术', '护理学', '会计学', '汉语言文学', '财务管理'],
};

function HitTag({ hit }: { hit: SearchHit }) {
  const tag = MATCH_KIND_LABEL[hit.matchKind];
  if (!tag) return null;
  const label = hit.matchedTerm && (hit.matchKind === 'short_alias' || hit.matchKind === 'old_alias')
    ? `${tag}:${hit.matchedTerm}`
    : tag;
  return <Tag className="m-0 shrink-0 text-xs">{label}</Tag>;
}

export function HomeSearch() {
  const router = useRouter();
  const { ready, prefs, setPrefs } = useZsbPrefs();
  const [mode, setMode] = useState<SearchMode>('eligible');
  const [text, setText] = useState('');
  const [indexData, setIndexData] = useState<SearchIndexData | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (ready && prefs.juniorMajor && mode === 'eligible' && !text) {
      setText(prefs.juniorMajor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /** 仅在聚焦或输入时按需加载统一模糊搜索索引，首屏零多余网络请求。 */
  const ensureIndexLoaded = useCallback(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    loadSearchIndex()
      .then((data) => setIndexData(data))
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
    const pool = mode === 'school' ? indexData?.schools : indexData?.majors;
    const target = pool?.find((e) => e.name === item);
    if (target) {
      router.push(mode === 'school' ? `/schools/${target.id}` : `/majors/${target.id}`);
      return;
    }
    router.push(mode === 'school' ? `/schools/?q=${encodeURIComponent(item)}` : `/majors/?q=${encodeURIComponent(item)}`);
  }

  function submit(value?: string) {
    const q = (value ?? text).trim();
    if (mode === 'school') {
      if (!q) { router.push('/schools/'); return; }
      const hits = indexData ? searchEntries(indexData.schools, q, 2) : [];
      if (hits.length > 0 && (hits[0].matchKind === 'exact' || (hits[0].matchKind === 'short_alias' && hits[0].score >= 92))) {
        router.push(`/schools/${hits[0].item.id}`);
        return;
      }
      router.push(`/schools/?q=${encodeURIComponent(q)}`);
      return;
    }
    if (mode === 'major') {
      if (!q) { router.push('/majors/'); return; }
      const hits = indexData ? searchEntries(indexData.majors, q, 2) : [];
      if (hits.length > 0 && (hits[0].matchKind === 'exact' || (hits[0].matchKind === 'short_alias' && hits[0].score >= 92))) {
        router.push(`/majors/${hits[0].item.id}`);
        return;
      }
      router.push(`/majors/?q=${encodeURIComponent(q)}`);
      return;
    }
    if (!q) { router.push('/eligible/'); return; }
    const schoolHits = indexData ? searchEntries(indexData.schools, q, 1) : [];
    if (schoolHits.length > 0 && (schoolHits[0].matchKind === 'exact' || (schoolHits[0].matchKind === 'short_alias' && schoolHits[0].score >= 92))) {
      router.push(`/schools/${schoolHits[0].item.id}`);
      return;
    }
    // 查可报模式：若用户输入简称/旧称精准命中唯一标准专科专业，自动规范化跳转
    const juniorHits = indexData ? searchEntries(indexData.juniors, q, 2) : [];
    if (juniorHits.length > 0 && (juniorHits[0].matchKind === 'exact' || juniorHits[0].matchKind === 'old_alias' || (juniorHits[0].matchKind === 'short_alias' && juniorHits[0].score >= 92 && (juniorHits.length === 1 || juniorHits[1].score < 92)))) {
      goEligible(juniorHits[0].item.name);
      return;
    }
    goEligible(q);
  }

  const options = useMemo(() => {
    const q = text.trim();
    if (!q || !indexData) return [];
    const groups: {
      label: string;
      options: { value: string; label: React.ReactNode; route?: string; isJunior?: boolean }[];
    }[] = [];

    if (mode === 'eligible') {
      const jHits = searchEntries(indexData.juniors, q, 6);
      if (jHits.length) {
        groups.push({
          label: '按专科专业查明确可报',
          options: jHits.map((hit) => ({
            value: hit.item.name,
            isJunior: true,
            label: (
              <div className="flex items-center justify-between gap-2 py-0.5">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <HighlightText
                    text={hit.item.name}
                    indices={hit.matchIndices}
                    className="truncate font-medium text-[var(--c-fg)]"
                  />
                  <HitTag hit={hit} />
                </span>
                <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">
                  {hit.item.sub}
                </span>
              </div>
            ),
          })),
        });
      }
    }

    const entityPool =
      mode === 'school'
        ? indexData.schools
        : mode === 'major'
          ? indexData.majors
          : [...indexData.schools, ...indexData.majors];
    const eHits = searchEntries(entityPool, q, mode === 'eligible' ? 5 : 8);

    if (eHits.length) {
      groups.push({
        label: mode === 'school' ? '直达招生院校档案' : mode === 'major' ? '直达本科专业档案' : '直达院校 / 本科专业档案',
        options: eHits.map((hit) => {
          const e = hit.item;
          return {
            value: `${e.kind}:${e.id}`,
            route: e.kind === 'school' ? `/schools/${e.id}` : `/majors/${e.id}`,
            label: (
              <div className="flex items-center justify-between gap-2 py-0.5">
                <span className="inline-flex min-w-0 items-center gap-2">
                  {e.kind === 'school' ? (
                    <SchoolEmblem schoolId={e.id} badge={e.badge} name={e.name} type={e.type} size="xs" />
                  ) : (
                    <MajorCategoryBadge name={e.name} category={e.category} size="xs" />
                  )}
                  <HighlightText
                    text={e.name}
                    indices={hit.matchIndices}
                    className="truncate font-medium text-[var(--c-fg)]"
                  />
                  <HitTag hit={hit} />
                </span>
                <span className="tnum hidden shrink-0 text-xs text-[var(--c-muted-fg)] sm:inline">{e.sub}</span>
              </div>
            ),
          };
        }),
      });
    }
    return groups;
  }, [text, mode, indexData]);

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

      <div className="scroll-x-thin flex items-center gap-1 text-xs sm:flex-wrap sm:gap-1.5">
        <span className="shrink-0 pr-0.5 text-white/60">热门</span>
        {HOT_BY_MODE[mode].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => runHot(item)}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-sm bg-black/20 px-2 py-0.5 text-white/88 transition-colors hover:bg-white/16 hover:text-[var(--c-banner-gold)]"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
