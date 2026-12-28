'use client';

import { useState } from 'react';
import { mediaUrl, withBase } from '@/lib/zsb/base-path';
import { CATEGORY_ICON_SLUG, MAJOR_ICON_ID_BY_NAME } from '@/lib/zsb/major-icon-map';
import { cn } from './cn';
import { BookOpen, School } from './icons';

// 图标会被本地离线缓存，改版时以版本号区分资源。
const ICON_VERSION = 2;

function useImageFallback(src: string | null) {
  const [unavailable, setUnavailable] = useState<string | null>(null);
  return { failed: src === unavailable, onError: () => setUnavailable(src) };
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
  const { failed, onError } = useImageFallback(src);

  const box =
    size === 'xs' ? 'h-6 w-6'
      : size === 'sm' ? 'h-8 w-8'
        : size === 'lg' ? 'h-12 w-12'
          : size === 'xl' ? 'h-16 w-16'
            : 'h-9 w-9';

  if (src && !failed) {
    return (
      <span
        className={cn(
          'relative inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--c-border)] bg-[var(--c-card)] align-middle leading-none select-none',
          box,
          size === 'xl' ? 'p-1' : 'p-px',
          className,
        )}
      >
        <img
          src={src}
          srcSet={schoolId && size !== 'xl' ? mediaUrl(schoolId + '-badge') + ' 1x' : undefined}
          loading={size === 'xl' ? 'eager' : 'lazy'}
          width={112}
          height={112}
          alt={`${name}校徽`}
          decoding="async"
          onError={onError}
          className={cn(
            'block h-full w-full object-contain object-center',
            // 武汉设计工程学院的横版标识左侧为校标，清单里优先显示图形部分。
            schoolId === 'sch_24gii9' ? 'origin-left scale-[2.36]' : 'rounded-full',
          )}
        />
      </span>
    );
  }

  const isPublic = type === '公办';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex aspect-square shrink-0 items-center justify-center rounded-full align-middle select-none',
        box,
        isPublic
          ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
          : 'bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
        className,
      )}
    >
      <School size="66%" />
    </span>
  );
}

/** 学科筛选中使用无衬底图标，保持与按钮选中态一致。 */
export function CategoryGlyph({
  category,
  size = 16,
  active,
}: {
  category: string;
  size?: number;
  active?: boolean;
}) {
  const slug = CATEGORY_ICON_SLUG[category];
  const src = slug ? withBase(`/icons/categories/${slug}.svg?v=${ICON_VERSION}`) : null;
  const { failed, onError } = useImageFallback(src);
  if (!src || failed) return <BookOpen size={size} />;

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      decoding="async"
      onError={onError}
      className={cn('block shrink-0 select-none', active && 'contrast-125')}
    />
  );
}

/** 优先展示具体专业，缺少图形时保留学科门类提示。 */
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
  const src = resolvedId ? withBase(`/icons/majors/${resolvedId}.svg?v=${ICON_VERSION}`) : null;
  const { failed, onError } = useImageFallback(src);
  const px = size === 'xs' ? 22 : size === 'sm' ? 26 : size === 'lg' ? 44 : 36;

  return (
    <span
      aria-hidden
      style={{ width: px, height: px }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center align-middle select-none',
        (!src || failed) && 'rounded-md bg-[var(--c-accent-soft)] text-[var(--c-accent)]',
        className,
      )}
    >
      {src && !failed ? (
        <img src={src} alt="" width={px} height={px} decoding="async" loading="lazy" onError={onError} />
      ) : (
        <CategoryGlyph category={category ?? ''} size={Math.round(px * 0.7)} />
      )}
    </span>
  );
}
