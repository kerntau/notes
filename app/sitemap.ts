import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/zsb/seo';
import { readAnnual, readMajors, readSchools } from '@/lib/zsb/server';
import { VOCATIONAL_GUIDES } from '@/lib/zsb/vocational-guides';

export const dynamic = 'force-static';

/** 收录独立静态页面，包括历年停招档案。筛选和排序共用对应主页面。 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/', '/eligible/', '/eligible/quotas/', '/schools/', '/majors/', '/analysis/', '/trends/', '/trends/scores/',
    ...VOCATIONAL_GUIDES.map(({ code }) => `/eligible/${code}/`),
    ...readAnnual().map(({ year }) => `/trends/${year}/`),
    ...readSchools().map(({ id }) => `/schools/${id}/`),
    ...readMajors().map(({ id }) => `/majors/${id}/`),
  ];
  return paths.map((path) => ({ url: absoluteUrl(path) }));
}
