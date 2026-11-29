'use client';

import { useEffect, useState } from 'react';
import examDates from '@/content/data/exam-dates.json';
import { useI18n } from '@/lib/i18n';

type Upcoming = { year: number; label: string; date: string; status: string };
type History = { year: number; date: string };

const TARGET_2027 = (examDates.upcoming as Upcoming[]).find((i) => i.year === 2027) ?? {
  year: 2027,
  label: '考试',
  date: '2027-04-17',
  status: '预计',
};
const HISTORY = (examDates.history as History[]).slice(-3);
const PREV_EXAM_DATE = HISTORY[HISTORY.length - 1]?.date ?? '2026-04-17';
const START_MS = new Date(`${PREV_EXAM_DATE}T09:00:00+08:00`).getTime();
const TARGET_MS = new Date(`${TARGET_2027.date}T09:00:00+08:00`).getTime();
const pad = (n: number) => String(n).padStart(2, '0');

/** 紧凑实时考期横条：自然融入门户实景横幅，不抢占大块版面。 */
export function Countdown() {
  const { t } = useI18n();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = now === null ? null : Math.max(0, TARGET_MS - now);
  const days = diff === null ? '--' : String(Math.floor(diff / 86400000));
  const hours = diff === null ? '--' : pad(Math.floor((diff % 86400000) / 3600000));
  const minutes = diff === null ? '--' : pad(Math.floor((diff % 3600000) / 60000));
  const seconds = diff === null ? '--' : pad(Math.floor((diff % 60000) / 1000));

  const elapsedPct =
    now === null || TARGET_MS <= START_MS
      ? null
      : Math.min(100, Math.max(0, Math.round(((now - START_MS) / (TARGET_MS - START_MS)) * 100)));

  return (
    <div
      role="timer"
      aria-label={t('距离 2027 年湖北专升本预计考试日倒计时', 'Countdown to the estimated 2027 Hubei ZSB exam date')}
      className="tnum inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white/90 backdrop-blur-md sm:gap-x-3 sm:px-3.5 sm:py-2"
    >
      <span className="font-medium text-white/80">
        {t(`距 2027 统考（预计 ${TARGET_2027.date}）`, `2027 Exam (Est. ${TARGET_2027.date})`)}
      </span>
      <span className="inline-flex items-baseline gap-0.5 font-mono sm:gap-1">
        <strong className="text-base font-bold leading-none text-[var(--c-banner-gold)] sm:text-lg">{days}</strong>
        <span className="text-white/75">{t('天', 'd')}</span>
        <strong className="ml-1 text-sm font-semibold text-white">{hours}</strong>
        <span className="text-white/65">{t('时', 'h')}</span>
        <strong className="ml-0.5 text-sm font-semibold text-white">{minutes}</strong>
        <span className="text-white/65">{t('分', 'm')}</span>
        <strong className="ml-0.5 text-sm font-semibold text-white/80">{seconds}</strong>
        <span className="text-white/65">{t('秒', 's')}</span>
      </span>
      {elapsedPct !== null && (
        <span className="hidden border-l border-white/20 pl-3 text-white/70 sm:inline">
          {t(`备考周期已过 ${elapsedPct}%`, `${elapsedPct}% of prep cycle elapsed`)}
        </span>
      )}
    </div>
  );
}
