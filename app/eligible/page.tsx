import { PageShell } from '@/components/page-shell';
import { EligibleExplorer } from '@/components/eligible/eligible-explorer';

export const metadata = {
  title: '查可报专业',
  description: '按教育部高职专科标准目录查询湖北专升本可报本科专业与不限专业计划：分本专业对口、不限专业、全部可报三档，支持纯净专业总览与院校明细切换。',
};

export default function EligiblePage() {
  return (
    <PageShell
      fluid
      title="查可报专业"
      description="先看能报哪些本科专业，再按需展开对应招生院校；支持在「本专业对口」「不限专业（跨考）」「全部可报」之间一键切换。"
    >
      <EligibleExplorer />
    </PageShell>
  );
}
