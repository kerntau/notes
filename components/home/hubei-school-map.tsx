'use client';

// 极简扁平湖北省 17 地市高校分布图：
// 去除 2.5D 浮雕、点阵底格、聚光灯、放射弧线与脉冲动画，回归数据新闻级克制图谱；
// 悬停或点击地市，于下方固定详情坞实时联动展示该市校徽、招生规模与当前专科可报校数（零遮挡、零抖动）。

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { SchoolEmblem } from '@/components/ui/domain-badges';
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

const CITY_LABEL_LAYOUT_ZH: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 58, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 96, anchor: 'middle' },
  恩施州: { lx: 91, ly: 222, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 184, anchor: 'middle' },
  荆门市: { lx: 280, ly: 160, anchor: 'middle' },
  荆州市: { lx: 266, ly: 277, anchor: 'middle' },
  孝感市: { lx: 356, ly: 148, anchor: 'end', leader: true },
  武汉市: { lx: 392, ly: 186, anchor: 'middle' },
  黄冈市: { lx: 472, ly: 190, anchor: 'middle' },
  黄石市: { lx: 470, ly: 270, anchor: 'start', leader: true },
  咸宁市: { lx: 382, ly: 310, anchor: 'middle' },
};

const CITY_LABEL_LAYOUT_EN: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 58, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 96, anchor: 'middle' },
  恩施州: { lx: 88, ly: 222, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 184, anchor: 'middle' },
  荆门市: { lx: 272, ly: 162, anchor: 'end' },
  荆州市: { lx: 262, ly: 280, anchor: 'middle' },
  孝感市: { lx: 362, ly: 142, anchor: 'middle', leader: true },
  武汉市: { lx: 392, ly: 186, anchor: 'middle' },
  黄冈市: { lx: 504, ly: 190, anchor: 'end' },
  黄石市: { lx: 504, ly: 284, anchor: 'end', leader: true },
  咸宁市: { lx: 382, ly: 314, anchor: 'middle' },
};

const YANGTZE_PATH =
  'M 124,185 C 150,192 168,195 190,208 C 214,224 234,248 264,258 C 296,268 326,270 352,256 C 372,244 380,224 392,212 C 408,208 424,224 444,248 C 460,266 478,271 504,273';
const HAN_RIVER_PATH =
  'M 102,40 C 136,54 168,66 196,86 C 222,104 244,118 268,144 C 290,168 302,196 322,212 C 344,226 368,218 392,212';

type CityStat = {
  city: string;
  active: HomeSchoolItem[];
  total: number;
  publicCount: number;
  privateCount: number;
  planTotal: number;
  publicPlan: number;
};

function getRegionFill(stat: CityStat | undefined, lens: MapLens, isSelected: boolean): string {
  const count = stat?.active.length ?? 0;
  if (count <= 0) return 'var(--c-surface)';

  if (lens === 'public') {
    const pub = stat?.publicCount ?? 0;
    if (pub <= 0) return 'var(--c-surface)';
    if (isSelected) return 'color-mix(in srgb, var(--c-emerald) 64%, var(--c-card))';
    if (pub >= 3) return 'color-mix(in srgb, var(--c-emerald) 44%, var(--c-card))';
    if (pub >= 2) return 'color-mix(in srgb, var(--c-emerald) 26%, var(--c-card))';
    return 'color-mix(in srgb, var(--c-emerald) 14%, var(--c-card))';
  }

  if (lens === 'quota') {
    const quota = stat?.planTotal ?? 0;
    if (isSelected) return 'color-mix(in srgb, var(--c-accent) 68%, var(--c-card))';
    if (quota >= 10000) return 'color-mix(in srgb, var(--c-accent) 50%, var(--c-card))';
    if (quota >= 2500) return 'color-mix(in srgb, var(--c-accent) 28%, var(--c-card))';
    if (quota >= 1500) return 'color-mix(in srgb, var(--c-accent) 18%, var(--c-card))';
    return 'color-mix(in srgb, var(--c-accent) 11%, var(--c-card))';
  }

  if (isSelected) return 'color-mix(in srgb, var(--c-map-base) 68%, var(--c-card))';
  if (count >= 10) return 'color-mix(in srgb, var(--c-map-base) 48%, var(--c-card))';
  if (count >= 3) return 'color-mix(in srgb, var(--c-map-base) 26%, var(--c-card))';
  return 'color-mix(in srgb, var(--c-map-base) 13%, var(--c-card))';
}

