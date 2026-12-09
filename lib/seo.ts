import type { Metadata } from 'next';
import type { MajorEntity, SchoolEntity } from '@/lib/zsb/data';
import type { PlanRow } from '@/lib/zsb/query';
import { withBase } from '@/lib/zsb/base-path';

export type FaqEntry = {
  question: string;
  answer: string;
  questionEn?: string;
  answerEn?: string;
};

export const SITE_NAME = '2027 湖北专升本招考实录';
export const SITE_SHORT_NAME = '2027 湖北专升本';
export const SITE_DEFAULT_TITLE = '2027 湖北专升本招考实录 · 院校专业与分数线查询';
export const SITE_DESCRIPTION =
  '2027 湖北专升本招考实录：湖北省普通专升本一站式公益查询平台，按教育部高职目录查可报本科专业，收录 53 所院校（2026 在招 48 所）历年招生计划、网报人数、计划报名比、最低录取分数线、考试科目教材与政策趋势。';

export const SITE_KEYWORDS = [
  '2027湖北专升本招考实录',
  '湖北专升本招考实录',
  '2027湖北专升本',
  '湖北专升本',
  '湖北省普通专升本',
  '湖北专升本查可报',
  '湖北专升本院校库',
  '湖北专升本专业库',
  '湖北专升本分数线',
  '湖北专升本报录比',
  '湖北专升本招生计划',
  '湖北专升本考试科目',
  '湖北专升本公办院校',
  '湖北专升本政策趋势',
];

const FALLBACK_SITE_ORIGIN = 'https://cot.wiki';

/** 解析构建期站点 Origin（禁止回退到 localhost，满足静态导出验收与爬虫绝对地址规范）。 */
export function getSiteOrigin(): string {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.CF_PAGES_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    FALLBACK_SITE_ORIGIN
  ).trim();
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return normalized.replace(/\/+$/, '');
}

/** 生成带 basePath 与尾斜杠（与 next.config trailingSlash 一致）的规范相对路径。 */
export function canonicalPath(pathname: string): string {
  const raw = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const isAsset = /\.[a-z0-9]+$/i.test(raw);
  const normalized = isAsset ? raw : raw.endsWith('/') ? raw : `${raw}/`;
  return withBase(normalized);
}

/** 生成绝对 URL（用于 sitemap、robots、JSON-LD、OG 图片等）。 */
export function absoluteUrl(pathname: string): string {
  return new URL(canonicalPath(pathname), `${getSiteOrigin()}/`).toString();
}

export const DEFAULT_OG_IMAGE_ALT = '2027 湖北专升本招考实录 · 院校与专业招录全景查询';

export function getDefaultOgImage(): { url: string; width: number; height: number; alt: string; type: string } {
  return {
    url: absoluteUrl('/og-image.png'),
    width: 1200,
    height: 630,
    alt: DEFAULT_OG_IMAGE_ALT,
    type: 'image/png',
  };
}

type PageMetadataOptions = {
  path: string;
  title?: string;
  description: string;
  keywords?: string[];
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  type?: 'website' | 'article';
  robots?: Metadata['robots'];
};

/** 生成统一规范的页面 Metadata（含 canonical、keywords、OpenGraph、Twitter 卡片与 robots）。 */
export function buildPageMetadata({
  path,
  title,
  description,
  keywords = [],
  ogTitle,
  ogDescription,
  ogImage,
  type = 'website',
  robots,
}: PageMetadataOptions): Metadata {
  const url = absoluteUrl(path);
  const resolvedOgTitle = ogTitle ?? (title ? `${title} · ${SITE_NAME}` : SITE_DEFAULT_TITLE);
  const resolvedOgDesc = ogDescription ?? description;
  const images = ogImage
    ? [{ url: absoluteUrl(ogImage), width: 1200, height: 630, alt: resolvedOgTitle }]
    : [getDefaultOgImage()];

  return {
    ...(title ? { title } : {}),
    description,
    keywords: Array.from(new Set([...keywords, '2027湖北专升本', '湖北专升本'])),
    ...(robots ? { robots } : {}),
    alternates: {
      canonical: url,
    },
    openGraph: {
      type,
      locale: 'zh_CN',
      alternateLocale: ['en_US'],
      siteName: SITE_NAME,
      url,
      title: resolvedOgTitle,
      description: resolvedOgDesc,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedOgTitle,
      description: resolvedOgDesc,
      images: images.map((img) => ({ url: img.url, alt: img.alt })),
    },
  };
}

