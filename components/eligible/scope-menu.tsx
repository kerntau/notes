'use client';

import { ChevronRight } from '@/components/ui/icons';
import type { ScopeTab } from '@/lib/zsb/query';

/** 将可报范围与单独核验的条目并列，数字均为院校专业条数。 */
export function ScopeMenu({ current, counts, hasMajor, onlyPositive, choose, pending, verify }: {
  current: ScopeTab;
  counts: Record<ScopeTab, number>;
  hasMajor: boolean;
  onlyPositive: boolean;
  choose: (scope: ScopeTab) => void;
  pending: number;
  verify: () => void;
}) {
  const scopes = [
    { id: 'matched', name: '专业对口', short: '对口', hint: '简章列出专科专业或所属专业类、大类' },
    { id: 'unrestricted', name: '不限专业', short: '不限', hint: '未限定专科专业，其他条件以简章为准' },
    { id: 'all', name: hasMajor ? (onlyPositive ? '全部可报' : '全部匹配') : '全部招生', short: '全部',
      hint: hasMajor ? '包括对口、不限及明确不在排除范围的计划' : '未按专科专业筛选' },
  ] as const;
  const choices = hasMajor ? scopes : [scopes[2], scopes[1]];
  return (
    <div className="eligible-scopes tnum" role="group" aria-label="招生范围，按院校专业条数统计">
      {choices.map(({ id, name, short, hint }) => (
        <button type="button" key={id} aria-pressed={current === id} title={hint}
          aria-description={hint} onClick={() => choose(id)}>
          <span className={hasMajor && pending ? 'max-[459px]:hidden' : ''}>{name}</span>
          {hasMajor && pending > 0 && <span className="min-[460px]:hidden">{short}</span>}
          <span className="scope-count">{counts[id]}</span><span className="sr-only">条</span>
        </button>
      ))}
      {pending > 0 && (
        <button type="button" aria-haspopup="dialog" className="scope-check" onClick={verify}
          aria-label={`待核实，${pending} 条，未计入符合范围的计划`}>
          待核实<span className="scope-count">{pending}</span><ChevronRight aria-hidden size={14} />
        </button>
      )}
    </div>
  );
}
