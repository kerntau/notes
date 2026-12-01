'use client';

// 湖北省 17 地市招考地理图谱（荆楚立体浮雕 × 江汉水道 × 三维数据透镜）：
// 1. 2.5D 立体浮雕省域底盘 + 经纬刻度网格，选中地市交互式浮起（translateY(-4px)）；
// 2. 真实长江 × 汉江「江汉交汇于武汉」淡雅水脉图层（严格裁切于省界内）；
// 3. 高校数 / 计划规模 / 公办供给三透镜切换 + 比例双环信标（直观呈现公/民办结构）+ 九省通衢放射弧线；
// 4. 桌面端悬停在右上留白区悬浮展示校徽与招考统计、单击固定、双击地市图块直达该市院校列表；
// 5. 自动联动考生已选专科，实时标注各市可报高校数与全省席位占比，零外部运行时依赖。

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { Segmented } from '@/components/ui/segmented';
import { cn } from '@/components/ui/cn';
import {
  HUBEI_MAP_VIEWBOX,
  HUBEI_PROVINCE_OUTLINE,
  HUBEI_REGIONS,
  type HubeiRegionPath,
} from './hubei-map-paths';
import type { HomeSchoolItem } from './home-school-board';

type MapLens = 'schools' | 'quota' | 'public';

type LabelPlacement = {
  lx: number;
  ly: number;
  anchor: 'start' | 'middle' | 'end';
  leader?: boolean;
};

// 11 个在招地市防重叠标注坐标（520×343 等角投影）
const CITY_LABEL_LAYOUT_ZH: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 56, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 94, anchor: 'middle' },
  恩施州: { lx: 91, ly: 222, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 182, anchor: 'middle' },
  荆门市: { lx: 280, ly: 158, anchor: 'middle' },
  荆州市: { lx: 266, ly: 277, anchor: 'middle' },
  孝感市: { lx: 356, ly: 146, anchor: 'end', leader: true },
  武汉市: { lx: 392, ly: 183, anchor: 'middle' },
  黄冈市: { lx: 472, ly: 188, anchor: 'middle' },
  黄石市: { lx: 470, ly: 270, anchor: 'start', leader: true },
  咸宁市: { lx: 382, ly: 310, anchor: 'middle' },
};

const CITY_LABEL_LAYOUT_EN: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 56, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 94, anchor: 'middle' },
  恩施州: { lx: 88, ly: 222, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 182, anchor: 'middle' },
  荆门市: { lx: 272, ly: 162, anchor: 'end' },
  荆州市: { lx: 262, ly: 280, anchor: 'middle' },
  孝感市: { lx: 362, ly: 140, anchor: 'middle', leader: true },
  武汉市: { lx: 392, ly: 183, anchor: 'middle' },
  黄冈市: { lx: 504, ly: 188, anchor: 'end' },
  黄石市: { lx: 504, ly: 284, anchor: 'end', leader: true },
  咸宁市: { lx: 382, ly: 314, anchor: 'middle' },
};

// 真实地理流向的「长江」与「汉江」水脉曲线（于武汉 392,212 处交汇）
const YANGTZE_PATH =
  'M 124,185 C 150,192 168,195 190,208 C 214,224 234,248 264,258 C 296,268 326,270 352,256 C 372,244 380,224 392,212 C 408,208 424,224 444,248 C 460,266 478,271 504,273';
const HAN_RIVER_PATH =
  'M 102,40 C 136,54 168,66 196,86 C 222,104 244,118 268,144 C 290,168 302,196 322,212 C 344,226 368,218 392,212';

const WUHAN_PT = { x: 392, y: 210 };

type CityStat = {
  city: string;
  active: HomeSchoolItem[];
  total: number;
  publicCount: number;
  privateCount: number;
  planTotal: number;
  publicPlan: number;
};

function buildArcPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const lift = Math.min(46, Math.max(16, dist * 0.2));
  // 向上柔和拱起，避免压到底部
  const cx = Math.round(mx);
  const cy = Math.round(my - lift);
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