function formatCompactQuota(n: number, isEn: boolean): string {
  if (n >= 10000) return isEn ? `${(n / 1000).toFixed(1)}k` : `${(n / 10000).toFixed(1)}万`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function HubeiSchoolMap({ schools }: { schools: HomeSchoolItem[] }) {
  const router = useRouter();
  const { t, fmt, isEn, trSchool, trJuniorMajor } = useI18n();
  const { juniorMajor, enabled: hasJunior, readySummary, bySchool } = useEligibleSummary();
  const [selectedCity, setSelectedCity] = useState<string>('武汉市');
  const [lens, setLens] = useState<MapLens>('schools');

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

  const activeRegion: HubeiRegionPath =
    HUBEI_REGIONS.find((r) => r.schoolCity === selectedCity) ??
    HUBEI_REGIONS.find((r) => r.schoolCity === '武汉市') ??
    HUBEI_REGIONS[0];
  const currentStat = cityStats.get(activeRegion.schoolCity);
  const currentActiveCount = currentStat?.active.length ?? 0;
  const currentSharePct = currentStat
    ? Math.round((currentStat.planTotal / provinceTotals.totalSeats) * 1000) / 10
    : 0;

  const eligibleInCityCount = useMemo(() => {
    if (!hasJunior || !readySummary || !currentStat) return 0;
    return currentStat.active.filter((s) => bySchool.has(s.id)).length;
  }, [hasJunior, readySummary, currentStat, bySchool]);

  const visibleSchools = currentStat ? currentStat.active.slice(0, 4) : [];
  const hiddenCount = currentStat ? Math.max(0, currentStat.active.length - visibleSchools.length) : 0;
  const lensStrokeColor = lens === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)';

  return (
    <div className="space-y-3">
      {/* 开放式画布节头：标题 + 极简维度切页 */}
      <div className="section-head">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
            {t('高校地理分布', 'Geographic Distribution')}
          </h2>
          <span className="tnum text-xs text-[var(--c-muted-fg)]">
            {lens === 'public'
              ? t(`10 市 · ${provinceTotals.publicSchools} 公办`, `10 cities · ${provinceTotals.publicSchools} Pub`)
              : t(`11 市 · ${provinceTotals.activeSchools} 校`, `11 cities · ${provinceTotals.activeSchools} schools`)}
          </span>
        </div>

        <div role="tablist" aria-label={t('地图数据维度', 'Map data lens')} className="flex items-center gap-1">
          {(
            [
              { value: 'schools', label: t('高校数', 'Schools') },
              { value: 'quota', label: t('计划数', 'Quota') },
              { value: 'public', label: t('公办', 'Public') },
            ] as const
          ).map((item) => {
            const active = lens === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLens(item.value)}
                className={cn(
                  'cursor-pointer rounded-sm px-2 py-1 text-xs transition-colors',
                  active
                    ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                    : 'text-[var(--c-muted-fg)] hover:text-[var(--c-fg)]',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 极净扁平地图白卡 + 下方固定详情坞 */}
      <div className="civic-card overflow-hidden">
        <div className="relative flex items-center justify-center px-3 py-4 sm:px-5 sm:py-5">
          {/* 右上极简色阶条 */}
          <div
            aria-hidden
            className="tnum pointer-events-none absolute top-3 right-4 z-10 hidden items-center gap-1.5 text-xs text-[var(--c-muted-fg)] sm:flex"
          >
            <span>{t('少', 'Low')}</span>
            <span className="inline-flex items-center gap-0.5">
              {[0, 14, 30, 56].map((pct) => (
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
          </div>

          <svg
            viewBox={`0 0 ${HUBEI_MAP_VIEWBOX.width} ${HUBEI_MAP_VIEWBOX.height}`}
            role="img"
            aria-label={t('湖北省 17 地市普通专升本在招高校分布图', 'Flat choropleth map of Hubei transfer exam universities across 17 divisions')}
            className="block h-auto w-full max-w-[460px] select-none"
          >
            <defs>
              <clipPath id="hubei-flat-clip">
                <path d={HUBEI_PROVINCE_OUTLINE} />
              </clipPath>
            </defs>

            {/* 17 地市扁平行政区划 */}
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
                    strokeWidth="1.25"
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
                      if (count > 0) setSelectedCity(region.schoolCity);
                    }}
                    onFocus={() => {
                      if (count > 0) setSelectedCity(region.schoolCity);
                    }}
                    onClick={() => {
                      if (count > 0) setSelectedCity(region.schoolCity);
                    }}
                    onDoubleClick={() => {
                      if (count > 0) {
                        router.push(`/schools/?city=${encodeURIComponent(region.schoolCity)}`);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && count > 0) {
                        e.preventDefault();
                        router.push(`/schools/?city=${encodeURIComponent(region.schoolCity)}`);
                      } else if (e.key === ' ' && count > 0) {
                        e.preventDefault();
                        setSelectedCity(region.schoolCity);
                      }
                    }}
                    className={cn(
                      'outline-none transition-[fill] duration-200 ease-out',
                      count > 0 ? 'cursor-pointer' : 'cursor-default',
                    )}
                  />
                );
              })}
            </g>

            {/* 极淡长江与汉江单线脉络 */}
            <g clipPath="url(#hubei-flat-clip)" pointerEvents="none">
              <path
                d={YANGTZE_PATH}
                fill="none"
                stroke="var(--c-accent)"
                strokeWidth="1.15"
                strokeLinecap="round"
                opacity="0.22"
              />
              <path
                d={HAN_RIVER_PATH}
                fill="none"
                stroke="var(--c-accent)"
                strokeWidth="0.95"
                strokeLinecap="round"
                opacity="0.18"
              />
            </g>

            {/* 选中地市克制高亮描边 */}
            {currentActiveCount > 0 && (
              <path
                d={activeRegion.d}
                fill="none"
                stroke={lensStrokeColor}
                strokeWidth="1.6"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}

            {/* 简洁圆点与防重叠地市标注 */}
            <g pointerEvents="none">
              {HUBEI_REGIONS.map((region) => {
                const layout = (isEn ? CITY_LABEL_LAYOUT_EN : CITY_LABEL_LAYOUT_ZH)[region.schoolCity];
                const stat = cityStats.get(region.schoolCity);
                const count = stat?.active.length ?? 0;
                if (!layout || !stat || count <= 0) return null;

                const isSelected = region.schoolCity === activeRegion.schoolCity;
                const label = isEn ? region.shortEn : region.shortZh;
                const metricTag =
                  lens === 'quota'
                    ? formatCompactQuota(stat.planTotal, isEn)
                    : lens === 'public'
                      ? String(stat.publicCount)
                      : String(count);
                const dim = lens === 'public' && stat.publicCount === 0;

                return (
                  <g key={`node-${region.schoolCity}`} opacity={dim ? 0.35 : 1}>
                    {layout.leader && (
                      <line
                        x1={region.cx}
                        y1={region.cy}
                        x2={layout.lx + (layout.anchor === 'end' ? 4 : -4)}
                        y2={layout.ly - 4}
                        stroke="var(--c-muted-fg)"
                        strokeWidth="0.75"
                        opacity="0.4"
                      />
                    )}
                    <circle
                      cx={region.cx}
                      cy={region.cy}
                      r={isSelected ? 4 : count >= 10 ? 3.5 : 2.6}
                      fill={isSelected ? lensStrokeColor : 'var(--c-navy)'}
                      stroke="var(--c-card)"
                      strokeWidth="1.2"
                    />
                    <text
                      x={layout.lx}
                      y={layout.ly}
                      textAnchor={layout.anchor}
                      fontSize="11.5"
                      fontWeight={isSelected ? '700' : '500'}
                      stroke="var(--c-card)"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                      paintOrder="stroke"
                      fill={isSelected ? lensStrokeColor : 'var(--c-fg)'}
                      opacity={isSelected ? 1 : 0.85}
                    >
                      {label} {metricTag}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* 移动端地市横向快选条 */}
        <div
          role="tablist"
          aria-label={t('按地市切换招生高校', 'Select city')}
          className="scroll-x-thin flex flex-nowrap items-center gap-1.5 border-t border-[var(--c-border)] px-4 py-2 sm:hidden"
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
                  'tnum inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm px-2.5 text-xs font-medium transition-colors',
                  isSelected
                    ? 'bg-[var(--c-navy)] text-white dark:bg-[var(--c-accent)]'
                    : 'bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
                )}
              >
                <span>{isEn ? region.shortEn : region.shortZh}</span>
                <span className={isSelected ? 'opacity-85' : 'text-[var(--c-muted-fg)]'}>{badgeVal}</span>
              </button>
            );
          })}
        </div>

        {/* 固定下方城市详情坞（全端一致，零悬浮遮挡） */}
        <div className="tnum border-t border-[var(--c-border)] bg-[var(--c-bg)]/60 px-4 py-3.5 sm:px-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <strong className="text-sm font-semibold text-[var(--c-fg)]">
                {isEn ? activeRegion.shortEn : activeRegion.name}
              </strong>
              <span className="text-xs text-[var(--c-fg-sub)]">
                {t(
                  `${currentActiveCount} 校（公办 ${currentStat?.publicCount ?? 0} / 民办 ${currentStat?.privateCount ?? 0}）· 计划 ${fmt(currentStat?.planTotal)}（占 ${currentSharePct}%）`,
                  `${currentActiveCount} schools (${currentStat?.publicCount ?? 0} Pub / ${currentStat?.privateCount ?? 0} Pri) · ${fmt(currentStat?.planTotal)} (${currentSharePct}%)`,
                )}
              </span>
              {hasJunior && readySummary && currentActiveCount > 0 && (
                <span className="text-xs font-medium text-[var(--c-accent)]">
                  {t(
                    `${juniorMajor}可报 ${eligibleInCityCount} 校`,
                    `${eligibleInCityCount} eligible (${trJuniorMajor(juniorMajor)})`,
                  )}
                </span>
              )}
            </div>

            {currentActiveCount > 0 && (
              <Link
                href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                className="group inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
              >
                <span>{t('全部', 'View all')}</span>
                <ChevronRight size={13} strokeWidth={2} aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>

          {visibleSchools.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {visibleSchools.map((s) => {
                const isEligible = hasJunior && readySummary && bySchool.has(s.id);
                return (
                  <Link
                    key={s.id}
                    href={`/schools/${s.id}`}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border bg-[var(--c-card)] py-1 pr-2.5 pl-1.5 text-xs font-medium text-[var(--c-fg)] transition-colors hover:border-[var(--c-accent)]/50 hover:text-[var(--c-accent)]',
                      isEligible ? 'border-[var(--c-accent)]/40' : 'border-[var(--c-border)]',
                    )}
                  >
                    <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="xs" className="h-4 w-4" />
                    <span className="whitespace-nowrap">{trSchool(s.name)}</span>
                  </Link>
                );
              })}
              {hiddenCount > 0 && (
                <Link
                  href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                  className="inline-flex items-center rounded-sm px-2 py-1 text-xs font-medium text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-accent)]"
                >
                  +{hiddenCount}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
