import Link from 'next/link';

export const metadata = { title: '页面不存在' };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[900px] flex-col items-start px-4 py-24">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--c-muted-fg)]">404 · NOT FOUND</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">没有找到这个页面</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--c-muted-fg)]">
        链接可能已失效，或院校/专业 ID 不存在。可以回到总览，或打开数据探索重新查找。
      </p>
      <div className="mt-5 flex gap-2 text-[13px]">
        <Link href="/" className="rounded-md px-3 py-2 font-medium text-white" style={{ background: 'var(--c-accent)' }}>回到总览</Link>
        <Link href="/explore" className="rounded-md border px-3 py-2 hover:border-[var(--c-accent)]">打开数据探索</Link>
      </div>
    </main>
  );
}
