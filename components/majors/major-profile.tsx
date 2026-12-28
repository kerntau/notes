import { useMemo } from 'react';
import { AdmissionFigures, AdmissionYear } from '@/components/ui/admission-details';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { Check } from '@/components/ui/icons';
import type { MajorEntity } from '@/lib/zsb/data';
import { formatAnnualFee, formatNumber } from '@/lib/zsb/metrics';
import { schoolCategoryOf, type QueryItem, type Track } from '@/lib/zsb/query';
import { summarizeAdmissions } from '@/lib/zsb/school-comparison';
import type { CourseCluster } from '@/lib/zsb/analysis';

function PlanHistory({ entity, year, choose }: { entity: MajorEntity; year: number; choose: (year: number) => void }) {
  const latest = entity.lastYear ?? year;
  // 以最近一次招生为终点分组，同一组内切换年份时柱子的位置保持固定。
  const end = Math.max(Math.min(latest, (entity.firstYear ?? year) + 4), latest - Math.floor((latest - year) / 5) * 5);
  const start = Math.max(end - 4, entity.firstYear ?? end);
  const recent = Array.from({ length: end - start + 1 }, (_, i) => ({
    year: start + i, plan: entity.planByYear[start + i] ?? null,
  }));
  const maximum = Math.max(1, ...recent.map(({ plan }) => plan ?? 0));
  const previous = entity.planByYear[year - 1];
  const current = entity.planByYear[year];
  const delta = previous == null || current == null ? null : current - previous;
  return (
    <figure className="major-trajectory tnum">
      <figcaption>
        <strong>历年总计划</strong>
        {delta != null && <span>较 {year - 1} 年{delta === 0 ? '持平' : (delta > 0 ? '增招 ' : '减招 ') + formatNumber(Math.abs(delta)) + ' 人'}</span>}
      </figcaption>
      <ol aria-label="按招生年份查看院校">
        {recent.map((entry) => (
          <li key={entry.year}>
            <button type="button" disabled={entry.plan == null} aria-pressed={entry.year === year}
              onClick={() => choose(entry.year)}>
              <span>{entry.year}<span className="sr-only"> 年总计划 </span></span>
              <i aria-hidden style={{ height: 'calc((100% - 3.4rem) * ' + (entry.plan ?? 0) / maximum + ')' }} />
              <b>{formatNumber(entry.plan)}<span className="sr-only">{entry.plan == null ? '无招生记录' : ' 人'}</span></b>
            </button>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** 年份、指标及院校名单同步变更，科目按钮按相同专业课的实际院校数筛选。 */
export function MajorProfile({ entity, plans, year, track, chooseYear, courses, activeCourse, chooseCourse }: {
  entity: MajorEntity;
  plans: QueryItem[];
  track: Track;
  year: number;
  chooseYear: (year: number) => void;
  courses: Pick<CourseCluster, 'course' | 'schools'>[];
  activeCourse: string;
  chooseCourse: (course: string) => void;
}) {
  const figures = useMemo(() => summarizeAdmissions(plans), [plans]);
  const publicCount = plans.filter(({ row }) => schoolCategoryOf(row) === '公办').length;
  const codes = [...new Set(plans.map(({ row }) => row.code).filter(Boolean))];
  const tuition = formatAnnualFee(figures.tuition);
  const frequent = courses.filter((entry) => entry.schools > 1 || courses.length === 1).slice(0, 3);
  const active = courses.find((item) => item.course === activeCourse);
  if (active && !frequent.includes(active)) frequent.splice(2, 1, active);
  return (
    <div className="major-profile">
      <div className="min-w-0">
        <div className="flex items-center gap-3 sm:gap-4">
          <MajorCategoryBadge majorId={entity.id} name={entity.name} category={entity.majorCategory} size="lg" />
          <div className="min-w-0">
            <h1 className="page-title">{entity.name}</h1>
            <div className="tnum mt-1 flex flex-wrap items-center gap-x-3 text-caption text-[var(--c-fg-sub)] sm:text-sm">
              {entity.majorCategory && <span className="font-medium text-primary">{entity.majorCategory}</span>}
              {codes.length > 0 && <span>{codes.join(' / ')}</span>}
              <AdmissionYear year={year} years={[...entity.years].reverse()} onChange={chooseYear} />
              {!entity.isActive2026 && <span className="text-[var(--c-amber)]">2026 年未招生</span>}
            </div>
          </div>
        </div>
        <div className="major-info tnum">
          <span>{plans.length} 所院校 · 公办 {publicCount} · 民办 {plans.length - publicCount}</span>
          {tuition && <span>学费 {tuition}</span>}
        </div>
        <AdmissionFigures track={track} rows={plans.map(({ row }) => row)} year={year} plan={figures.total} regular={figures.regular} applicants={figures.applicants} rate={figures.ratePct} />
        {(track === 'all' || track === 'regular') && figures.partial && <p className="mt-2 text-xs text-muted-foreground">计划报名比按有可比数据的 {figures.sample} 所院校计算。</p>}
      </div>
      {entity.years.length > 1 && <PlanHistory entity={entity} year={year} choose={chooseYear} />}
      {frequent.length > 0 && (
        <div className="major-topics" role="group" aria-label="按常考专业课筛选">
          <span>专业课筛选</span>
          {frequent.map(({ course, schools }) => (
            <button type="button" key={course} aria-pressed={activeCourse === course}
              onClick={() => chooseCourse(activeCourse === course ? '' : course)}>
              {activeCourse === course && <Check size={14} />}
              <span>{course}</span><small>{schools} 校</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
