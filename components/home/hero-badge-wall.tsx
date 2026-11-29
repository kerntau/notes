'use client';

// 首页门户横幅「纯净校徽漂流墙」：
// 零卡片嵌套，48 所湖北在招高校真实圆形校徽微倾错位缓慢浮游；
// 采用唯一常驻 GPU 磁吸滑翔浮标（非多实例 Tooltip），在相邻校徽间丝滑滑行零卡顿。

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { withBase } from '@/lib/zsb/base-path';
import { cn } from '@/components/ui/cn';

export type WallSchoolItem = {
  id: string;
  name: string;
  badge: string | null;
  type: string | null;
};

type TipState = {
  visible: boolean;
  x: number;
  y: number;
  below: boolean;
  school: WallSchoolItem | null;
};

/** 公办与民办均匀穿插后拆分为指定行数，让每一行的视觉重心与徽章色系均衡。 */
function splitIntoRows(schools: WallSchoolItem[], rowCount: number): WallSchoolItem[][] {
  const pub = schools.filter((s) => s.type === '公办');
  const pri = schools.filter((s) => s.type !== '公办');
  const mixed: WallSchoolItem[] = [];
  const maxLen = Math.max(pub.length, pri.length);
  for (let i = 0; i < maxLen; i++) {
    if (pub[i]) mixed.push(pub[i]);
    if (pri[i]) mixed.push(pri[i]);
  }
  const rows: WallSchoolItem[][] = Array.from({ length: rowCount }, () => []);
  mixed.forEach((item, idx) => {
    rows[idx % rowCount].push(item);
  });
  return rows;
}

function BadgeOrb({
  school,
  compact = false,
  tabIndex,
  onHover,
}: {
  school: WallSchoolItem;
  compact?: boolean;
  tabIndex?: number;
  onHover?: (school: WallSchoolItem, el: HTMLElement) => void;
}) {
  const isPublic = school.type === '公办';
  const src = withBase(school.badge ?? `/badges/${school.id}.jpg`);
  const webpSrc = /\.(?:jpe?g|png)$/i.test(src) ? src.replace(/\.(?:jpe?g|png)$/i, '.webp') : null;

  return (
    <Link
      href={`/schools/${school.id}`}
      tabIndex={tabIndex}
      aria-label={`${school.name}（${school.type ?? '本科'}）`}
      onMouseEnter={onHover ? (e) => onHover(school, e.currentTarget) : undefined}
      onFocus={onHover ? (e) => onHover(school, e.currentTarget) : undefined}
      className={cn(
        'badge-orb relative inline-flex shrink-0 items-center justify-center overflow-hidden p-[2px]',
        isPublic && 'badge-orb-public',
        compact ? 'h-9 w-9' : 'h-12 w-12',
      )}
    >
      <picture className="h-full w-full">
        {webpSrc && <source srcSet={webpSrc} type="image/webp" />}
        <img
          src={src}
          alt={`${school.name}校徽`}
          loading="lazy"
          decoding="async"
          className="h-full w-full rounded-full object-contain select-none"
        />
      </picture>
    </Link>
  );
}

