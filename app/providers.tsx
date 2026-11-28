'use client';

import { ZsbProvider } from '@/lib/zsb/store';

export function Providers({ children }: { children: React.ReactNode }) {
  return <ZsbProvider>{children}</ZsbProvider>;
}