function getRegionFill(stat: CityStat | undefined, lens: MapLens, isSelected: boolean): string {
  const count = stat?.active.length ?? 0;
  if (count <= 0) {
    return isSelected ? 'var(--c-border)' : 'var(--c-surface)';
  }

  if (lens === 'public') {
    const pub = stat?.publicCount ?? 0;
    if (pub <= 0) return isSelected ? 'var(--c-border-strong)' : 'var(--c-surface)';
    if (isSelected) {
      return pub >= 3
        ? 'color-mix(in srgb, var(--c-emerald) 72%, var(--c-card))'
        : 'color-mix(in srgb, var(--c-emerald) 48%, var(--c-card))';
    }
    if (pub >= 3) return 'color-mix(in srgb, var(--c-emerald) 52%, var(--c-card))';
    if (pub >= 2) return 'color-mix(in srgb, var(--c-emerald) 30%, var(--c-card))';
    return 'color-mix(in srgb, var(--c-emerald) 16%, var(--c-card))';
  }

  if (lens === 'quota') {
    const quota = stat?.planTotal ?? 0;
    if (isSelected) {
      return quota >= 10000
        ? 'color-mix(in srgb, var(--c-accent) 80%, var(--c-card))'
        : 'color-mix(in srgb, var(--c-accent) 52%, var(--c-card))';
    }
    if (quota >= 10000) return 'color-mix(in srgb, var(--c-accent) 60%, var(--c-card))';
    if (quota >= 2500) return 'color-mix(in srgb, var(--c-accent) 32%, var(--c-card))';
    if (quota >= 1500) return 'color-mix(in srgb, var(--c-accent) 20%, var(--c-card))';
    return 'color-mix(in srgb, var(--c-accent) 12%, var(--c-card))';
  }

  // 默认：按高校数
  if (isSelected) {
    return count >= 10
      ? 'color-mix(in srgb, var(--c-map-base) 80%, var(--c-card))'
      : 'color-mix(in srgb, var(--c-map-base) 52%, var(--c-card))';
  }
  if (count >= 10) return 'color-mix(in srgb, var(--c-map-base) 56%, var(--c-card))';
  if (count >= 3) return 'color-mix(in srgb, var(--c-map-base) 28%, var(--c-card))';
  return 'color-mix(in srgb, var(--c-map-base) 14%, var(--c-card))';
}

function getBeaconRadius(stat: CityStat, lens: MapLens, isSelected: boolean): number {
  const bonus = isSelected ? 1.5 : 0;
  if (lens === 'quota') {
    const q = stat.planTotal;
    if (q >= 10000) return 11 + bonus;
    if (q >= 3000) return 7.5 + bonus;
    if (q >= 1500) return 6 + bonus;
    return 4.8 + bonus;
  }
  if (lens === 'public') {
    const p = stat.publicCount;
    if (p >= 4) return 9.5 + bonus;
    if (p >= 2) return 7 + bonus;
    if (p >= 1) return 5.5 + bonus;
    return 3.5;
  }
  const c = stat.active.length;
  if (c >= 10) return 11 + bonus;
  if (c >= 4) return 7.5 + bonus;
  if (c >= 2) return 6 + bonus;
  return 4.8 + bonus;
}

