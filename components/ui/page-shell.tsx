import { cn } from './cn';

const widths = {
  prose: 'w-prose',
  content: 'w-content',
  wide: 'w-wide',
} as const;

/** 内容、目录和文章页共用版心和安全边距。 */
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
    <div className={cn(widths[width], 'page-frame site-gutter min-w-0', className)}>
      {children}
    </div>
  );
}
