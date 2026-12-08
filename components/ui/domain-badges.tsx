'use client';

// 真实高校校徽组件 + 无外框双色实面（Duotone Filled）学科与专业定制 SVG 图标。
// 脱离 Lucide 单线框 + 淡彩方框的模板感，采用国内一线工具站常见的双色实面几何叠层风格。

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useUiSettings } from '@/lib/ui-settings';
import { withBase } from '@/lib/zsb/base-path';
import { cn } from './cn';

function fallbackAbbr(name: string, maxChars = 2): string {
  const clean = name.trim().replace(/^(湖北|武汉)/, '');
  return (clean.length >= maxChars ? clean : name.trim()).slice(0, maxChars);
}

function toWebpSrc(src: string | null): string | null {
  if (!src) return null;
  return /\.(?:jpe?g|png)$/i.test(src) ? src.replace(/\.(?:jpe?g|png)$/i, '.webp') : null;
}

/** 高校真实校徽组件：优先加载 WebP 校徽，失败自动降级原图或文字缩写。 */
export function SchoolEmblem({
  schoolId,
  badge,
  name,
  type,
  size = 'md',
  className,
  transitionName,
}: {
  schoolId?: string | null;
  badge?: string | null;
  name: string;
  type?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  /** View Transitions API 共享元素标识（仅在同页唯一的院校卡片/详情头图传入）。 */
  transitionName?: string;
}) {
  const { t, trSchool } = useI18n();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = badge
    ? withBase(badge)
    : schoolId
      ? withBase(`/badges/${schoolId}.jpg`)
      : null;
  const failed = Boolean(src && failedSrc === src);
  const webpSrc = toWebpSrc(src);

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
        style={transitionName ? { viewTransitionName: transitionName } : undefined}
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--c-border)] bg-white select-none',
          box,
          pad,
          className,
        )}
      >
        <picture className="h-full w-full">
          {webpSrc && <source srcSet={webpSrc} type="image/webp" />}
          <img
            src={src}
            alt={t(`${name}校徽`, `${trSchool(name)} emblem`)}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(src)}
            className="h-full w-full rounded-full object-contain"
          />
        </picture>
      </span>
    );
  }

  const isPublic = type === '公办';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-semibold select-none',
        box,
        size === 'xl' ? 'text-sm' : 'text-xs',
        isPublic
          ? 'border-[var(--c-emerald)]/50 bg-[var(--c-card)] text-[var(--c-emerald)]'
          : 'border-[var(--c-border-strong)] bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
        className,
      )}
    >
      {fallbackAbbr(name, size === 'xs' ? 1 : 2)}
    </span>
  );
}

type DuotoneGlyphId =
  | 'code'
  | 'chip'
  | 'gear'
  | 'build'
  | 'med'
  | 'heart'
  | 'finance'
  | 'briefcase'
  | 'chart'
  | 'book'
  | 'edu'
  | 'art'
  | 'law'
  | 'science'
  | 'leaf'
  | 'media';

type DuotoneSpec = {
  glyph: DuotoneGlyphId;
  primary: string;
  secondary: string;
};

const P = {
  blue: { primary: '#1c5bd6', secondary: '#bfd6ff' },
  cyan: { primary: '#0e7490', secondary: '#b9e8f2' },
  emerald: { primary: '#0f8564', secondary: '#b8eadb' },
  rose: { primary: '#d13b5c', secondary: '#fccbd6' },
  amber: { primary: '#d46b17', secondary: '#fde0be' },
  indigo: { primary: '#4e54c8', secondary: '#cfd3fb' },
  slate: { primary: '#3b4a63', secondary: '#cbd5e4' },
} as const;

const CATEGORY_SPEC: Record<string, DuotoneSpec> = {
  工学: { glyph: 'chip', ...P.blue },
  医学: { glyph: 'med', ...P.rose },
  管理学: { glyph: 'briefcase', ...P.amber },
  文学: { glyph: 'book', ...P.indigo },
  教育学: { glyph: 'edu', ...P.emerald },
  艺术学: { glyph: 'art', ...P.rose },
  经济学: { glyph: 'chart', ...P.cyan },
  法学: { glyph: 'law', ...P.indigo },
  理学: { glyph: 'science', ...P.blue },
  农学: { glyph: 'leaf', ...P.emerald },
  历史学: { glyph: 'book', ...P.amber },
  哲学: { glyph: 'book', ...P.slate },
  军事学: { glyph: 'law', ...P.slate },
  交叉学科: { glyph: 'chip', ...P.indigo },
};

