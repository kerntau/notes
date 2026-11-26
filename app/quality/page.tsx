import fs from 'node:fs';
import path from 'node:path';
import { PageShell } from '@/components/page-shell';
import { Mdx } from '@/components/mdx';
import { QualityPanel } from '@/components/quality/quality-panel';

export const metadata = { title: '数据质量' };

export default function QualityPage() {
  const source = fs.readFileSync(path.join(process.cwd(), 'content/data/pages/quality.md'), 'utf8');
  return (
    <PageShell
      fluid
      eyebrow="QUALITY"
      title="数据质量"
      description="字段覆盖率、年度/院校/分专业计划差额、来源类型、院校别名与 483 个校年校验。缺失值不按 0 计。"
    >
      <QualityPanel />
      <div className="mt-6">
        <Mdx source={source} />
      </div>
    </PageShell>
  );
}
