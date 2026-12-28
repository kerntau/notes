import type { Metadata } from 'next';
import { withBase } from './base-path';

export const SITE_NAME = '湖北专升本实录';
// 预览分支的临时域名不能成为正式收录地址。
export const SITE_ORIGIN = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://cot.wiki').origin;

/** 规范地址不含临时筛选参数，支持子目录静态导出。 */
export function absoluteUrl(path: string) {
  return new URL(withBase(path), SITE_ORIGIN).href;
}

type PageInfo = { path: string; title: string; description: string; image?: string; imageAlt?: string };

/** 页面标题、摘要及微信等分享卡片使用一致的页面地址与内容。 */
export function pageMetadata({ path, title, description, image, imageAlt }: PageInfo): Metadata {
  const url = absoluteUrl(path);
  const picture = absoluteUrl(image || '/og-logo.png?v=10');
  const fullTitle = title + ' · ' + SITE_NAME;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website', locale: 'zh_CN', siteName: SITE_NAME, url, title: fullTitle, description,
      images: [{ url: picture, alt: imageAlt || SITE_NAME, ...(!image && { width: 512, height: 512, type: 'image/png' }) }],
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary', title: fullTitle, description,
      images: [{ url: picture, alt: imageAlt || SITE_NAME }],
    },
  };
}

type Resource = Record<string, unknown>;
type Hierarchy = {
  path: string;
  name: string;
  parents?: ReadonlyArray<readonly [string, string]>;
  schema?: Resource;
};

/** 根据正文生成站点、页面与面包屑。额外实体只使用当前页面公开展示的字段。 */
export function StructuredData({ path, name, parents = [], schema }: Hierarchy) {
  const url = absoluteUrl(path);
  const home = absoluteUrl('/');
  const website = { '@id': home + '#website' };
  const graph: Resource[] = [];
  if (path === '/') {
    graph.push({ ...website, '@type': 'WebSite', name: SITE_NAME, url: home, inLanguage: 'zh-Hans' });
  } else {
    graph.push({
      '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: [['首页', '/'], ...parents, [name, path]].map(([label, href], i) => ({
        '@type': 'ListItem', position: i + 1, name: label, item: absoluteUrl(href),
      })),
    });
  }
  graph.push({
    '@type': 'WebPage', '@id': url + '#page', url, name, inLanguage: 'zh-Hans', isPartOf: website,
    ...(path !== '/' && { breadcrumb: { '@id': url + '#breadcrumb' } }),
    ...(schema && { mainEntity: schema }),
  });
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
