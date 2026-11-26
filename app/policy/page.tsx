import fs from 'node:fs';
import path from 'node:path';
import annual from '@/content/data/annual.json';
import { PageShell } from '@/components/page-shell';
import { Mdx } from '@/components/mdx';
import { PolicyPanel } from '@/components/policy/policy-panel';

export const metadata = { title: '年度政策' };

export default function PolicyPage() {
  const source = fs.readFileSync(path.join(process.cwd(), 'content/data/pages/policy.md'), 'utf8');
  return (
    <PageShell
      fluid
      eyebrow="POLICY"
      title="年度政策"
      description="2016—2026 年湖北省普通专升本年度通知。时间轴与要点对照使用结构化字段，下方保留按主题拆分的完整政策表。"
    >
      <PolicyPanel rows={annual} />
      <div className="mt-6">
        <Mdx source={source} />
      </div>
    </PageShell>
  );
}