function DriftRow({
  items,
  direction,
  durationSec,
  compact = false,
  offsetClass,
  opacityClass,
  onHover,
}: {
  items: WallSchoolItem[];
  direction: 'left' | 'right';
  durationSec: number;
  compact?: boolean;
  offsetClass?: string;
  opacityClass?: string;
  onHover?: (school: WallSchoolItem, el: HTMLElement) => void;
}) {
  if (items.length === 0) return null;
  const gapCls = compact ? 'gap-3 pr-3' : 'gap-4 pr-4';

  return (
    <div className={cn('badge-drift-row py-1.5', offsetClass, opacityClass)}>
      <div
        className={cn(
          'badge-drift-track',
          direction === 'left' ? 'badge-drift-left' : 'badge-drift-right',
        )}
        style={{ '--drift-dur': `${durationSec}s` } as React.CSSProperties}
      >
        <div className={cn('flex shrink-0 items-center', gapCls)}>
          {items.map((s) => (
            <BadgeOrb key={`a-${s.id}`} school={s} compact={compact} onHover={onHover} />
          ))}
        </div>
        <div aria-hidden className={cn('flex shrink-0 items-center', gapCls)}>
          {items.map((s) => (
            <BadgeOrb key={`b-${s.id}`} school={s} compact={compact} tabIndex={-1} onHover={onHover} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** 桌面端右侧纯净圆形校徽漂流墙 + 单实例 GPU 磁吸滑翔浮标。 */
export function HeroBadgeWallDesktop({ schools }: { schools: WallSchoolItem[] }) {
  const { trSchoolType } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<TipState>({ visible: false, x: 0, y: 0, below: false, school: null });

  const rows = splitIntoRows(schools, 4);
  const configs: { dir: 'left' | 'right'; dur: number; offset: string; opacity: string }[] = [
    { dir: 'left', dur: 58, offset: '-ml-6', opacity: 'opacity-80' },
    { dir: 'right', dur: 64, offset: 'ml-4', opacity: 'opacity-100' },
    { dir: 'left', dur: 60, offset: '-ml-3', opacity: 'opacity-100' },
    { dir: 'right', dur: 68, offset: 'ml-6', opacity: 'opacity-80' },
  ];

  const handleHover = useCallback((school: WallSchoolItem, el: HTMLElement) => {
    const host = hostRef.current;
    if (!host) return;
    const hr = host.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const rawX = er.left - hr.left + er.width / 2;
    const clampedX = Math.max(88, Math.min(hr.width - 88, rawX));
    const topSpace = er.top - hr.top;
    const below = topSpace < 44;
    const y = below ? er.bottom - hr.top + 10 : topSpace - 10;
    setTip({ visible: true, x: clampedX, y, below, school });
  }, []);

  const handleLeave = useCallback(() => {
    setTip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const isPublic = tip.school?.type === '公办';

  return (
    <div
      ref={hostRef}
      aria-label="湖北省在招高校校徽漂流墙"
      onMouseLeave={handleLeave}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) handleLeave();
      }}
      className="pointer-events-auto absolute inset-y-0 right-0 z-[5] hidden w-[52%] lg:block xl:w-[56%]"
    >
      {/* 内层负责羽化蒙版与微倾裁切，外层承载不被蒙版裁切的磁吸浮标 */}
      <div className="badge-wall-stage flex h-full w-full items-center overflow-hidden">
        <div className="badge-wall-tilt flex w-full flex-col justify-center gap-2.5">
          {rows.map((row, idx) => (
            <DriftRow
              key={idx}
              items={row}
              direction={configs[idx].dir}
              durationSec={configs[idx].dur}
              offsetClass={configs[idx].offset}
              opacityClass={configs[idx].opacity}
              onHover={handleHover}
            />
          ))}
        </div>
      </div>

      {/* 单实例常驻磁吸浮标：校徽间平滑滑翔、永不闪烁重建 */}
      <div
        role="tooltip"
        aria-hidden={!tip.visible}
        className="badge-float-tip pointer-events-none absolute top-0 left-0 z-20 rounded-md px-3 py-1.5 whitespace-nowrap"
        style={{
          opacity: tip.visible ? 1 : 0,
          transform: tip.below
            ? `translate3d(${tip.x}px, ${tip.y + (tip.visible ? 0 : -4)}px, 0) translate(-50%, 0)`
            : `translate3d(${tip.x}px, ${tip.y + (tip.visible ? 0 : 4)}px, 0) translate(-50%, -100%)`,
        }}
      >
        {tip.school && (
          <div className="flex items-center gap-2 text-xs leading-none">
            <span className="font-semibold text-white">{tip.school.name}</span>
            {tip.school.type && (
              <span
                className={cn(
                  'rounded-sm px-1.5 py-0.5 font-medium',
                  isPublic ? 'bg-amber-400/20 text-[var(--c-banner-gold)]' : 'bg-white/15 text-white/80',
                )}
              >
                {trSchoolType(tip.school.type)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** 移动端 / 平板底部单行纯净圆徽漂流带。 */
export function HeroBadgeWallMobile({ schools }: { schools: WallSchoolItem[] }) {
  const rows = splitIntoRows(schools, 1);

  return (
    <div
      aria-label="湖北省在招高校校徽墙"
      className="badge-wall-mask-mobile mt-5 overflow-hidden pt-1 lg:hidden"
    >
      <DriftRow items={rows[0]} direction="left" durationSec={76} compact />
    </div>
  );
}
