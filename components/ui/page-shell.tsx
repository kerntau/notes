import { cn } from './cn';

const widths = {
  prose: 'w-prose',
  content: 'w-content',
  wide: 'w-wide',
} as const;

export function PageShell({
  width = 'content',
  className,
  children,
}: {
  width?: keyof typeof widths;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(widths[width], 'px-5 py-8 sm:px-8 sm:py-10', className)}>
      {children}
    </div>
  );
}
