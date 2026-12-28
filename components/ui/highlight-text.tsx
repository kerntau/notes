'use client';

/** 保留原有字距，按检索命中的字符位置强调名称。 */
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
          <span key={idx} className="font-semibold text-primary">{ch}</span>
        ) : (
          ch
        ),
      )}
    </span>
  );
}
