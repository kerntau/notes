import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { readDataMeta, readMajors, readSchools } from '@/lib/zsb/server';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = readDataMeta();
  const activeUpdatedAt = new Date(meta.generatedAt);
  const schools = readSchools();
  const majors = readMajors();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 1.0 },
    { url: absoluteUrl('/eligible/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 0.95 },
    { url: absoluteUrl('/analysis/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/schools/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/majors/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/trends/'), lastModified: activeUpdatedAt, changeFrequency: 'weekly', priority: 0.85 },
  ];

  const schoolRoutes: MetadataRoute.Sitemap = schools.map((s) => ({
    url: absoluteUrl(`/schools/${s.id}/`),
    lastModified: s.isActive2026 ? activeUpdatedAt : new Date(`${s.lastYear ?? 2025}-06-30T00:00:00.000Z`),
    changeFrequency: s.isActive2026 ? 'monthly' : 'yearly',
    priority: s.isActive2026 ? 0.8 : 0.5,
  }));

  const majorRoutes: MetadataRoute.Sitemap = majors.map((m) => ({
    url: absoluteUrl(`/majors/${m.id}/`),
    lastModified: m.isActive2026 ? activeUpdatedAt : new Date(`${m.lastYear ?? 2025}-06-30T00:00:00.000Z`),
    changeFrequency: m.isActive2026 ? 'monthly' : 'yearly',
    priority: m.isActive2026 ? 0.75 : 0.5,
  }));

  return [...staticRoutes, ...schoolRoutes, ...majorRoutes];
}
