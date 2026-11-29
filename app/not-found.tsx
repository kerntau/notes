'use client';

import Link from 'next/link';
import { Button, Card } from 'antd';
import { useI18n } from '@/lib/i18n';
import { PageShell } from '@/components/ui/page-shell';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <PageShell width="prose" className="py-10">
      <Card>
        <p className="tnum text-xs font-medium text-[var(--c-muted-fg)]">404</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)]">{t('没有找到这个页面', 'Page Not Found')}</h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--c-fg-sub)]">
          {t(
            '链接可能已失效，或院校/专业 ID 不存在。可以回到首页，或直接查院校与专业。',
            'This link may be broken or the university/major ID does not exist. Return home or browse schools and majors.',
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href="/"><Button type="primary">{t('回到首页', 'Back Home')}</Button></Link>
          <Link href="/schools"><Button>{t('查院校', 'Schools')}</Button></Link>
          <Link href="/majors"><Button>{t('查专业', 'Majors')}</Button></Link>
        </div>
      </Card>
    </PageShell>
  );
}
