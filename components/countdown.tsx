'use client';

import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import examDates from '@/content/data/exam-dates.json';
import { useI18n } from '@/lib/i18n';

type Upcoming = { year: number; label: string; date: string; status: string };

const TARGET_2027 = (examDates.upcoming as Upcoming[]).find((i) => i.year === 2027) ?? {
  year: 2027,
  label: '考试',
  date: '2027-04-17',
  status: '预计',
};
const TARGET_MS = new Date(`${TARGET_2027.date}T09:00:00+08:00`).getTime();

/** 现代柔和胶囊考期倒计时提示条：按天展示预计考期与剩余天数。 */
export function Countdown() {
  const { t } = useI18n();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const days =
    now === null ? '--' : String(Math.max(0, Math.ceil((TARGET_MS - now) / 86_400_000)));

  return (
    <div
      role="timer"
      aria-label={t('距离 2027 年湖北专升本预计考试日天数', 'Days remaining until the estimated 2027 Hubei ZSB exam')}
      className="tnum inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-[var(--c-accent-soft)] px-3 py-1 text-xs font-medium text-[var(--c-accent)] sm:text-sm"
    >
      <Calendar size={14} strokeWidth={2} className="shrink-0" aria-hidden />
      <span>{t(`2027 统考（预计 ${TARGET_2027.date}）`, `2027 Exam (Est. ${TARGET_2027.date})`)}</span>
      <span className="hidden h-3 w-px bg-[var(--c-accent)]/30 min-[400px]:inline-block" aria-hidden />
      <span>
        {t('距考试 ', '')}
        <strong className="font-bold">{days}</strong>
        {t(' 天', ' days left')}
      </span>
    </div>
  );
}
