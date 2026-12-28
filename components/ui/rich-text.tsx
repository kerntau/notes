'use client';

import { formatNumber } from '@/lib/zsb/metrics';

// 只处理明确附带“元”或“人”的金额与人数，保留年份、电话和专业代码。
const quantity = /(?<![\d.,])(\d{4,6})(?=(?:[–—~-]\d{4,6})?\s*[元人])/g;

/** 解析院校说明中的强调文字并规范数量格式。 */
export function RichLine({ text }: { text: string }) {
  const cleaned = text.replace(/`/g, '').replace(quantity, (value) => formatNumber(Number(value))).trim();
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
