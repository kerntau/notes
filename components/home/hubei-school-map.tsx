'use client';

// 湖北省 17 地市真实行政区划专升本高校分布图（Choropleth 分级着色 + 真实地理边界 + 交互城市面板）：
// 基于等角投影生成的静态 SVG 边界数据，零运行时外部请求，支持亮/暗模式与键盘交互。

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { cn } from '@/components/ui/cn';
import {
  HUBEI_MAP_VIEWBOX,
  HUBEI_PROVINCE_OUTLINE,
  HUBEI_REGIONS,
  type HubeiRegionPath,
} from './hubei-map-paths';
import type { HomeSchoolItem } from './home-school-board';

type LabelPlacement = {
  /** 锚点坐标偏移（在真实地市重心/中心基础上微调，避免鄂东密集区标签压线或重叠） */
  lx: number;
  ly: number;
  anchor: 'start' | 'middle' | 'end';
  /** 是否绘制短引线指向城市坐标点 */
  leader?: boolean;
};

// 针对 11 个有专升本招生高校的地市分别校对中文/英文文字标注位置（基于 520×343 真实投影坐标系，彻底杜绝压线与右缘裁切）
const CITY_LABEL_LAYOUT_ZH: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 62, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 100, anchor: 'middle' },
  恩施州: { lx: 90, ly: 229, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 189, anchor: 'middle' },
  荆门市: { lx: 280, ly: 164, anchor: 'middle' },
  荆州市: { lx: 266, ly: 274, anchor: 'middle' },
  孝感市: { lx: 356, ly: 156, anchor: 'end', leader: true },
  武汉市: { lx: 392, ly: 196, anchor: 'middle' },
  黄冈市: { lx: 468, ly: 194, anchor: 'middle' },
  黄石市: { lx: 472, ly: 268, anchor: 'start', leader: true },
  咸宁市: { lx: 382, ly: 304, anchor: 'middle' },
};

const CITY_LABEL_LAYOUT_EN: Record<string, LabelPlacement> = {
  十堰市: { lx: 147, ly: 62, anchor: 'middle' },
  襄阳市: { lx: 243, ly: 100, anchor: 'middle' },
  恩施州: { lx: 88, ly: 229, anchor: 'middle' },
  宜昌市: { lx: 186, ly: 189, anchor: 'middle' },
  荆门市: { lx: 272, ly: 168, anchor: 'end' },
  荆州市: { lx: 262, ly: 278, anchor: 'middle' },
  孝感市: { lx: 362, ly: 146, anchor: 'middle', leader: true },
  武汉市: { lx: 392, ly: 196, anchor: 'middle' },
  黄冈市: { lx: 506, ly: 194, anchor: 'end' },
  黄石市: { lx: 506, ly: 282, anchor: 'end', leader: true },
  咸宁市: { lx: 382, ly: 312, anchor: 'middle' },
};

type CityStat = {
  city: string;
  active: HomeSchoolItem[];
  total: number;
  publicCount: number;
  privateCount: number;
  planTotal: number;
};

function getRegionFill(activeCount: number, isSelected: boolean): string {
  if (activeCount <= 0) {
    return isSelected ? 'var(--c-border)' : 'var(--c-surface)';
  }
  if (activeCount >= 10) {
    return isSelected
      ? 'color-mix(in srgb, var(--c-accent) 82%, var(--c-card))'
      : 'color-mix(in srgb, var(--c-accent) 68%, var(--c-card))';
  }
  if (activeCount >= 3) {
    return isSelected
      ? 'color-mix(in srgb, var(--c-accent) 44%, var(--c-card))'
      : 'color-mix(in srgb, var(--c-accent) 30%, var(--c-card))';
  }
  return isSelected
    ? 'color-mix(in srgb, var(--c-accent) 28%, var(--c-card))'
    : 'color-mix(in srgb, var(--c-accent) 14%, var(--c-card))';
}

