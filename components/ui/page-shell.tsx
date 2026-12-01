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
    <div className={cn(widths[width], 'soft-reveal px-3.5 py-3.5 sm:px-7 sm:py-7 lg:px-10 xl:px-12', className)}>
      {children}
    </div>
  );
}
