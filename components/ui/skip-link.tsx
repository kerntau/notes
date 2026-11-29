'use client';

import { useI18n } from '@/lib/i18n';

export function SkipLink() {
  const { t } = useI18n();
  return (
    <a href="#main-content" className="skip-link">
      {t('跳到主要内容', 'Skip to main content')}
    </a>
  );
}
