'use client';

// 真实高校校徽组件 + 203 专业 / 14 门类独立精雕渐变微立体 SVG 图标组件。
// 图标以独立静态 SVG 存放在 public/icons/ 下，按需懒加载，零 JS bundle 膨胀。

import { useEffect, useState } from 'react';
import { withBase } from '@/lib/zsb/base-path';
import { CATEGORY_ICON_SLUG, MAJOR_ICON_ID_BY_NAME } from '@/lib/zsb/major-icon-map';
import { cn } from './cn';

function fallbackAbbr(name: string): string {
  const clean = name.trim().replace(/^(湖北|武汉)/, '');
  return (clean.length >= 2 ? clean : name.trim()).slice(0, 2);
}

/** 高校真实校徽组件：加载 public/badges/<schoolId>.jpg，加载失败自动降级。 */
export function SchoolEmblem({
  schoolId,
  badge,
  name,
  type,
  size = 'md',
  className,
}: {
  schoolId?: string | null;
  badge?: string | null;
  name: string;
  type?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const src = badge
    ? withBase(badge)
    : schoolId
      ? withBase(`/badges/${schoolId}.jpg`)
      : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const box =
    size === 'xs' ? 'h-6 w-6'
      : size === 'sm' ? 'h-8 w-8'
        : size === 'lg' ? 'h-12 w-12'
          : size === 'xl' ? 'h-16 w-16'
            : 'h-9 w-9';

  const pad =
    size === 'xs' ? 'p-[1px]'
      : size === 'sm' ? 'p-[2px]'
        : size === 'xl' ? 'p-1'
          : 'p-[2px]';

  if (src && !failed) {
    return (
      <span
        className={cn(
          'relative inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--c-border)] bg-[var(--c-card)] align-middle leading-none select-none',
          box,
          pad,
          className,
        )}
      >
        <img
          src={src}
          alt={`${name}校徽`}
          decoding="async"
          onError={() => setFailed(true)}
          className="block h-full w-full rounded-full object-contain object-center"
        />
      </span>
    );
  }

  const isPublic = type === '公办';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex aspect-square shrink-0 items-center justify-center rounded-full border align-middle font-semibold leading-none tracking-tight select-none',
        box,
        size === 'xs' ? 'text-[9px]' : size === 'xl' ? 'text-sm' : 'text-[11px]',
        isPublic
          ? 'border-[var(--c-emerald)]/30 bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]'
          : 'border-[var(--c-border-strong)] bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
        className,
      )}
    >
      {fallbackAbbr(name)}
    </span>
  );
}

/** 学科门类微立体图标（用于专业库顶部 14 门类筛选胶囊）。 */
export function CategoryGlyph({
  category,
  size = 16,
}: {
  category: string;
  size?: number;
  active?: boolean;
}) {
  const slug = CATEGORY_ICON_SLUG[category] ?? 'literature';
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden
        className="inline-flex shrink-0 items-center justify-center rounded-[4px] bg-[var(--c-accent-soft)] text-[9px] font-bold text-[var(--c-accent)] select-none"
        style={{ width: size, height: size }}
      >
        {category.slice(0, 1)}
      </span>
    );
  }

  return (
    <img
      src={withBase(`/icons/categories/${slug}.svg`)}
      alt=""
      aria-hidden
      width={size}
      height={size}
      decoding="async"
      onError={() => setFailed(true)}
      className="block shrink-0 rounded-[4px] select-none"
      style={{ width: size, height: size }}
    />
  );
}

/** 本科专业专属渐变微立体图标：203 个本科专业一专业一专属 SVG，零重复；弱网失败自动降级字标。 */
export function MajorCategoryBadge({
  majorId,
  name,
  category,
  size = 'md',
  className,
}: {
  majorId?: string | null;
  name?: string | null;
  category?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const resolvedId = majorId || (name ? MAJOR_ICON_ID_BY_NAME[name.trim()] : undefined);
  const catSlug = category ? CATEGORY_ICON_SLUG[category] : undefined;
  const src = resolvedId
    ? withBase(`/icons/majors/${resolvedId}.svg`)
    : withBase(`/icons/categories/${catSlug ?? 'literature'}.svg`);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const px = size === 'xs' ? 22 : size === 'sm' ? 26 : size === 'lg' ? 44 : 36;
  const boxCls =
    size === 'xs' ? 'h-[22px] w-[22px]'
      : size === 'sm' ? 'h-[26px] w-[26px]'
        : size === 'lg' ? 'h-11 w-11'
          : 'h-9 w-9';

  if (failed) {
    const ch = (name || category || '专').trim().slice(0, 1);
    return (
      <span
        aria-hidden
        className={cn(
          'inline-flex aspect-square shrink-0 items-center justify-center rounded-md bg-[var(--c-accent-soft)] font-bold text-[var(--c-accent)] select-none',
          size === 'xs' ? 'text-[10px]' : size === 'lg' ? 'text-sm' : 'text-xs',
          boxCls,
          className,
        )}
      >
        {ch}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden
      width={px}
      height={px}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('block aspect-square shrink-0 select-none', boxCls, className)}
    />
  );
}
