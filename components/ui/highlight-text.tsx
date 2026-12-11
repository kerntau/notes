'use client';

// 轻量检索命中字符高亮组件（使用 span 避免浏览器默认 mark 亮黄底色干扰）。

export function HighlightText({
  text,
  indices,
  className,
}: {
  text: string;
  indices?: number[];
  className?: string;
}) {
  if (!indices || indices.length === 0) {
    return <span className={className}>{text}</span>;
  }
  const hitSet = new Set(indices);
  return (
    <span className={className}>
      {[...text].map((ch, idx) =>
        hitSet.has(idx) ? (
          <span
            key={idx}
            className="rounded-sm bg-[var(--c-accent-soft)] px-0.5 font-semibold text-[var(--c-accent)]"
          >
            {ch}
          </span>
        ) : (
          <span key={idx}>{ch}</span>
        ),
      )}
    </span>
  );
}
