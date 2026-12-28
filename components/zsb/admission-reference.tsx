import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import type { MajorEntity, SchoolEntity } from '@/lib/zsb/data';
import { formatNumber } from '@/lib/zsb/metrics';
import { cleanCourse } from '@/lib/zsb/major-topics.mjs';
import { readMajorPlans, readPlansByYear, readSchoolPlans } from '@/lib/zsb/server';

type Entity = SchoolEntity | MajorEntity;
const isSchool = (entry: Entity): entry is SchoolEntity => 'latestMajorCount' in entry;

/** 只在该院校或专业最近有招生记录的年度提取计划与考试科目。 */
export function admissionSummary(entry: Entity) {
  const year = entry.lastYear ?? 2026;
  const school = isSchool(entry);
  const rows = school ? readSchoolPlans(entry.id, year) : readMajorPlans(entry.id, year);
  const location = school ? [entry.location, entry.schoolCategory || entry.type].filter(Boolean).join(' · ') : entry.majorCategory;
  const label = entry.name + (location ? '（' + location + '）' : '');
  const period = entry.isActive2026 ? `${year} 年` : `2026 年未列入招生名单，最近招生年份为 ${year} 年，`;
  const range = school ? `开设 ${entry.latestMajorCount} 个专升本专业` : `有 ${entry.latestSchoolCount} 所院校招生`;
  const seats = entry.latestPlan != null ? `，总计划 ${formatNumber(entry.latestPlan)} 人` : '';
  const sample = rows.slice(0, 3).map((row) => school ? row.major : row.school);
  const extra = rows.length > sample.length ? '等' : '';
  const names = sample.length ? (school ? '招生专业有' : '招生院校有') + sample.join('、') + extra + '。' : '';
  return label + period + range + seats + '。' + names;
}

/** 以当年共同招生的专业或同学科的共同招生院校为依据，提供进一步比较的对象。 */
export function AdmissionReference({ entity }: { entity: Entity }) {
  const year = entity.lastYear ?? 2026;
  const school = isSchool(entity);
  const rows = readPlansByYear(year);
  const source = rows.filter((row) => (school ? row.schoolId : row.majorId) === entity.id);
  const ids = new Set(source.map((row) => school ? row.majorId : row.schoolId));
  const subjects = [...new Set(source.flatMap((row) => [row.examCourse1, row.examCourse2]).map((name) => cleanCourse(name)).filter(Boolean))];
  const candidates = new Map<string, { name: string; count: number }>();
  for (const row of rows) {
    if (!school && row.majorCategory !== entity.majorCategory) continue;
    const id = school ? row.schoolId : row.majorId;
    if (id === entity.id || !ids.has(school ? row.majorId : row.schoolId)) continue;
    const match = candidates.get(id) ?? { name: school ? row.school : row.major, count: 0 };
    match.count++;
    candidates.set(id, match);
  }
  const related = [...candidates].sort((a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name, 'zh-CN')).slice(0, 3);
  return (
    <section className="mt-8 border-t border-border pt-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-lg font-semibold">{year} 年招生摘要</h2>
        <Link prefetch={false} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary" href={`/trends/${year}/`}>
          当年政策与计划<ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="grid gap-x-12 gap-y-3 lg:grid-cols-[1.5fr_minmax(360px,1fr)]">
        <div className="max-w-3xl space-y-2 text-sm leading-7 text-secondary-foreground">
          <p>{admissionSummary(entity)}</p>
          {subjects.length > 0 && <p>专业课包括{subjects.slice(0, 3).join('、')}{subjects.length > 3 ? '等' : ''}，请按{school ? '报考专业' : '招生院校'}核对具体科目。</p>}
          {school && entity.zsbWebsite && <a href={entity.zsbWebsite} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">学校招生信息<ArrowRight size={15} aria-hidden /></a>}
        </div>
        {!!related.length && (
          <nav aria-label={school ? '相同专业的招生院校' : '同学科的其他专业'}>
            {related.map(([id, item]) => (
              <Link key={id} prefetch={false} href={`/${school ? 'schools' : 'majors'}/${id}/?year=${year}`}
                className="flex min-h-11 items-center justify-between gap-3 border-b border-border py-2 text-sm font-medium hover:text-primary">
                {item.name}
                <span className="tnum shrink-0 text-caption font-normal text-muted-foreground">{school ? '同招 ' + item.count + ' 个专业' : item.count + ' 所共同院校'}</span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
