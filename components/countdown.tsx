'use client';

import { useEffect, useState } from 'react';
import examDates from '@/content/data/exam-dates.json';

type History = { year: number; date: string; note: string };
type Upcoming = { year: number; label: string; date: string; status: string; note: string };

const history = examDates.history as History[];
const upcoming = (examDates.upcoming as Upcoming[]).slice().sort((a, b) => a.date.localeCompare(b.date));

const timeOf = (d: string) => new Date(`${d}T09:00:00+08:00`).getTime();

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const next = now === null ? null : upcoming.find((n) => timeOf(n.date) > now) ?? null;
  const rest = next ? upcoming.filter((n) => timeOf(n.date) >= timeOf(next.date)).slice(0, 3) : [];
  const last = history[history.length - 1];

  let left = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  if (now !== null && next) {
    const diff = timeOf(next.date) - now;
    left = {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  }

  return (
    <div className="flex flex-col items-center">
      {next && now !== null ? (
        <>
          <p className="text-center text-xs text-[var(--c-muted-fg)] sm:text-sm">
            {next.year} 年{next.label} · {next.date}
            <span className="ml-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 ">
              {next.status}
            </span>
            <span className="ml-2">还有</span>
          </p>
          <div className="mt-3 flex items-start justify-center gap-2 sm:gap-5">
            {[
              ['天', left.days, true],
              ['时', left.hours, false],
              ['分', left.minutes, false],
              ['秒', left.seconds, false],
            ].map(([label, value, wide]) => (
              <div key={label as string} className="flex min-w-[56px] flex-col items-center">
                <div className="text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">
                  {wide ? String(value) : pad(value as number)}
                </div>
                <span className="mt-1.5 text-[11px] tracking-[0.15em] text-[var(--c-muted-fg)]">
                  {label as string}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-[var(--c-muted-fg)]">{next.note}</p>
        </>
      ) : (
        <p className="py-6 text-sm text-[var(--c-muted-fg)]">
          {now === null ? '正在读取考试日历…' : `暂无未来考试节点（最近：${last.year} 年 ${last.date}）`}
        </p>
      )}

      {rest.length > 0 && (
        <div className="mt-6 hidden w-full max-w-xl rounded-xl border bg-[var(--c-card)] p-3 text-left sm:block">
          <p className="mb-2 text-xs font-medium text-[var(--c-muted-fg)]">未来 3 个节点</p>
          <ul className="space-y-1.5">
            {rest.map((n) => (
              <li key={n.date} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">
                  {n.date} · {n.year} 年{n.label}
                </span>
                <span className="shrink-0 rounded bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-amber-700 ">
                  {n.status}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--c-muted-fg)]">
            历史：{history.map((h) => `${h.year} ${h.date}`).join('、')}
          </p>
        </div>
      )}
    </div>
  );
}