'use client';

import Link from 'next/link';
import { BrowseLink } from '@/components/browse-link';
import { useSchoolComparison } from '@/components/schools/compare/provider';
import { CalendarDays, ChartNoAxesCombined, ChevronRight, Compare, ScoreSheet, type Icon } from '@/components/ui/icons';

function Tool({ icon: Icon, title, detail }: { icon: Icon; title: string; detail: string }) {
  return (
    <>
      <Icon className="shortcut-icon" size={26} aria-hidden />
      <span><strong>{title}</strong><small>{detail}</small></span>
      <ChevronRight size={16} aria-hidden />
    </>
  );
}

/** 快捷区提供需要多步才能找到的查询，保持导航栏用于切换目录。 */
export function HomeTools({ year }: { year: number }) {
  const compare = useSchoolComparison();
  return (
    <nav aria-label="常用查询" className="home-shortcuts">
      <button type="button" onClick={() => compare()} aria-haspopup="dialog">
        <Tool icon={Compare} title="院校对比" detail="对照名额、学费与考试" />
      </button>
      <BrowseLink href="/analysis/">
        <Tool icon={ChartNoAxesCombined} title="择校分析" detail="比较竞争与同考科目" />
      </BrowseLink>
      <Link prefetch={false} href="/trends/scores/">
        <Tool icon={ScoreSheet} title="分数线" detail={year + ' 年单科线与最低分'} />
      </Link>
      <a href="#exam-calendar">
        <Tool icon={CalendarDays} title="备考日历" detail="报名与考试时间" />
      </a>
    </nav>
  );
}
