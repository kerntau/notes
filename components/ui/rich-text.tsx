'use client';

// 安全富文本行渲染：支持成对 **加粗**，并自动清理孤立星号或反引号等原始符号残留。

export function RichLine({ text }: { text: string }) {
  const cleaned = text.replace(/`/g, '').trim();
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((seg, i) =>
        seg.startsWith('**') && seg.endsWith('**') && seg.length > 4 ? (
          <strong key={i} className="font-semibold text-[var(--c-fg)]">
            {seg.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{seg.replace(/\*\*/g, '')}</span>
        ),
      )}
    </>
  );
}
