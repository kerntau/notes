import { Skeleton } from './skeleton';

/** 按真实列表行的高度预留图片、标题与数字位置。 */
export function LoadingRows({ rows }: { rows: number }) {
  return (
    <div role="status" aria-label="正在加载" className="divide-y divide-border">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden className="flex h-20 items-center gap-3 sm:gap-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className={index % 2 ? 'h-4 w-1/2 max-w-38' : 'h-4 w-2/3 max-w-48'} />
            <Skeleton className="h-3 w-2/5 max-w-32" />
          </div>
          <Skeleton className="hidden h-4 w-1/5 sm:block" />
          <Skeleton className="h-5 w-14 sm:ml-16 sm:w-20" />
        </div>
      ))}
    </div>
  );
}
