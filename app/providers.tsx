'use client';

import { ComparisonProvider } from '@/components/schools/compare/provider';
import { Tooltip } from 'radix-ui';
import { ZsbProvider } from '@/lib/zsb/store';

/** 全站共享考生偏好及提示浮层的打开时机。 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Tooltip.Provider delayDuration={300}>
      <ZsbProvider>
        <ComparisonProvider>{children}</ComparisonProvider>
      </ZsbProvider>
    </Tooltip.Provider>
  );
}
