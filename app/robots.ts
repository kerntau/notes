import type { MetadataRoute } from 'next';
import { absoluteUrl, canonicalPath, getSiteOrigin } from '@/lib/seo';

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
    host: getSiteOrigin(),
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