function formatCompactQuota(n: number, isEn: boolean): string {
  if (n >= 10000) return isEn ? `${(n / 1000).toFixed(1)}k` : `${(n / 10000).toFixed(1)}万`;
  if (n >= 1000) return isEn ? `${(n / 1000).toFixed(1)}k` : `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function HubeiSchoolMap({ schools }: { schools: HomeSchoolItem[] }) {
  const router = useRouter();
  const { t, fmt, isEn, trSchool, trJuniorMajor } = useI18n();
  const { juniorMajor, enabled: hasJunior, readySummary, bySchool } = useEligibleSummary();
  const [selectedCity, setSelectedCity] = useState<string>('武汉市');
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);
  const [pinnedCity, setPinnedCity] = useState<string | null>(null);
  const [lens, setLens] = useState<MapLens>('schools');
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredCity(null);
      closeTimerRef.current = null;
    }, 220);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinnedCity(null);
        setHoveredCity(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelCloseTimer();
    };
  }, []);

  const cityStats = useMemo(() => {
    const map = new Map<string, CityStat>();
    for (const s of schools) {
      const city = s.location || '武汉市';
      const entry = map.get(city) ?? {
        city,
        active: [],
        total: 0,
        publicCount: 0,
        privateCount: 0,
        planTotal: 0,
        publicPlan: 0,
      };
      entry.total += 1;
      if (s.isActive2026) {
        entry.active.push(s);
        const seats = s.latestPlan ?? 0;
        entry.planTotal += seats;
        if (s.type === '公办') {
          entry.publicCount += 1;
          entry.publicPlan += seats;
        } else {
          entry.privateCount += 1;
        }
      }
      map.set(city, entry);
    }
    for (const entry of map.values()) {
      entry.active.sort((a, b) => {
        if ((a.type === '公办') !== (b.type === '公办')) return a.type === '公办' ? -1 : 1;
        return (b.latestPlan ?? 0) - (a.latestPlan ?? 0);
      });
    }
    return map;
  }, [schools]);

  const provinceTotals = useMemo(() => {
    let activeSchools = 0;
    let totalSeats = 0;
    let publicSchools = 0;
    for (const st of cityStats.values()) {
      activeSchools += st.active.length;
      totalSeats += st.planTotal;
      publicSchools += st.publicCount;
    }
    return { activeSchools, totalSeats: Math.max(1, totalSeats), publicSchools };
  }, [cityStats]);

  const activeRegions = useMemo(
    () =>
      HUBEI_REGIONS
        .map((region) => ({ region, stat: cityStats.get(region.schoolCity) }))
        .filter((x): x is { region: HubeiRegionPath; stat: CityStat } => Boolean(x.stat && x.stat.active.length > 0))
        .sort((a, b) => {
          if (lens === 'quota') return b.stat.planTotal - a.stat.planTotal;
          if (lens === 'public') return b.stat.publicCount - a.stat.publicCount || b.stat.planTotal - a.stat.planTotal;
          return b.stat.active.length - a.stat.active.length || b.stat.planTotal - a.stat.planTotal;
        }),
    [cityStats, lens],
  );

  const activeCityKey = hoveredCity ?? pinnedCity ?? selectedCity;
  const floatOpen = hoveredCity !== null || pinnedCity !== null;

  const activeRegion: HubeiRegionPath =
    HUBEI_REGIONS.find((r) => r.schoolCity === activeCityKey) ??
    HUBEI_REGIONS.find((r) => r.schoolCity === '武汉市') ??
    HUBEI_REGIONS[0];
  const currentStat = cityStats.get(activeRegion.schoolCity);
  const currentActiveCount = currentStat?.active.length ?? 0;
  const currentSharePct = currentStat
    ? Math.round((currentStat.planTotal / provinceTotals.totalSeats) * 1000) / 10
    : 0;

  // 若考生已选专科专业，计算当前城市的可报高校数与标记
  const eligibleInCityCount = useMemo(() => {
    if (!hasJunior || !readySummary || !currentStat) return 0;
    return currentStat.active.filter((s) => bySchool.has(s.id)).length;
  }, [hasJunior, readySummary, currentStat, bySchool]);

  // 放射弧线：选中武汉时向 10 个地市轻柔放射；选中非武汉地市时高亮武汉 ↔ 该市双城连线
  const hubArcs = useMemo(() => {
    if (activeRegion.schoolCity === '武汉市') {
      return activeRegions
        .filter(({ region }) => region.schoolCity !== '武汉市')
        .map(({ region }) => ({
          key: region.schoolCity,
          d: buildArcPath(WUHAN_PT.x, WUHAN_PT.y, region.cx, region.cy),
          primary: false,
        }));
    }
    if (currentActiveCount <= 0) return [];
    return [
      {
        key: activeRegion.schoolCity,
        d: buildArcPath(WUHAN_PT.x, WUHAN_PT.y, activeRegion.cx, activeRegion.cy),
        primary: true,
      },
    ];
  }, [activeRegion, activeRegions, currentActiveCount]);

  // 展示精炼：除武汉（28 校，展示前 4 所公办代表 + 全部入口）外，其余 10 市（均 ≤4 校）100% 完整展示
  const visibleSchools = currentStat ? currentStat.active.slice(0, 4) : [];
  const hiddenCount = currentStat ? Math.max(0, currentStat.active.length - visibleSchools.length) : 0;

  const lensStrokeColor = lens === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)';

  return (
    <div className="civic-card flex h-full min-w-0 flex-col justify-between overflow-hidden">
      {/* 顶部控制栏：标题 + 三维数据透镜切换 */}
      <div className="civic-panel-head">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate text-base font-bold text-[var(--c-fg)]">
            {t('荆楚招考地理图谱', 'Hubei Admissions Atlas')}
          </h2>
          <span className="tnum shrink-0 text-xs text-[var(--c-muted-fg)]">
            {lens === 'public'
              ? t(`10 市 · ${provinceTotals.publicSchools} 公办`, `10 cities · ${provinceTotals.publicSchools} Pub`)
              : t(`11 市 · ${provinceTotals.activeSchools} 校`, `11 cities · ${provinceTotals.activeSchools} sch`)}
          </span>
        </div>

        <Segmented<MapLens>
          size="small"
          value={lens}
          onChange={setLens}
          ariaLabel={t('地图数据维度', 'Map data lens')}
          options={[
            { value: 'schools', label: t('高校数', 'Schools') },
            { value: 'quota', label: t('计划规模', 'Quota') },
            { value: 'public', label: t('公办供给', 'Public') },
          ]}
        />
      </div>

      {/* 立体浮雕 × 经纬底格 × 江汉水脉地图画布（悬停/点击地市即就近悬浮展示校徽与招考数据） */}
      <div
        onClick={() => {
          setPinnedCity(null);
          setHoveredCity(null);
        }}
        onMouseLeave={scheduleHoverClose}
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-[var(--c-bg)]/55 px-2.5 py-3 sm:px-4 sm:py-4"
      >
        {/* 左上角精密罗盘与江汉水脉小注 */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-2.5 left-3.5 z-10 flex items-center gap-2 text-xs text-[var(--c-muted-fg)]"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--c-border-strong)] bg-[var(--c-card)]/90 font-mono text-xs font-semibold text-[var(--c-fg-sub)]">
            N
          </span>
          <span className="hidden sm:inline">{t('长江 · 汉江水脉', 'Yangtze & Han Rivers')}</span>
        </div>

        {/* 右上角实时色阶图例 */}
        <div
          aria-hidden
          className="tnum pointer-events-none absolute top-3 right-3.5 z-10 hidden items-center gap-2 text-xs text-[var(--c-muted-fg)] sm:flex"
        >
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--c-emerald)]" />
            <span>{t('公办环', 'Public')}</span>
          </span>
          <span className="text-[var(--c-border-strong)]">/</span>
          <span className="inline-flex items-center gap-1">
            <span>{t('少', 'Low')}</span>
            <span className="inline-flex items-center gap-0.5">
              {[0, 16, 34, 62].map((pct) => (
                <span
                  key={pct}
                  className="inline-block h-2 w-2.5 rounded-[1px]"
                  style={{
                    backgroundColor:
                      pct === 0
                        ? 'var(--c-surface)'
                        : `color-mix(in srgb, ${lens === 'public' ? 'var(--c-emerald)' : lens === 'quota' ? 'var(--c-accent)' : 'var(--c-map-base)'} ${pct}%, var(--c-card))`,
                  }}
                />
              ))}
            </span>
            <span>{t('多', 'High')}</span>
          </span>
        </div>

        <svg
          viewBox={`0 0 ${HUBEI_MAP_VIEWBOX.width} ${HUBEI_MAP_VIEWBOX.height}`}
          role="img"
          aria-label={t('湖北省 17 地市普通专升本在招高校立体交互分布图', 'Interactive relief map of Hubei transfer exam universities across 17 divisions')}
          className="relative z-[1] block h-auto w-full max-w-[500px] select-none"
        >
          <defs>
            {/* 省界裁切蒙版（确保长江、汉江水脉与地貌网格只出现在省域内） */}
            <clipPath id="hubei-province-clip">
              <path d={HUBEI_PROVINCE_OUTLINE} />
            </clipPath>

            {/* 细密制图点阵背景纹理 */}
            <pattern id="hubei-atlas-dots" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.85" fill="var(--c-border-strong)" opacity="0.45" />
            </pattern>

            {/* 选中地市柔和环境聚光 */}
            <radialGradient id="zsb-map-spotlight" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={lensStrokeColor} stopOpacity="0.18" />
              <stop offset="65%" stopColor={lensStrokeColor} stopOpacity="0.04" />
              <stop offset="100%" stopColor={lensStrokeColor} stopOpacity="0" />
            </radialGradient>

            {/* 九省通衢弧线渐变 */}
            <linearGradient id="zsb-map-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--c-navy)" stopOpacity="0.22" />
              <stop offset="50%" stopColor={lensStrokeColor} stopOpacity="0.72" />
              <stop offset="100%" stopColor={lensStrokeColor} stopOpacity="0.35" />
            </linearGradient>

            {/* 立体浮雕底盘柔和投影 */}
            <filter id="zsb-relief-shadow" x="-8%" y="-8%" width="116%" height="122%">
              <feDropShadow dx="0" dy="7" stdDeviation="5.5" floodColor="#0f1d38" floodOpacity="0.14" />
            </filter>

            {/* 选中地市浮起阴影 */}
            <filter id="zsb-lift-shadow" x="-16%" y="-16%" width="132%" height="140%">
              <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#0f1d38" floodOpacity="0.24" />
            </filter>
          </defs>

          {/* 0. 制图经纬刻度底格 */}
          <g pointerEvents="none">
            <rect x="0" y="0" width={HUBEI_MAP_VIEWBOX.width} height={HUBEI_MAP_VIEWBOX.height} fill="url(#hubei-atlas-dots)" opacity="0.55" />
            {/* 极淡经纬十字参考线 */}
            {[76, 176, 276].map((y) => (
              <line key={`lat-${y}`} x1="8" y1={y} x2={HUBEI_MAP_VIEWBOX.width - 8} y2={y} stroke="var(--c-border)" strokeWidth="0.65" strokeDasharray="3 5" opacity="0.7" />
            ))}
            {[110, 250, 392].map((x) => (
              <line key={`lon-${x}`} x1={x} y1="10" x2={x} y2={HUBEI_MAP_VIEWBOX.height - 10} stroke="var(--c-border)" strokeWidth="0.65" strokeDasharray="3 5" opacity="0.7" />
            ))}
          </g>

          {/* 1. 2.5D 立体浮雕底盘厚边（translate(0, 6)） */}
          <path
            d={HUBEI_PROVINCE_OUTLINE}
            transform="translate(0, 6)"
            fill="color-mix(in srgb, var(--c-navy) 18%, var(--c-surface))"
            stroke="color-mix(in srgb, var(--c-navy) 26%, var(--c-border-strong))"
            strokeWidth="1"
            strokeLinejoin="round"
            filter="url(#zsb-relief-shadow)"
            pointerEvents="none"
          />

          {/* 2. 跟随选中地市滑移的聚光 */}
          <g
            style={{
              transform: `translate(${activeRegion.cx}px, ${activeRegion.cy}px)`,
              transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            pointerEvents="none"
          >
            <circle cx="0" cy="0" r="112" fill="url(#zsb-map-spotlight)" />
          </g>

          {/* 3. 湖北省 17 地市行政区划底盘 */}
          <g>
            {HUBEI_REGIONS.map((region) => {
              const stat = cityStats.get(region.schoolCity);
              const count = stat?.active.length ?? 0;
              const isSelected = region.schoolCity === activeRegion.schoolCity;
              const fill = getRegionFill(stat, lens, isSelected);
              return (
                <path
                  key={region.name}
                  d={region.d}
                  fill={fill}
                  stroke="var(--c-card)"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                  tabIndex={count > 0 ? 0 : -1}
                  role="button"
                  aria-label={
                    count > 0
                      ? t(
                          `${region.name}，${count} 所在招高校，计划 ${fmt(stat?.planTotal)} 人`,
                          `${region.shortEn}, ${count} active universities, ${fmt(stat?.planTotal)} seats`,
                        )
                      : t(`${region.name}，暂无专升本招生高校`, `${region.shortEn}, no active transfer universities`)
                  }
                  aria-pressed={isSelected}
                  onMouseEnter={() => {
                    if (count > 0) {
                      cancelCloseTimer();
                      setHoveredCity(region.schoolCity);
                      setSelectedCity(region.schoolCity);
                    }
                  }}
                  onMouseLeave={() => {
                    if (count > 0) scheduleHoverClose();
                  }}
                  onFocus={() => {
                    if (count > 0) {
                      cancelCloseTimer();
                      setHoveredCity(region.schoolCity);
                      setSelectedCity(region.schoolCity);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCity(region.schoolCity);
                    if (count > 0) {
                      cancelCloseTimer();
                      setPinnedCity((prev) => (prev === region.schoolCity ? null : region.schoolCity));
                    } else {
                      setPinnedCity(null);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (count > 0) {
                      router.push(`/schools/?city=${encodeURIComponent(region.schoolCity)}`);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && count > 0) {
                      e.preventDefault();
                      router.push(`/schools/?city=${encodeURIComponent(region.schoolCity)}`);
                    } else if (e.key === ' ') {
                      e.preventDefault();
                      setSelectedCity(region.schoolCity);
                      if (count > 0) {
                        setPinnedCity((prev) => (prev === region.schoolCity ? null : region.schoolCity));
                      }
                    }
                  }}
                  className={cn(
                    'outline-none transition-[fill,opacity] duration-250 ease-out',
                    count > 0 ? 'cursor-pointer' : 'cursor-default',
                  )}
                />
              );
            })}
          </g>

          {/* 4. 真实长江 × 汉江水脉图层（严格裁切在省域内部，展现江汉交汇地理特征） */}
          <g clipPath="url(#hubei-province-clip)" pointerEvents="none">
            <path
              d={YANGTZE_PATH}
              fill="none"
              stroke="var(--c-card)"
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.34"
            />
            <path
              d={YANGTZE_PATH}
              fill="none"
              stroke="var(--c-accent)"
              strokeWidth="1.55"
              strokeLinecap="round"
              opacity="0.38"
            />
            <path
              d={HAN_RIVER_PATH}
              fill="none"
              stroke="var(--c-card)"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.3"
            />
            <path
              d={HAN_RIVER_PATH}
              fill="none"
              stroke="var(--c-accent)"
              strokeWidth="1.15"
              strokeLinecap="round"
              opacity="0.32"
            />
          </g>

          {/* 5. 省域精致外廓 */}
          <path
            d={HUBEI_PROVINCE_OUTLINE}
            fill="none"
            stroke="var(--c-border-strong)"
            strokeWidth="1.05"
            strokeLinejoin="round"
            pointerEvents="none"
          />

          {/* 6. 选中地市立体浮起层（translateY(-4px) + 悬浮阴影，如实体拼图块抬升） */}
          {currentActiveCount > 0 && (
            <g
              key={`lift-${activeRegion.schoolCity}-${lens}`}
              transform="translate(0, -4)"
              filter="url(#zsb-lift-shadow)"
              pointerEvents="none"
              className="soft-fade"
            >
              <path
                d={activeRegion.d}
                fill={getRegionFill(currentStat, lens, true)}
                stroke={lensStrokeColor}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* 选中地块顶部细高光 */}
              <path
                d={activeRegion.d}
                fill="none"
                stroke="var(--c-card)"
                strokeWidth="0.6"
                opacity="0.55"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* 7. 「九省通衢」省域招考重力放射弧线 */}
          <g pointerEvents="none">
            {hubArcs.map((arc) => (
              <g key={`arc-${arc.key}`}>
                <path
                  d={arc.d}
                  fill="none"
                  stroke={arc.primary ? 'url(#zsb-map-arc-grad)' : lensStrokeColor}
                  strokeWidth={arc.primary ? 1.5 : 0.9}
                  strokeLinecap="round"
                  strokeDasharray={arc.primary ? '4 4' : '2 4'}
                  opacity={arc.primary ? 0.9 : 0.24}
                />
                {arc.primary && (
                  <path
                    key={`pulse-${arc.key}`}
                    d={arc.d}
                    fill="none"
                    stroke={lensStrokeColor}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeDasharray="24 216"
                    className="map-arc-pulse"
                  />
                )}
              </g>
            ))}
          </g>

          {/* 8. 11 个在招地市比例双环信标（外环实时反映公办比例）+ 防重叠文字标注 */}
          <g pointerEvents="none">
            {HUBEI_REGIONS.map((region) => {
              const layout = (isEn ? CITY_LABEL_LAYOUT_EN : CITY_LABEL_LAYOUT_ZH)[region.schoolCity];
              const stat = cityStats.get(region.schoolCity);
              const count = stat?.active.length ?? 0;
              if (!layout || !stat || count <= 0) return null;

              const isSelected = region.schoolCity === activeRegion.schoolCity;
              const yOffset = isSelected ? -4 : 0;
              const cy = region.cy + yOffset;
              const ly = layout.ly + yOffset;

              const r = getBeaconRadius(stat, lens, isSelected);
              const pubRatio = stat.publicCount / Math.max(1, count);
              const circ = 2 * Math.PI * r;
              const pubArc = circ * pubRatio;

              const label = isEn ? region.shortEn : region.shortZh;
              const metricTag =
                lens === 'quota'
                  ? formatCompactQuota(stat.planTotal, isEn)
                  : lens === 'public'
                    ? String(stat.publicCount)
                    : String(count);

              const dimForPublicLens = lens === 'public' && stat.publicCount === 0;

              return (
                <g key={`node-${region.schoolCity}`} opacity={dimForPublicLens ? 0.42 : 1}>
                  {layout.leader && (
                    <line
                      x1={region.cx}
                      y1={cy}
                      x2={layout.lx + (layout.anchor === 'end' ? 4 : -4)}
                      y2={ly - 4}
                      stroke={isSelected ? lensStrokeColor : 'var(--c-muted-fg)'}
                      strokeWidth="0.85"
                      opacity={isSelected ? 0.85 : 0.45}
                    />
                  )}

                  {/* 选中地市呼吸脉冲环 */}
                  {isSelected && (
                    <circle
                      cx={region.cx}
                      cy={cy}
                      r={r + 4}
                      fill="none"
                      stroke={lensStrokeColor}
                      strokeWidth="1.4"
                      className="map-beacon-ring"
                    />
                  )}

                  {/* 比例信标底盘 */}
                  <circle
                    cx={region.cx}
                    cy={cy}
                    r={r}
                    fill="var(--c-card)"
                    stroke={isSelected ? lensStrokeColor : 'var(--c-border-strong)'}
                    strokeWidth={isSelected ? 1.5 : 1.1}
                  />

                  {/* 外环公办占比弧（翡翠青绿，直观识别公办高地） */}
                  {pubRatio > 0 && (
                    <circle
                      cx={region.cx}
                      cy={cy}
                      r={r}
                      fill="none"
                      stroke="var(--c-emerald)"
                      strokeWidth={isSelected ? 2.4 : 1.8}
                      strokeDasharray={`${pubArc} ${circ}`}
                      transform={`rotate(-90 ${region.cx} ${cy})`}
                    />
                  )}

                  {/* 中心实心锚点 */}
                  <circle
                    cx={region.cx}
                    cy={cy}
                    r={Math.max(2.2, r * 0.38)}
                    fill={isSelected ? lensStrokeColor : 'var(--c-map-base)'}
                  />

                  {/* 地市名称 + 当前透镜指标 */}
                  <text
                    x={layout.lx}
                    y={ly}
                    textAnchor={layout.anchor}
                    fontSize="12"
                    fontWeight={isSelected ? '700' : '500'}
                    stroke="var(--c-card)"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    fill={isSelected ? lensStrokeColor : 'var(--c-fg)'}
                    opacity={isSelected ? 1 : 0.88}
                  >
                    {label} {metricTag}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* 桌面端悬浮交互卡：稳居右上天然空白区（11 个在招地市零遮挡），悬停速览校徽、双击图块直达该市院校 */}
        {currentActiveCount > 0 && floatOpen && (
          <div
            key={`float-${activeRegion.schoolCity}`}
            onMouseEnter={cancelCloseTimer}
            onMouseLeave={scheduleHoverClose}
            onClick={(e) => e.stopPropagation()}
            className="soft-fade tnum absolute top-10 right-2.5 z-20 hidden w-[262px] max-w-[calc(100%-20px)] rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)]/96 p-2.5 shadow-[var(--shadow-md)] backdrop-blur-md sm:block"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <strong className="truncate text-sm font-semibold text-[var(--c-fg)]">
                  {isEn ? activeRegion.shortEn : activeRegion.shortZh}
                </strong>
                <span className="shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                  {t(`占 ${currentSharePct}%`, `${currentSharePct}%`)}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Link
                  href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                  className="inline-flex items-center gap-0.5 whitespace-nowrap text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
                >
                  <span>{t('查看该市院校', 'View all')}</span>
                  <ChevronRight size={13} strokeWidth={2} aria-hidden />
                </Link>
                {pinnedCity && (
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedCity(null);
                      setHoveredCity(null);
                    }}
                    aria-label={t('关闭悬浮详情', 'Close floating card')}
                    className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <X size={13} strokeWidth={2} aria-hidden />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)]">
              <span>
                {t(
                  `在招 ${currentActiveCount} 校（公办 ${currentStat?.publicCount ?? 0} / 民办 ${currentStat?.privateCount ?? 0}）· ${fmt(currentStat?.planTotal)} 人`,
                  `${currentActiveCount} active (${currentStat?.publicCount ?? 0} Pub / ${currentStat?.privateCount ?? 0} Pri) · ${fmt(currentStat?.planTotal)}`,
                )}
              </span>
              {hasJunior && readySummary && (
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm px-1.5 py-0.5 text-xs font-medium leading-snug',
                    eligibleInCityCount > 0
                      ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                      : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]',
                  )}
                >
                  {t(
                    `${juniorMajor}可报 ${eligibleInCityCount} 校`,
                    `${eligibleInCityCount} eligible (${trJuniorMajor(juniorMajor)})`,
                  )}
                </span>
              )}
            </div>

            {visibleSchools.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2">
                {visibleSchools.map((s) => {
                  const isEligible = hasJunior && readySummary && bySchool.has(s.id);
                  return (
                    <Link
                      key={s.id}
                      href={`/schools/${s.id}`}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-sm border bg-[var(--c-bg)]/80 py-0.5 pr-2 pl-1.5 text-xs font-medium text-[var(--c-fg)] transition-all duration-150 hover:border-[var(--c-accent)]/60 hover:bg-[var(--c-card)] hover:text-[var(--c-accent)]',
                        isEligible ? 'border-[var(--c-accent)]/45' : 'border-[var(--c-border)]',
                      )}
                    >
                      <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="xs" className="h-4 w-4" />
                      <span className="whitespace-nowrap">{trSchool(s.name)}</span>
                      {isEligible && (
                        <span
                          aria-label={t('当前专科可报', 'Eligible')}
                          className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--c-emerald)]"
                        />
                      )}
                    </Link>
                  );
                })}
                {hiddenCount > 0 && (
                  <Link
                    href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                    className="tnum inline-flex items-center rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:bg-[var(--c-accent)] hover:text-white"
                  >
                    {t(`全部 ${currentActiveCount} 校`, `All ${currentActiveCount}`)}
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {/* 左下角常驻操作注释（桌面端始终可见，清晰提示悬停预览与双击直达） */}
        <p className="pointer-events-none absolute bottom-2.5 left-3.5 z-10 hidden text-xs text-[var(--c-muted-fg)] sm:block">
          {t('注：悬停预览校徽与数据，双击地市图块查看该市院校', 'Tip: Hover for schools · Double-click a city to view')}
        </p>
      </div>

      {/* 移动端地市快选条 + 紧凑详情坞（仅窄屏触控显示） */}
      <div
        role="tablist"
        aria-label={t('按地市切换招生高校', 'Select city')}
        className="scroll-x-thin flex flex-nowrap items-center gap-1.5 border-t border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2 sm:hidden"
      >
        {activeRegions.map(({ region, stat }) => {
          const isSelected = region.schoolCity === activeRegion.schoolCity;
          const badgeVal = lens === 'public' ? stat.publicCount : stat.active.length;
          return (
            <button
              key={region.schoolCity}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCity(region.schoolCity)}
              className={cn(
                'tnum inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm border px-2.5 py-0.5 text-xs font-medium transition-colors',
                isSelected
                  ? 'border-[var(--c-navy)] bg-[var(--c-navy)] text-white dark:border-[var(--c-accent)] dark:bg-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
              )}
            >
              <span>{isEn ? region.shortEn : region.shortZh}</span>
              <span className={isSelected ? 'opacity-85' : 'text-[var(--c-muted-fg)]'}>{badgeVal}</span>
            </button>
          );
        })}
      </div>

      <div
        key={`mobile-${activeRegion.schoolCity}`}
        className="soft-fade border-t border-[var(--c-border)] bg-[var(--c-surface)]/45 px-3.5 py-3 sm:hidden"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="tnum min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <strong className="text-sm font-semibold text-[var(--c-fg)]">
                {isEn ? activeRegion.shortEn : activeRegion.name}
              </strong>
              {currentActiveCount > 0 ? (
                <span className="text-xs text-[var(--c-fg-sub)]">
                  {t(
                    `在招 ${currentActiveCount} 校（公办 ${currentStat?.publicCount ?? 0} / 民办 ${currentStat?.privateCount ?? 0}）· 计划 ${fmt(currentStat?.planTotal)} 人`,
                    `${currentActiveCount} active (${currentStat?.publicCount ?? 0} Pub / ${currentStat?.privateCount ?? 0} Pri) · ${fmt(currentStat?.planTotal)} seats`,
                  )}
                </span>
              ) : (
                <span className="text-xs text-[var(--c-muted-fg)]">
                  {t('该市暂无 2026 年普通专升本招生本科高校', 'No active transfer universities in 2026')}
                </span>
              )}
              {hasJunior && readySummary && currentActiveCount > 0 && (
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm px-1.5 py-0.5 text-xs font-medium leading-snug',
                    eligibleInCityCount > 0
                      ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                      : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]',
                  )}
                >
                  {t(
                    `${juniorMajor}可报 ${eligibleInCityCount} 校`,
                    `${eligibleInCityCount} eligible (${trJuniorMajor(juniorMajor)})`,
                  )}
                </span>
              )}
            </div>
          </div>

          {currentActiveCount > 0 && (
            <Link
              href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
              className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap pt-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
            >
              <span>{t('查看', 'All')}</span>
              <ChevronRight size={13} strokeWidth={2} aria-hidden />
            </Link>
          )}
        </div>

        {visibleSchools.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {visibleSchools.map((s) => {
              const isEligible = hasJunior && readySummary && bySchool.has(s.id);
              return (
                <Link
                  key={s.id}
                  href={`/schools/${s.id}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-sm border bg-[var(--c-card)] py-1 pr-2.5 pl-1.5 text-xs font-medium text-[var(--c-fg)] transition-all duration-150 hover:border-[var(--c-accent)]/60 hover:text-[var(--c-accent)]',
                    isEligible ? 'border-[var(--c-accent)]/45' : 'border-[var(--c-border)]',
                  )}
                >
                  <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="xs" className="h-4 w-4" />
                  <span className="whitespace-nowrap">{trSchool(s.name)}</span>
                  {isEligible && (
                    <span
                      aria-label={t('当前专科可报', 'Eligible')}
                      className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--c-emerald)]"
                    />
                  )}
                </Link>
              );
            })}
            {hiddenCount > 0 && (
              <Link
                href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                className="tnum inline-flex items-center rounded-sm bg-[var(--c-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--c-accent)] transition-colors hover:bg-[var(--c-accent)] hover:text-white"
              >
                {t(`全部 ${currentActiveCount} 校`, `All ${currentActiveCount}`)}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
