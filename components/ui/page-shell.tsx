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
    <div className={cn(widths[width], 'px-page soft-reveal pt-4 pb-8 sm:pt-6 sm:pb-10 lg:pt-7 lg:pb-12', className)}>
      {children}
    </div>
  );
}
