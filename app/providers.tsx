'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { UiSettingsProvider } from '@/lib/ui-settings';
import { ZsbProvider } from '@/lib/zsb/store';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UiSettingsProvider>
      <BaseTooltip.Provider delay={260} closeDelay={60}>
        <ZsbProvider>{children}</ZsbProvider>
      </BaseTooltip.Provider>
    </UiSettingsProvider>
  );
}