export function HubeiSchoolMap({ schools }: { schools: HomeSchoolItem[] }) {
  const { t, fmt, isEn, trSchool } = useI18n();
  const [selectedCity, setSelectedCity] = useState<string>('武汉市');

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
      };
      entry.total += 1;
      if (s.isActive2026) {
        entry.active.push(s);
        if (s.type === '公办') entry.publicCount += 1;
        else entry.privateCount += 1;
        entry.planTotal += s.latestPlan ?? 0;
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

  const activeTotal = useMemo(() => schools.filter((s) => s.isActive2026).length, [schools]);
  const activeRegions = useMemo(
    () =>
      HUBEI_REGIONS
        .map((region) => ({ region, count: cityStats.get(region.schoolCity)?.active.length ?? 0 }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count),
    [cityStats],
  );
  const activeRegion: HubeiRegionPath =
    HUBEI_REGIONS.find((r) => r.schoolCity === selectedCity) ??
    HUBEI_REGIONS.find((r) => r.schoolCity === '武汉市') ??
    HUBEI_REGIONS[0];
  const currentStat = cityStats.get(activeRegion.schoolCity);
  const currentActiveCount = currentStat?.active.length ?? 0;

  return (
    <div className="min-w-0 border-t-2 border-[var(--c-fg)] bg-[var(--c-card)]">
      {/* 顶部标题栏 + 简洁比例色阶图例 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-semibold tracking-wide text-[var(--c-fg)]">
            {t('湖北省 17 地市招生高校分布', 'Hubei 17-City Admissions Map')}
          </span>
          <span className="tnum text-xs text-[var(--c-muted-fg)]">
            {t(`11 市在招 ${activeTotal} 校`, `${activeTotal} active in 11 cities`)}
          </span>
        </div>

        {/* 克制 4 档分级色阶图例 */}
        <div className="tnum flex items-center gap-2.5 text-xs text-[var(--c-muted-fg)]" aria-hidden>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-[1px] border border-[var(--c-border-strong)] bg-[var(--c-surface)]" />
            <span>0</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[1px]"
              style={{ backgroundColor: 'color-mix(in srgb, var(--c-accent) 18%, var(--c-card))' }}
            />
            <span>1–2</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[1px]"
              style={{ backgroundColor: 'color-mix(in srgb, var(--c-accent) 34%, var(--c-card))' }}
            />
            <span>3–4</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[1px]"
              style={{ backgroundColor: 'color-mix(in srgb, var(--c-accent) 70%, var(--c-card))' }}
            />
            <span>28</span>
          </span>
        </div>
      </div>

      {/* 真实湖北省 17 地市行政区划 SVG 画布 */}
      <div className="relative overflow-hidden border-x border-[var(--c-border)] bg-[var(--c-card)] px-2 pt-2 pb-1">
        <svg
          viewBox={`0 0 ${HUBEI_MAP_VIEWBOX.width} ${HUBEI_MAP_VIEWBOX.height}`}
          role="img"
          aria-label={t('湖北省 17 地市普通专升本在招高校真实行政区划分布图', 'Choropleth map of Hubei transfer exam universities across 17 administrative divisions')}
          className="block h-auto w-full select-none"
        >
          {/* 极浅经纬坐标参考线 */}
          <g stroke="var(--c-border)" strokeWidth="0.6" opacity="0.65">
            <line x1="0" y1="86" x2="520" y2="86" />
            <line x1="0" y1="172" x2="520" y2="172" />
            <line x1="0" y1="258" x2="520" y2="258" />
            <line x1="130" y1="0" x2="130" y2="343" />
            <line x1="260" y1="0" x2="260" y2="343" />
            <line x1="390" y1="0" x2="390" y2="343" />
          </g>

          {/* 真实经纬刻度边注 */}
          <g fill="var(--c-muted-fg)" fontSize="12" opacity="0.72">
            <text x="10" y="20">33°N</text>
            <text x="10" y="332">29°N</text>
            <text x="510" y="20" textAnchor="end">116°E</text>
          </g>

          {/* 1. 湖北省外廓微妙立体底衬 */}
          <path
            d={HUBEI_PROVINCE_OUTLINE}
            fill="none"
            stroke="var(--c-border-strong)"
            strokeWidth="3.2"
            strokeLinejoin="round"
            opacity="0.45"
          />

          {/* 2. 17 个真实地市级行政区划填色与交互层 */}
          <g>
            {HUBEI_REGIONS.map((region) => {
              const stat = cityStats.get(region.schoolCity);
              const count = stat?.active.length ?? 0;
              const isSelected = region.schoolCity === activeRegion.schoolCity;
              const fill = getRegionFill(count, isSelected);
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
                      ? t(`${region.name}，${count} 所在招高校`, `${region.shortEn}, ${count} active universities`)
                      : t(`${region.name}，暂无专升本招生高校`, `${region.shortEn}, no active transfer universities`)
                  }
                  aria-pressed={isSelected}
                  onMouseEnter={() => setSelectedCity(region.schoolCity)}
                  onFocus={() => setSelectedCity(region.schoolCity)}
                  onClick={() => setSelectedCity(region.schoolCity)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCity(region.schoolCity);
                    }
                  }}
                  className="cursor-pointer transition-[fill] duration-150 outline-none"
                />
              );
            })}
          </g>

          {/* 3. 湖北省外边界锐利轮廓线 */}
          <path
            d={HUBEI_PROVINCE_OUTLINE}
            fill="none"
            stroke="var(--c-fg-sub)"
            strokeWidth="1.15"
            strokeLinejoin="round"
            pointerEvents="none"
            opacity="0.65"
          />

          {/* 4. 当前选中地市的置顶高亮描边 */}
          <path
            d={activeRegion.d}
            fill="none"
            stroke="var(--c-fg)"
            strokeWidth="1.8"
            strokeLinejoin="round"
            pointerEvents="none"
          />

          {/* 5. 11 个在招地市的精确坐标锚点与防遮挡标注 */}
          <g pointerEvents="none">
            {HUBEI_REGIONS.map((region) => {
              const layout = (isEn ? CITY_LABEL_LAYOUT_EN : CITY_LABEL_LAYOUT_ZH)[region.schoolCity];
              const stat = cityStats.get(region.schoolCity);
              const count = stat?.active.length ?? 0;
              if (!layout || count <= 0) return null;

              const isSelected = region.schoolCity === activeRegion.schoolCity;
              const isWuhan = region.schoolCity === '武汉市';
              const dotR = isWuhan ? 6 : count >= 3 ? 4.2 : 3.2;
              const label = isEn ? region.shortEn : region.shortZh;

              return (
                <g key={`lbl-${region.schoolCity}`}>
                  {layout.leader && (
                    <line
                      x1={region.cx}
                      y1={region.cy}
                      x2={layout.lx + (layout.anchor === 'end' ? 4 : -4)}
                      y2={layout.ly - 4}
                      stroke={isSelected ? 'var(--c-fg)' : 'var(--c-fg-sub)'}
                      strokeWidth="0.9"
                      opacity="0.75"
                    />
                  )}

                  {isSelected && (
                    <circle
                      cx={region.cx}
                      cy={region.cy}
                      r={dotR + 4}
                      fill="none"
                      stroke={isWuhan ? 'var(--c-card)' : 'var(--c-accent)'}
                      strokeWidth="1.6"
                    />
                  )}

                  <circle
                    cx={region.cx}
                    cy={region.cy}
                    r={dotR}
                    fill={isWuhan ? 'var(--c-card)' : isSelected ? 'var(--c-accent)' : 'var(--c-fg)'}
                    stroke={isWuhan ? 'var(--c-accent)' : 'var(--c-card)'}
                    strokeWidth={isWuhan ? 2 : 1.3}
                  />

                  {/* 文字光晕底描边，确保跨色块/边界线依然清晰锐利 */}
                  <text
                    x={layout.lx}
                    y={layout.ly}
                    textAnchor={layout.anchor}
                    fontSize="12"
                    fontWeight={isSelected || isWuhan ? '700' : '500'}
                    stroke="var(--c-card)"
                    strokeWidth="4.4"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    fill={isWuhan ? 'var(--c-fg)' : isSelected ? 'var(--c-accent)' : 'var(--c-fg)'}
                  >
                    {label} {count}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* 移动端触控友好地市快选条：省去手指点选鄂东细小地市多边形的困难 */}
      <div
        role="tablist"
        aria-label={t('按地市切换招生高校', 'Select city')}
        className="scroll-x-thin flex flex-nowrap items-center gap-1.5 border-x border-t border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2 sm:hidden"
      >
        {activeRegions.map(({ region, count }) => {
          const isSelected = region.schoolCity === activeRegion.schoolCity;
          return (
            <button
              key={region.schoolCity}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCity(region.schoolCity)}
              className={cn(
                'tnum inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium transition-colors',
                isSelected
                  ? 'border-[var(--c-fg)] bg-[var(--c-fg)] text-[var(--c-card)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
              )}
            >
              <span>{isEn ? region.shortEn : region.shortZh}</span>
              <span className={isSelected ? 'opacity-80' : 'text-[var(--c-muted-fg)]'}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* 底部选中地市实录卡：公办/民办计划摘要 + 真实校徽高校直达 */}
      <div className="border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="tnum flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <strong className="font-semibold text-[var(--c-fg)]">
              {isEn ? activeRegion.shortEn : activeRegion.name}
            </strong>
            {currentActiveCount > 0 ? (
              <span className="text-xs text-[var(--c-fg-sub)]">
                {t(
                  `在招 ${currentActiveCount} 校（公办 ${currentStat?.publicCount ?? 0} / 民办 ${currentStat?.privateCount ?? 0}），2026 计划 ${fmt(currentStat?.planTotal)} 人`,
                  `${currentActiveCount} active (${currentStat?.publicCount ?? 0} Pub / ${currentStat?.privateCount ?? 0} Pri), ${fmt(currentStat?.planTotal)} seats`,
                )}
              </span>
            ) : (
              <span className="text-xs text-[var(--c-muted-fg)]">
                {t('该市暂无 2026 年普通专升本招生本科高校', 'No active transfer universities in 2026')}
              </span>
            )}
          </div>

          {currentActiveCount > 0 && (
            <Link
              href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
              className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
            >
              <span>{t('查看该市院校', 'View schools')}</span>
              <ChevronRight size={13} strokeWidth={2} aria-hidden />
            </Link>
          )}
        </div>

        {currentStat && currentStat.active.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {currentStat.active.slice(0, 4).map((s) => (
              <Link
                key={s.id}
                href={`/schools/${s.id}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-sm border border-[var(--c-border)] bg-[var(--c-card)] px-2 py-1 text-xs text-[var(--c-fg)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]',
                )}
              >
                <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type={s.type} size="xs" className="h-4 w-4" />
                <span className="max-w-[11em] truncate">{trSchool(s.name)}</span>
              </Link>
            ))}
            {currentStat.active.length > 4 && (
              <Link
                href={`/schools/?city=${encodeURIComponent(activeRegion.schoolCity)}`}
                className="px-1 text-xs text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-accent)]"
              >
                {t(`+${currentStat.active.length - 4} 校`, `+${currentStat.active.length - 4} more`)}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
