import Link from 'next/link';
import { PageShell } from '@/components/ui/page-shell';

export const metadata = { title: '页面不存在' };

export default function NotFound() {
  return (
    <PageShell width="prose">
      <p className="text-xs font-medium text-[var(--c-muted-fg)]">404</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">没有找到这个页面</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--c-muted-fg)]">
        链接可能已失效，或院校/专业 ID 不存在。可以回到首页，或直接查院校与专业。
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link href="/" className="min-h-9 rounded-md bg-[var(--c-accent)] px-4 text-sm font-medium leading-9 text-white">回到首页</Link>
        <Link href="/schools" className="min-h-9 rounded-md border border-[var(--c-border)] px-4 text-sm leading-9 hover:border-[var(--c-accent)]">查院校</Link>
        <Link href="/majors" className="min-h-9 rounded-md border border-[var(--c-border)] px-4 text-sm leading-9 hover:border-[var(--c-accent)]">查专业</Link>
      </div>
    </PageShell>
  );
}
