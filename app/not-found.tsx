import Link from 'next/link';
import { AdmissionSearch } from '@/components/ui/admission-search';
import { ChevronLeft } from '@/components/ui/icons';
import { PageShell } from '@/components/ui/page-shell';

export const metadata = { title: '未找到页面 · 湖北专升本实录', robots: { index: false } };

/** 失效的分享链接也可直接重新检索，无需先返回首页。 */
export default function NotFound() {
  return (
    <PageShell width="prose">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-secondary-foreground hover:text-primary">
        <ChevronLeft size={16} aria-hidden />返回首页
      </Link>
      <div className="mb-8 mt-6 max-w-2xl sm:mb-20 sm:mt-14">
        <h1 className="page-title">没有找到这个页面</h1>
        <p className="mb-6 mt-2 text-secondary-foreground">链接可能已失效。可以在这里重新查询院校或专业。</p>
        <AdmissionSearch />
      </div>
    </PageShell>
  );
}
