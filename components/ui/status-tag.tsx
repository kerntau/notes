import type { ReactNode } from 'react';
import { Badge } from './badge';
import { cn } from './cn';

const success = 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]';
const warning = 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]';
const danger = 'bg-[var(--c-danger-soft)] text-destructive';
const colors: Record<string, string> = {
  blue: 'bg-accent text-accent-foreground',
  purple: 'bg-[var(--c-violet-soft)] text-[var(--c-violet)]',
  green: success, cyan: success, success,
  orange: warning, gold: warning, yellow: warning, warning,
  red: danger, error: danger,
};

/** 统一映射考生类别和指标色阶。 */
export function StatusTag({ color, icon, children, className }: {
  color?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Badge variant="secondary" className={cn('h-auto max-w-full rounded-sm px-1.5 py-0.5 text-xs leading-4 whitespace-normal', colors[color ?? ''], className)}>
      {icon}{children}
    </Badge>
  );
}
