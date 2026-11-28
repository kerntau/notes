'use client';

import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import examDates from '@/content/data/exam-dates.json';

type Upcoming = { year: number; label: string; date: string; status: string };
type History = { year: number; date: string };

const TARGET_2027 = (examDates.upcoming as Upcoming[]).find((i) => i.year === 2027) ?? {
  year: 2027,
  label: '考试',
  date: '2027-04-17',
  status: '预计',
};
const HISTORY = (examDates.history as History[]).slice(-3);
const TARGET_MS = new Date(`${TARGET_2027.date}T09:00:00+08:00`).getTime();
const pad = (n: number) => String(n).padStart(2, '0');

export function Countdown() {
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

  const units = [
    { val: days, unit: '天', accent: true },
    { val: hours, unit: '时', accent: false },
    { val: minutes, unit: '分', accent: false },
    { val: seconds, unit: '秒', accent: false },
  ];

  return (
    <div className="flex flex-col items-center">
      <div className="tnum inline-flex items-center gap-2 rounded-full border border-[var(--c-border)] bg-[var(--c-card)] px-3.5 py-1 text-xs text-[var(--c-fg-sub)] shadow-xs">
        <CalendarDays size={13} strokeWidth={1.8} className="text-[var(--c-accent)]" aria-hidden />
        <span>距离 2027 年考试（预计 {TARGET_2027.date}）</span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-2.5 sm:gap-4">
        {units.map((u) => (
          <div
            key={u.unit}
            className="countdown-tile flex min-w-[74px] flex-col items-center rounded-lg px-3 py-4 sm:min-w-[116px] sm:px-5 sm:py-5"
          >
            <span
              className={
                u.accent
                  ? 'tnum text-3xl font-bold tracking-tight text-[var(--c-accent)] sm:text-5xl'
                  : 'tnum text-3xl font-bold tracking-tight text-[var(--c-fg)] sm:text-5xl'
              }
            >
              {u.val}
            </span>
            <span className="mt-1.5 text-xs font-medium text-[var(--c-muted-fg)]">{u.unit}</span>
          </div>
        ))}
      </div>

      <p className="tnum mt-5 text-xs text-[var(--c-muted-fg)]">
        近三年全省统考日：{HISTORY.map((h) => h.date).join(' · ')}（按 4 月中旬规律预估，以省教育厅通知为准）
      </p>
    </div>
  );
}
