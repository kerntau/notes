'use client';

import '@douyinfe/semi-ui/react19-adapter';
import { LocaleProvider } from '@douyinfe/semi-ui';
import zh_CN from '@douyinfe/semi-ui/lib/es/locale/source/zh_CN';
import en_US from '@douyinfe/semi-ui/lib/es/locale/source/en_US';
import { UiSettingsProvider, useUiSettings } from '@/lib/ui-settings';
import { ZsbProvider } from '@/lib/zsb/store';

function SemiLocaleBridge({ children }: { children: React.ReactNode }) {
  const { locale } = useUiSettings();
  const semiLocale = locale === 'en' ? en_US : zh_CN;

  return (
    <LocaleProvider locale={semiLocale}>
      <ZsbProvider>{children}</ZsbProvider>
    </LocaleProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UiSettingsProvider>
      <SemiLocaleBridge>{children}</SemiLocaleBridge>
    </UiSettingsProvider>
  );
}
