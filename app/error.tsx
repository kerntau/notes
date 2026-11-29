'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button, Card } from 'antd';
import { useI18n } from '@/lib/i18n';
import { PageShell } from '@/components/ui/page-shell';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <PageShell width="prose" className="py-10">
      <Card>
        <p className="text-xs font-medium text-[var(--c-muted-fg)]">{t('出错了', 'Error')}</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--c-fg)]">{t('页面加载出错', 'Something went wrong')}</h1>
        <p className="mt-2.5 text-sm leading-6 text-[var(--c-fg-sub)]">
          {t(
            '可以重试；若持续失败，请刷新页面。数据查询失败时，筛选控件仍可继续调整。',
            'Please try again or refresh the page. If a data query failed, you can still adjust filter controls.',
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="primary" onClick={reset}>{t('重试', 'Retry')}</Button>
          <Link href="/"><Button>{t('回到首页', 'Back Home')}</Button></Link>
        </div>
      </Card>
    </PageShell>
  );
}
