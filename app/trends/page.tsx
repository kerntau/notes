import fs from 'node:fs';
import path from 'node:path';
import { PageShell } from '@/components/page-shell';
import { Mdx } from '@/components/mdx';
import { TrendExplorer } from '@/components/trends/trend-explorer';

export const metadata = { title: '历史趋势' };

export default function TrendsPage() {
  const source = fs.readFileSync(path.join(process.cwd(), 'content/data/pages/trends.md'), 'utf8');
  return (
    <PageShell
      fluid
      eyebrow="TRENDS"
      title="历史趋势"
      description="自由选择指标、分组与年份，生成趋势图与明细；下方为基于同一数据的文字分析，不做趋势外推。"
    >
      <TrendExplorer />
      <div className="mt-6">
        <Mdx source={source} />
      </div>
    </PageShell>
  );
}