const DEFAULT_SPEC: DuotoneSpec = { glyph: 'book', ...P.slate };

const MAJOR_RULES: { test: RegExp; spec: DuotoneSpec }[] = [
  { test: /(计算机|软件工程|人工智能|智能科学|数据科学|大数据|网络工程|物联网|信息安全|数字媒体技术)/, spec: { glyph: 'code', ...P.blue } },
  { test: /(电子信息|通信|光电|测控|自动化|电气|机器人)/, spec: { glyph: 'chip', ...P.blue } },
  { test: /(机械|车辆|汽车|智能制造|工业工程|飞行器|焊接|材料成型)/, spec: { glyph: 'gear', ...P.slate } },
  { test: /(土木|建筑|城乡规划|智能建造|工程管理|工程造价|给排水|水利|安全工程|测绘)/, spec: { glyph: 'build', ...P.amber } },
  { test: /(护理|助产|康复|健康服务|养老服务)/, spec: { glyph: 'heart', ...P.rose } },
  { test: /(药学|中药|制药|临床|中医|口腔|医学|眼视光|预防医学)/, spec: { glyph: 'med', ...P.rose } },
  { test: /(会计|财务|审计|税收|财政|金融|投资)/, spec: { glyph: 'finance', ...P.amber } },
  { test: /(经济|国际经济|国际商务|市场营销|电子商务|物流|工商管理|旅游|酒店|人力资源|行政管理)/, spec: { glyph: 'chart', ...P.cyan } },
  { test: /(新闻|传播|广告|广播|网络与新媒体|播音|摄影|动画|影视)/, spec: { glyph: 'media', ...P.indigo } },
  { test: /(视觉传达|环境设计|产品设计|服装|美术|绘画|设计|音乐|舞蹈|表演|数字媒体艺术)/, spec: { glyph: 'art', ...P.rose } },
  { test: /(学前教育|小学教育|教育|体育)/, spec: { glyph: 'edu', ...P.emerald } },
  { test: /(法学|知识产权|社会工作)/, spec: { glyph: 'law', ...P.indigo } },
  { test: /(化学|化工|材料|生物|环境工程|食品|农|园艺|园林|林学)/, spec: { glyph: 'leaf', ...P.emerald } },
  { test: /(数学|物理|心理|地理)/, spec: { glyph: 'science', ...P.blue } },
  { test: /(汉语言|英语|日语|法语|翻译|秘书|历史)/, spec: { glyph: 'book', ...P.indigo } },
];

function resolveSpec(name?: string | null, category?: string | null): DuotoneSpec {
  if (name) {
    for (const r of MAJOR_RULES) {
      if (r.test.test(name)) return r.spec;
    }
  }
  if (category && CATEGORY_SPEC[category]) return CATEGORY_SPEC[category];
  return DEFAULT_SPEC;
}

