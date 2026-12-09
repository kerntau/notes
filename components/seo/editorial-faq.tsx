'use client';

import { ChevronDown } from 'lucide-react';
import type { FaqEntry } from '@/lib/seo';
import { useI18n } from '@/lib/i18n';
import { ActionLink } from '@/components/ui/action-link';

/** 极简画布式可折叠常见问题：去白卡套娃，原生 <details> 保留完整静态 HTML 供 SEO 与无障碍访问。 */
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
    <section aria-labelledby={id} className="space-y-3">
      <div className="section-head">
        <h2 id={id} className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
          {t(title, titleEn)}
        </h2>
        {actionHref && actionLabel && (
          <ActionLink href={actionHref} className="text-xs sm:text-sm">
            {t(actionLabel, actionLabelEn ?? actionLabel)}
          </ActionLink>
        )}
      </div>

      <div className="divide-y divide-[var(--c-border)] border-y border-[var(--c-border)]">
        {items.map((item) => {
          const q = isEn && item.questionEn ? item.questionEn : item.question;
          const a = isEn && item.answerEn ? item.answerEn : item.answer;
          return (
            <details key={item.question} className="group py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:text-base [&::-webkit-details-marker]:hidden">
                <span>{q}</span>
                <ChevronDown
                  size={16}
                  strokeWidth={1.85}
                  aria-hidden
                  className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-open:rotate-180"
                />
              </summary>
              <p className="mt-2.5 max-w-[72ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)]">
                {a}
              </p>
            </details>
          );
        })}
      </div>
    </section>
  );
}
