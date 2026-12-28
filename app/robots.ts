import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/zsb/seo';

export const dynamic = 'force-static';

/** 允许读取静态正文及渲染资源，参数页通过规范地址归并。 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