/** 24x24 双色实面定制 SVG 图形（无外框，类似飞书 / 阿里云 / 支付宝图标工艺）。 */
function DuotoneGlyph({
  glyph,
  primary,
  secondary,
  size,
  className,
}: {
  glyph: DuotoneGlyphId;
  primary: string;
  secondary: string;
  size: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={cn('shrink-0', className)}
    >
      {glyph === 'code' && (
        <>
          <rect x="2.5" y="4" width="19" height="16" rx="3" fill={secondary} />
          <path d="M2.5 7A3 3 0 0 1 5.5 4h13a3 3 0 0 1 3 3v2H2.5V7Z" fill={primary} />
          <path d="M8.5 12.2L6.2 14.5l2.3 2.3M15.5 12.2l2.3 2.3-2.3 2.3M13 11.8l-2 5.4" stroke={primary} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {glyph === 'chip' && (
        <>
          <rect x="5.5" y="5.5" width="13" height="13" rx="2.5" fill={secondary} />
          <rect x="9" y="9" width="6" height="6" rx="1.2" fill={primary} />
          <path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {glyph === 'gear' && (
        <>
          <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" fill={secondary} />
          <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" transform="rotate(45 12 12)" fill={secondary} />
          <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" transform="rotate(90 12 12)" fill={secondary} />
          <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" transform="rotate(135 12 12)" fill={secondary} />
          <circle cx="12" cy="12" r="7.2" fill={secondary} />
          <circle cx="12" cy="12" r="4.2" fill={primary} />
          <circle cx="12" cy="12" r="1.9" fill="#ffffff" />
        </>
      )}
      {glyph === 'build' && (
        <>
          <rect x="3.5" y="9" width="8.5" height="11.5" rx="1.5" fill={secondary} />
          <rect x="10.5" y="3.5" width="10" height="17" rx="1.5" fill={primary} />
          <rect x="13" y="6.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          <rect x="16.5" y="6.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          <rect x="13" y="10.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          <rect x="16.5" y="10.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          <rect x="14.2" y="15.5" width="3" height="5" rx="0.5" fill={secondary} />
        </>
      )}
      {glyph === 'med' && (
        <>
          <rect x="3" y="4.5" width="18" height="15" rx="3.5" fill={secondary} />
          <path d="M10.5 7.5h3v3h3v3h-3v3h-3v-3h-3v-3h3v-3Z" fill={primary} />
        </>
      )}
      {glyph === 'heart' && (
        <>
          <path d="M12 20.5s-8-4.9-8-10.7C4 6.8 6.4 4.5 9.2 4.5c1.7 0 2.8.9 2.8.9s1.1-.9 2.8-.9c2.8 0 5.2 2.3 5.2 5.3 0 5.8-8 10.7-8 10.7Z" fill={secondary} />
          <path d="M7.2 12h2.2l1.3-2.6 2.2 5 1.3-2.4h2.6" stroke={primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {glyph === 'finance' && (
        <>
          <rect x="3.5" y="3" width="17" height="18" rx="3" fill={secondary} />
          <rect x="6.5" y="6" width="11" height="3.5" rx="1" fill={primary} />
          <circle cx="8" cy="13" r="1.2" fill={primary} />
          <circle cx="12" cy="13" r="1.2" fill={primary} />
          <circle cx="16" cy="13" r="1.2" fill={primary} />
          <circle cx="8" cy="17" r="1.2" fill={primary} />
          <rect x="11" y="15.8" width="6.2" height="2.4" rx="1" fill={primary} />
        </>
      )}
      {glyph === 'briefcase' && (
        <>
          <path d="M9 6V4.8A1.8 1.8 0 0 1 10.8 3h2.4A1.8 1.8 0 0 1 15 4.8V6" stroke={primary} strokeWidth="2" />
          <rect x="2.5" y="6" width="19" height="14" rx="3" fill={secondary} />
          <path d="M2.5 9a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3v3.5H2.5V9Z" fill={primary} />
          <rect x="10.2" y="11" width="3.6" height="2.6" rx="0.8" fill="#ffffff" />
        </>
      )}
      {glyph === 'chart' && (
        <>
          <rect x="3" y="13" width="4.5" height="7.5" rx="1.2" fill={secondary} />
          <rect x="9.75" y="8.5" width="4.5" height="12" rx="1.2" fill={secondary} />
          <rect x="16.5" y="4" width="4.5" height="16.5" rx="1.2" fill={primary} />
          <path d="M4.5 9.5l5-4 4 2.2 5.5-4.2" stroke={primary} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {glyph === 'book' && (
        <>
          <path d="M3.5 5.5C3.5 4.4 4.4 3.5 5.5 3.5H12v16H5.5a2 2 0 0 1-2-2v-12Z" fill={primary} />
          <path d="M20.5 5.5c0-1.1-.9-2-2-2H12v16h6.5a2 2 0 0 0 2-2v-12Z" fill={secondary} />
          <path d="M6.5 7.5h3M6.5 11h3" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M14.5 7.5h3M14.5 11h3" stroke={primary} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {glyph === 'edu' && (
        <>
          <path d="M6 12.2v4.6c0 1.4 2.7 2.7 6 2.7s6-1.3 6-2.7v-4.6l-6 3-6-3Z" fill={secondary} />
          <path d="M12 4L2 9l10 5 10-5-10-5Z" fill={primary} />
          <path d="M20.5 10v5.5" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {glyph === 'art' && (
        <>
          <path d="M12 3.2c-5 0-9 3.8-9 8.6 0 4.6 3.7 8.4 8.3 8.4 1.3 0 2.3-.9 2.3-2.1 0-.6-.2-1.1-.6-1.5-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6h1.9c2.8 0 5-2.1 5-4.8 0-3.3-4-5.9-9-5.9Z" fill={secondary} />
          <circle cx="8" cy="10.5" r="1.4" fill={primary} />
          <circle cx="11.5" cy="7.5" r="1.4" fill={primary} />
          <circle cx="15.8" cy="8.5" r="1.4" fill={primary} />
          <circle cx="8.8" cy="14.8" r="1.4" fill={primary} />
        </>
      )}
      {glyph === 'law' && (
        <>
          <path d="M12 4v15M7.5 19.5h9" stroke={primary} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M5.5 7.5h13" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <path d="M3 13.5a3 3 0 0 0 6 0l-3-5.5-3 5.5Z" fill={secondary} />
          <path d="M15 13.5a3 3 0 0 0 6 0l-3-5.5-3 5.5Z" fill={secondary} />
        </>
      )}
      {glyph === 'science' && (
        <>
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)" fill={secondary} />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)" stroke={primary} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.6" fill={primary} />
        </>
      )}
      {glyph === 'leaf' && (
        <>
          <path d="M19.5 4.5C11.5 4.5 5 9 5 16.5c0 1.4.4 2.5.8 3h.7c7.5 0 13-5.5 13-15Z" fill={secondary} />
          <path d="M6 18.5C9.5 15 13 11.5 18 7.5" stroke={primary} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M11 14v-3.5M14.5 11.5H11" stroke={primary} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {glyph === 'media' && (
        <>
          <rect x="2.5" y="5" width="19" height="14" rx="3.2" fill={secondary} />
          <path d="M10 9.2l5.6 2.8L10 14.8V9.2Z" fill={primary} />
        </>
      )}
    </svg>
  );
}

const P_DARK: Record<string, { primary: string; secondary: string }> = {
  '#1c5bd6': { primary: '#7eb0ff', secondary: '#243a63' },
  '#0e7490': { primary: '#38bdf8', secondary: '#1c3b4c' },
  '#0f8564': { primary: '#34d399', secondary: '#1a3d35' },
  '#d13b5c': { primary: '#fb7185', secondary: '#4a2330' },
  '#d46b17': { primary: '#fbbf24', secondary: '#45341c' },
  '#4e54c8': { primary: '#a5b4fc', secondary: '#292e57' },
  '#3b4a63': { primary: '#94a3b8', secondary: '#283244' },
};

/** 门类小图标（用于学科筛选标签，无外框）。 */
export function CategoryGlyph({
  category,
  size = 14,
  active = false,
}: {
  category: string;
  size?: number;
  active?: boolean;
}) {
  const { isDark } = useUiSettings();
  const spec = CATEGORY_SPEC[category] ?? DEFAULT_SPEC;
  const darkPair = isDark ? P_DARK[spec.primary] : undefined;
  return (
    <DuotoneGlyph
      glyph={spec.glyph}
      primary={active ? '#ffffff' : (darkPair?.primary ?? spec.primary)}
      secondary={active ? 'rgba(255,255,255,0.45)' : (darkPair?.secondary ?? spec.secondary)}
      size={size}
    />
  );
}

/** 无外框双色实面专业图标：直接裸放于卡片或列表左侧，自然高级无 AI 塑料盒感。 */
export function MajorCategoryBadge({
  name,
  category,
  size = 'md',
  className,
}: {
  name?: string | null;
  category?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const { isDark } = useUiSettings();
  const spec = resolveSpec(name, category);
  const darkPair = isDark ? P_DARK[spec.primary] : undefined;
  const px = size === 'xs' ? 18 : size === 'sm' ? 22 : size === 'lg' ? 36 : 32;
  return (
    <DuotoneGlyph
      glyph={spec.glyph}
      primary={darkPair?.primary ?? spec.primary}
      secondary={darkPair?.secondary ?? spec.secondary}
      size={px}
      className={className}
    />
  );
}
