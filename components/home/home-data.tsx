'use client';

import { useUrlParams } from '@/lib/use-url-params';
import { HomeSchoolBoard, type HomeSchoolItem } from './home-school-board';
import { HomeTrends, type HomeTrendPoint } from './home-trends';

/** 两个概览共享首页地址，进入详情再返回时保留查看的分类、列表长度和年份。 */
export function HomeData({ schools, annual }: { schools: HomeSchoolItem[]; annual: HomeTrendPoint[] }) {
  const { params, update } = useUrlParams({ board: 'public', expanded: '', chart: 'scale', year: '' });
  return (
    <>
      <HomeSchoolBoard schools={schools} board={params.board} expanded={params.expanded === '1'}
        onChange={(board, expanded) => update({ board, expanded: expanded ? '1' : '' })} />
      <HomeTrends rows={annual} tab={params.chart === 'split' ? 'split' : 'scale'} year={Number(params.year)}
        onChange={(chart, year) => update({ chart, year: year === annual.at(-1)?.year ? '' : String(year) })} />
    </>
  );
}
