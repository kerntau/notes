import { StatusTag } from '@/components/ui/status-tag';
import { isConfirmedMatch, type QueryItem } from '@/lib/zsb/query';

/** 只在该类别已有名额时显示可报标记，未公布与零计划分别说明。 */
export function MatchStatus({ item, trackLabel }: { item: QueryItem; trackLabel: string }) {
  if (!isConfirmedMatch(item.match)) return null;
  if (item.plan == null || item.plan <= 0) {
    return <StatusTag color="orange">{trackLabel}计划{item.plan == null ? '未公布' : '为零'}</StatusTag>;
  }
  if (item.match === 'exception') return <StatusTag color="blue">{item.matchReason}</StatusTag>;
  if (item.match === 'unrestricted') return <StatusTag color="blue">不限专业</StatusTag>;
  return (
    <StatusTag color={item.match === 'yes' ? 'green' : 'purple'}>
      {item.match === 'yes' ? '专业明确可报' : '所属大类覆盖'}{item.matchReason ? ` · ${item.matchReason}` : ''}
    </StatusTag>
  );
}
