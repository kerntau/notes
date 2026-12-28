import { Details } from '@/components/ui/details';
import { ExternalLink } from '@/components/ui/icons';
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
  return (
    <>
      {row.note && <p className="whitespace-pre-wrap break-words"><strong>招生备注</strong>　<ReferenceText note={row.note} /></p>}
      {row.scoreNote && (
        <Details inline trigger={track === 'veteran' || track === 'skill' ? '各类考生录取资料与来源' : '分数说明与资料来源'}>
          <p className="whitespace-pre-wrap break-words text-secondary-foreground"><ReferenceText note={row.scoreNote} /></p>
        </Details>
      )}
    </>
  );
}
