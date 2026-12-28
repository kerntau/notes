import { withBase } from '@/lib/zsb/base-path';

/** 静态入口根据地址与已存年份提前请求查询索引，历史查询不额外下载最新一年的数据。 */
export function PlanResources() {
  const version = process.env.NEXT_PUBLIC_DATA_VERSION;
  if (!version) return null;
  const root = withBase('/data/');
  const suffix = '?v=' + encodeURIComponent(version);
  return (
    <>
      <link rel="preload" as="fetch" crossOrigin="anonymous" href={root + 'vocational.json' + suffix} />
      <link rel="preload" as="fetch" crossOrigin="anonymous" href={root + 'contacts.json' + suffix} />
      <script data-root={root} data-version={suffix} dangerouslySetInnerHTML={{ __html: `
        (() => {
          const source = document.currentScript.dataset;
          let year = new URLSearchParams(location.search).get('year');
          if (!year) {
            try { year = JSON.parse(localStorage.getItem('zsb_2027_prefs') || '{}').year; } catch {}
          }
          if (!/^20(?:1[6-9]|2[0-6])$/.test(year)) year = 2026;
          const link = document.createElement('link');
          link.rel = 'preload';
          link.as = 'fetch';
          link.crossOrigin = 'anonymous';
          link.href = source.root + 'lookup/' + year + '.json' + source.version;
          document.head.append(link);
        })();
      ` }} />
    </>
  );
}
