import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { offersTrack, trackExamNote, TRACKS, type PLAN_QUERY, type QueryItem, type QueryFilters, type ScopeTab } from '@/lib/zsb/query';

/** 对于历史缺项和当前条件无结果，分别提供可执行的下一步。 */
export function NoPlans({ items, year, filters, scope, filtered, target, missingSchool, missingTarget, update, reset }: {
  items: QueryItem[];
  year: number;
  filters: QueryFilters;
  scope: ScopeTab;
  filtered: boolean;
  target?: string;
  missingTarget?: boolean;
  missingSchool?: boolean;
  update: (patch: Partial<typeof PLAN_QUERY>) => void;
  reset: () => void;
}) {
  const { track, juniorMajor, onlyPositive } = filters;
  const label = TRACKS.find((item) => item.value === track)?.short;
  const noScope = (juniorMajor || scope === 'unrestricted') && items.every(({ row }) => !row.scope);
  const noBreakdown = onlyPositive && items.every((item) => item.plan == null);
  if (missingSchool || missingTarget) {
    const missing = [missingSchool && '院校', missingTarget && '本科专业'].filter(Boolean).join('和');
    return (
      <EmptyState title={`${year} 年未收录所选${missing}的招生计划`}
        description="可切换年份，或移除该条件后查看当年其他计划。"
        action={<Button onClick={() => update({ ...(missingSchool && { school: '' }), ...(missingTarget && { focus: '' }) })}>
          移除{missing}条件
        </Button>} />
    );
  }
  if (!offersTrack(track, year)) {
    return (
      <EmptyState title={`${year} 年未设${label === '技能' ? '技能大赛免试' : '专项计划'}`}
        description={trackExamNote(track, year)}
        action={<>
          <Button onClick={() => update({ track: 'regular', includeEmpty: '' })}>查看普通计划</Button>
          <Button variant="outline" onClick={() => update({ year: '2026', includeEmpty: '' })}>查 2026 年</Button>
        </>} />
    );
  }
  if (noScope) {
    return (
      <EmptyState title={`${year} 年缺少分专业报考范围`}
        description="现有资料无法判断专业是否对口。仍可查阅当年招生计划，或切换至有简章范围的年份。"
        action={<>
          <Button onClick={() => update({ major: '', allMajors: '1', tab: 'all' })}>查看当年招生</Button>
          {year < 2026 && <Button variant="outline" onClick={() => update({ year: '2026' })}>查 2026 年</Button>}
        </>} />
    );
  }
  if (noBreakdown) {
    return (
      <EmptyState title={`${year} 年没有分专业的${label}计划数据`}
        description="学校可能只公布了全校名额。请查看当年的学校招生简章或切换考生类别。"
        action={<>
          <Button onClick={() => update({ track: 'regular' })}>查看普通计划</Button>
          <Button variant="outline" onClick={() => update({ includeEmpty: '1' })}>查看未公布项</Button>
        </>} />
    );
  }
  const canBroaden = !!juniorMajor && scope !== 'all';
  return (
    <EmptyState title="没有符合条件的招生计划"
      description={filtered ? '可移除部分条件，或保留考生类别和报考范围重新筛选。'
        : track !== 'regular' && track !== 'all' ? '部分学校没有将名额分配到专业，请查阅简章并向招办核实。'
        : canBroaden ? '可放宽报考范围，查看其他匹配计划。' : '可更换年份或专科专业，未公布的报考范围请向学校确认。'}
      action={<>
        {filtered && <Button onClick={reset} variant="secondary">重置筛选</Button>}
        {target && <Button onClick={() => update({ focus: '' })} variant="outline">查看全部专业</Button>}
        {canBroaden && <Button onClick={() => update({ tab: 'all' })} variant="secondary">查看全部匹配</Button>}
        {!filtered && !target && !canBroaden && onlyPositive && <Button onClick={() => update({ includeEmpty: '1' })} variant="outline">含零名额及未公布</Button>}
      </>} />
  );
}
