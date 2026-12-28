import { Details } from '@/components/ui/details';
import { ExternalLink } from '@/components/ui/icons';
import { formatAnnualFee, formatNumber } from '@/lib/zsb/metrics';
import type { PlanRow, Track } from '@/lib/zsb/query';

function ReferenceText({ note }: { note: string }) {
  const detail = note.replaceAll('（官网原文已核）', '')
    .replace('按省控『单科线=卷面30%』推得', '按单科线占卷面分值 30% 推算为')
    .replaceAll('30%省控规则', '30%');
  return detail.split(/(https?:\/\/[\w./?%#&=+~-]+)/g).map((part, index) =>
    index % 2 === 0 ? part : (
      <a key={index} className="inline-flex min-h-11 items-center gap-1 font-medium text-primary"
        href={part} target="_blank" rel="noreferrer">
        查看来源<ExternalLink size={13} aria-hidden />
      </a>
    ));
}

/** 附加说明保留原始计划和录取口径，分数整理与当前类别的考试要求分开。 */
export function PlanNotes({ row, track }: { row: PlanRow; track: Track }) {
  const dorm = row.year === 2026 ? row.schoolDormFeeRange : null;
  const tuition = formatAnnualFee(row.tuitionNum) ?? row.tuition;
  const annualMin = row.tuitionNum != null && dorm ? row.tuitionNum + dorm[0] : null;
  const hasFees = !!tuition || !!dorm || row.year === 2026;
  if (!hasFees && !row.note && !row.scoreNote) return null;
  return (
    <div className="space-y-3 border-t border-border pt-4">
      {hasFees && (
        <dl className="tnum space-y-1">
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 font-medium text-foreground">学费</dt>
            <dd>{tuition ?? '—'}</dd>
          </div>
          {dorm && (
            <div className="flex gap-3">
              <dt className="w-14 shrink-0 font-medium text-foreground">住宿费</dt>
              <dd>{formatAnnualFee(dorm)}</dd>
            </div>
          )}
          {annualMin != null && (
            <div className="flex gap-3">
              <dt className="w-14 shrink-0 font-medium text-foreground">学宿合计</dt>
              <dd>约 {formatNumber(annualMin)} 元/年起</dd>
            </div>
          )}
        </dl>
      )}
      {row.note && (
        <div className="space-y-1">
          <h4 className="font-semibold text-foreground">招生备注</h4>
          <p className="whitespace-pre-wrap break-words"><ReferenceText note={row.note} /></p>
        </div>
      )}
      {row.scoreNote && (
        <Details inline trigger={track === 'veteran' || track === 'skill' ? '各类考生录取资料与来源' : '分数说明与资料来源'}>
          <p className="whitespace-pre-wrap break-words text-secondary-foreground"><ReferenceText note={row.scoreNote} /></p>
        </Details>
      )}
    </div>
  );
}
