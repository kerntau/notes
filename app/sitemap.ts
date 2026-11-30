import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { readMajors, readSchools } from '@/lib/zsb/server';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const schools = readSchools();
  const majors = readMajors();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: absoluteUrl('/eligible/'), lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: absoluteUrl('/analysis/'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/schools/'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/majors/'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/trends/'), lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
  ];

  const schoolRoutes: MetadataRoute.Sitemap = schools.map((s) => ({
    url: absoluteUrl(`/schools/${s.id}/`),
    lastModified: now,
    changeFrequency: s.isActive2026 ? 'monthly' : 'yearly',
    priority: s.isActive2026 ? 0.8 : 0.5,
  }));

  const majorRoutes: MetadataRoute.Sitemap = majors.map((m) => ({
    url: absoluteUrl(`/majors/${m.id}/`),
    lastModified: now,
    changeFrequency: m.isActive2026 ? 'monthly' : 'yearly',
    priority: m.isActive2026 ? 0.75 : 0.5,
  }));

  return [...staticRoutes, ...schoolRoutes, ...majorRoutes];
}
