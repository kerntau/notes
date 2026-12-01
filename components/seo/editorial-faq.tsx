'use client';

import type { FaqEntry } from '@/lib/seo';
import { useI18n } from '@/lib/i18n';
import { ActionLink } from '@/components/ui/action-link';

/** 编辑式常见问题区块：与页面 FAQPage JSON-LD 保持 100% 可见一致，兼顾双语与静态 HTML 收录。 */
export function EditorialFaq({
  id,
  title,
  titleEn,
  actionHref,
  actionLabel,
  actionLabelEn,
  items,
}: {
  id: string;
  title: string;
  titleEn: string;
  actionHref?: string;
  actionLabel?: string;
  actionLabelEn?: string;
  items: FaqEntry[];
}) {
  const { t, isEn } = useI18n();
  if (!items.length) return null;

  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--c-fg)] pb-2.5">
        <h2 id={id} className="text-lg font-semibold text-[var(--c-fg)]">
          {t(title, titleEn)}
        </h2>
        {actionHref && actionLabel && (
          <ActionLink href={actionHref}>{t(actionLabel, actionLabelEn ?? actionLabel)}</ActionLink>
        )}
      </div>

      <dl className="grid border-t border-l border-[var(--c-border)] bg-[var(--c-card)] md:grid-cols-2">
        {items.map((item, idx) => {
          const q = isEn && item.questionEn ? item.questionEn : item.question;
          const a = isEn && item.answerEn ? item.answerEn : item.answer;
          return (
            <div
              key={item.question}
              className="space-y-2 border-r border-b border-[var(--c-border)] p-4 sm:p-5"
            >
              <dt className="flex items-start gap-2 text-base font-semibold leading-snug text-[var(--c-fg)]">
                <span className="tnum mt-0.5 shrink-0 text-xs font-semibold text-[var(--c-accent)]">
                  Q{String(idx + 1).padStart(2, '0')}
                </span>
                <span>{q}</span>
              </dt>
              <dd className="m-0 pl-7 text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
                {a}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
