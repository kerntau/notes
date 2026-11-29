import Link from 'next/link';
import { Button, Card } from 'antd';
import { PageShell } from '@/components/ui/page-shell';

export const metadata = { title: '页面不存在' };

export default function NotFound() {
  return (
    <PageShell width="prose" className="py-10">
      <Card>
        <p className="tnum text-xs font-medium text-[var(--c-muted-fg)]">404</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)]">没有找到这个页面</h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--c-fg-sub)]">
          链接可能已失效，或院校/专业 ID 不存在。可以回到首页，或直接查院校与专业。
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href="/"><Button type="primary">回到首页</Button></Link>
          <Link href="/schools"><Button>查院校</Button></Link>
          <Link href="/majors"><Button>查专业</Button></Link>
        </div>
      </Card>
    </PageShell>
  );
}
