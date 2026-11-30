import type { MetadataRoute } from 'next';
import { absoluteUrl, canonicalPath } from '@/lib/seo';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: canonicalPath('/'),
        disallow: [canonicalPath('/data/'), canonicalPath('/sw.js')],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