/** 安全序列化 JSON-LD，防止 `</script>` 注入。 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildOrganizationJsonLd() {
  const homeUrl = absoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${homeUrl}#organization`,
    name: SITE_NAME,
    alternateName: ['2027 湖北专升本', '湖北专升本招考实录', 'cot.wiki'],
    url: homeUrl,
    description: SITE_DESCRIPTION,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/favicon-192x192.png'),
      width: 192,
      height: 192,
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: '中国湖北省',
    },
  };
}

export function buildWebSiteJsonLd() {
  const homeUrl = absoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${homeUrl}#website`,
    name: SITE_NAME,
    alternateName: ['2027 湖北专升本', '湖北专升本招考实录', 'cot.wiki', '2027 Hubei ZSB'],
    url: homeUrl,
    inLanguage: 'zh-Hans',
    description: SITE_DESCRIPTION,
    publisher: {
      '@id': `${homeUrl}#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteUrl('/eligible/')}?major={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildDatasetJsonLd(options?: { dateModified?: string; version?: string }) {
  const homeUrl = absoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${homeUrl}#dataset`,
    name: '湖北省普通专升本 2016—2026 公开招考数据集',
    description:
      '整理自湖北省教育厅及各招生高校公开简章，涵盖 53 所历年高校（2026 在招 48 所）、203 个本科专业、811 个高职专科目录及 2016—2026 历年招生计划、网报人数、计划报名比、考试科目与最低录取分数线。',
    url: homeUrl,
    license: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    isAccessibleForFree: true,
    inLanguage: 'zh-Hans',
    temporalCoverage: '2016/2026',
    ...(options?.dateModified ? { dateModified: options.dateModified } : {}),
    ...(options?.version ? { version: options.version } : {}),
    measurementTechnique: '整理自湖北省教育厅年度普通专升本通知、各招生高校简章及公开拟录取公示',
    variableMeasured: [
      '年度招生计划人数',
      '普通考生网报人数',
      '计划报名比',
      '单科最低控制线',
      '分专业最低录取分数线',
      '专业课考试科目与参考教材',
      '高职专科报考对应条件',
    ],
    spatialCoverage: {
      '@type': 'Place',
      name: '中国湖北省',
    },
    keywords: SITE_KEYWORDS,
    creator: {
      '@type': 'Organization',
      '@id': `${homeUrl}#organization`,
      name: SITE_NAME,
      url: homeUrl,
    },
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'text/plain',
        contentUrl: absoluteUrl('/llms.txt'),
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildWebApplicationJsonLd(options: {
  name: string;
  path: string;
  description: string;
  dateModified?: string;
}) {
  const url = absoluteUrl(options.path);
  const homeUrl = absoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#webapp`,
    name: options.name,
    url,
    description: options.description,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    isAccessibleForFree: true,
    inLanguage: 'zh-Hans',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'CNY',
    },
    publisher: { '@id': `${homeUrl}#organization` },
    isPartOf: { '@id': `${homeUrl}#website` },
    ...(options.dateModified ? { dateModified: options.dateModified } : {}),
  };
}

export function buildArticleJsonLd(options: {
  headline: string;
  path: string;
  description: string;
  dateModified?: string;
}) {
  const url = absoluteUrl(options.path);
  const homeUrl = absoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: options.headline,
    description: options.description,
    mainEntityOfPage: url,
    image: absoluteUrl('/og-image.png'),
    inLanguage: 'zh-Hans',
    author: { '@id': `${homeUrl}#organization` },
    publisher: { '@id': `${homeUrl}#organization` },
    isPartOf: { '@id': `${homeUrl}#website` },
    ...(options.dateModified ? { dateModified: options.dateModified } : {}),
  };
}

export function buildFaqJsonLd(faqs: FaqEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildSchoolDescription(entity: SchoolEntity): string {
  const latestYear = entity.lastYear ?? 2026;
  const parts: string[] = [];
  const metaTags = [entity.type, entity.location ? `位于${entity.location}` : null, entity.isActive2026 ? '2026年在招' : `${latestYear}年历史招考档案`].filter(Boolean);
  parts.push(`${entity.name}湖北普通专升本招考档案（${metaTags.join('、')}）。`);

  const stats: string[] = [];
  if (entity.latestMajorCount) stats.push(`${latestYear}年招生专业 ${entity.latestMajorCount} 个`);
  if (entity.latestPlan != null) stats.push(`计划招生 ${entity.latestPlan} 人`);
  if (entity.latestApplicants != null) stats.push(`网报 ${entity.latestApplicants} 人`);
  if (entity.latestPlanRate != null) stats.push(`计划报名比 ${entity.latestPlanRate}%`);
  if (entity.scoreMinRange2026) {
    const [minS, maxS] = entity.scoreMinRange2026;
    stats.push(`2026最低录取分 ${minS === maxS ? `${minS}` : `${minS}—${maxS}`} 分`);
  }
  if (entity.tuitionRange) {
    const [minT, maxT] = entity.tuitionRange;
    stats.push(`学费 ${minT === maxT ? `${minT}` : `${minT}—${maxT}`} 元/年`);
  }
  if (stats.length) parts.push(`${stats.join('，')}。`);

  parts.push(`支持查询 ${entity.name} 历年分专业计划、报考条件、专业课考试科目与参考教材。`);
  return parts.join('');
}

export function buildSchoolJsonLd(
  entity: SchoolEntity,
  options?: { latestPlans?: PlanRow[]; dateModified?: string },
) {
  const url = absoluteUrl(`/schools/${entity.id}/`);
  const topMajors = Array.from(
    new Set((options?.latestPlans ?? []).map((p) => p.major).filter(Boolean)),
  ).slice(0, 16);

  return {
    '@context': 'https://schema.org',
    '@type': 'CollegeOrUniversity',
    '@id': `${url}#school`,
    name: entity.name,
    ...(entity.aliases.length ? { alternateName: entity.aliases } : {}),
    url,
    description: buildSchoolDescription(entity),
    ...(entity.badge ? { logo: absoluteUrl(entity.badge) } : {}),
    ...(entity.location
      ? {
          address: {
            '@type': 'PostalAddress',
            addressRegion: '湖北省',
            addressLocality: entity.location,
            addressCountry: 'CN',
          },
        }
      : {}),
    ...(topMajors.length ? { knowsAbout: topMajors } : {}),
    ...(options?.dateModified
      ? {
          subjectOf: {
            '@type': 'WebPage',
            url,
            name: `${entity.name}专升本招考档案`,
            inLanguage: 'zh-Hans',
            isPartOf: { '@id': `${absoluteUrl('/')}#website` },
            dateModified: options.dateModified,
          },
        }
      : {}),
  };
}

export function buildMajorDescription(entity: MajorEntity): string {
  const latestYear = entity.lastYear ?? 2026;
  const parts: string[] = [];
  const cat = entity.majorCategory ? `${entity.majorCategory}类` : '本科';
  parts.push(`湖北普通专升本${entity.name}（${cat}）历年招考数据。`);

  const stats: string[] = [];
  if (entity.latestSchoolCount) {
    stats.push(`${latestYear}年共 ${entity.latestSchoolCount} 所高校招生（公办 ${entity.latestPublicSchools} 所、民办 ${entity.latestPrivateSchools} 所）`);
  }
  if (entity.latestPlan != null) stats.push(`总计划 ${entity.latestPlan} 人`);
  if (entity.latestPlanRate != null) stats.push(`平均计划报名比 ${entity.latestPlanRate}%`);
  if (entity.topCourses.length) stats.push(`常见专业课：${entity.topCourses.slice(0, 4).join('、')}`);
  if (stats.length) parts.push(`${stats.join('；')}。`);

  parts.push(`查看 ${entity.name} 专升本历年招生院校、专科报考限制、考试科目与参考教材。`);
  return parts.join('');
}

export function buildMajorJsonLd(
  entity: MajorEntity,
  options?: { latestPlans?: PlanRow[]; dateModified?: string },
) {
  const url = absoluteUrl(`/majors/${entity.id}/`);
  const plans = options?.latestPlans ?? [];
  const tuitions = plans
    .map((p) => p.tuitionNum)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const providers = plans.slice(0, 15).map((p) => ({
    '@type': 'CollegeOrUniversity',
    name: p.school,
    url: absoluteUrl(`/schools/${p.schoolId}/`),
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    '@id': `${url}#program`,
    name: `湖北专升本 · ${entity.name}`,
    url,
    description: buildMajorDescription(entity),
    inLanguage: 'zh-Hans',
    educationalProgramMode: 'full-time',
    timeToComplete: 'P2Y',
    educationalCredentialAwarded: '普通高等教育本科毕业证书（专科起点）',
    programPrerequisites: '湖北省普通高职高专应届毕业生及符合条件的退役大学生士兵等',
    ...(entity.code ? { identifier: entity.code } : {}),
    ...(entity.majorCategory ? { occupationalCategory: entity.majorCategory } : {}),
    ...(entity.topCourses.length ? { teaches: entity.topCourses.slice(0, 6) } : {}),
    ...(tuitions.length
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'CNY',
            lowPrice: Math.min(...tuitions),
            highPrice: Math.max(...tuitions),
            offerCount: plans.length,
          },
        }
      : {}),
    provider: providers.length
      ? providers
      : {
          '@type': 'Organization',
          name: '湖北省普通专升本招生高校',
        },
    ...(options?.dateModified
      ? {
          subjectOf: {
            '@type': 'WebPage',
            url,
            name: `湖北专升本 · ${entity.name}`,
            inLanguage: 'zh-Hans',
            isPartOf: { '@id': `${absoluteUrl('/')}#website` },
            dateModified: options.dateModified,
          },
        }
      : {}),
  };
}
