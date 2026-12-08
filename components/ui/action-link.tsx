// 全站统一的站内行动链接与外部来源链接原语，确保足够触控热区与清晰可读性。

import Link from 'next/link';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { cn } from './cn';

/** 站内跳转行动链接：统一使用细锐 ChevronRight 与微位移反馈，自然贴合所在标题栏或段落基线。 */
export function ActionLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex items-center gap-0.5 py-0.5 text-sm font-medium leading-normal text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]',
        className,
      )}
    >
      <span>{children}</span>
      <ChevronRight
        size={15}
        strokeWidth={1.85}
        className="shrink-0 transition-transform duration-150 [@media(hover:hover)]:group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

/** 外部官方来源链接（简章原文、分数线/控线公告、省教育厅通知）：统一尺寸与新窗口安全属性。 */
export function ExternalActionLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap py-0.5 text-sm font-medium leading-normal text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]',
        className,
      )}
    >
      <span>{children}</span>
      <ExternalLink size={13} strokeWidth={1.85} className="shrink-0" aria-hidden />
    </a>
  );
}
