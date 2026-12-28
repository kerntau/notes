'use client';

import { useEffect, useState } from 'react';
import { Progress } from '@/components/ui/progress';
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
const PREV_EXAM_DATE = HISTORY[HISTORY.length - 1]?.date ?? '2026-04-17';
const START_MS = new Date(`${PREV_EXAM_DATE}T00:00:00+08:00`).getTime();
const TARGET_MS = new Date(`${TARGET_2027.date}T00:00:00+08:00`).getTime();

/** 只将推算日期用作备考参考，过期后停止计时。 */
export function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // 预计考试只精确到日期。按北京时间跨日时更新，避免秒级计时造成错误的确定感。
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      if (time < TARGET_MS) {
        timer = window.setTimeout(update, 86400000 - (time + 28800000) % 86400000);
      }
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const diff = now === null ? null : Math.max(0, TARGET_MS - now);
  const days = diff === null ? '—' : String(Math.ceil(diff / 86400000));
  const elapsedPct =
    now === null || TARGET_MS <= START_MS
      ? null
      : Math.min(100, Math.max(0, Math.round(((now - START_MS) / (TARGET_MS - START_MS)) * 100)));

  return (
    <div className="exam-countdown tnum">
      <div className="flex flex-wrap items-baseline justify-between gap-1.5">
        <span className="text-sm">{TARGET_2027.year} 年统考</span>
        <time className="text-xs" dateTime={TARGET_2027.date}>{TARGET_2027.status} {Number(TARGET_2027.date.slice(5, 7))} 月 {Number(TARGET_2027.date.slice(8))} 日</time>
      </div>
      {diff === 0 ? (
        <p className="mt-2 font-semibold">预计考试日已到，请查阅最新公告。</p>
      ) : (
        <div role="timer" aria-label="距离预计考试时间">
          <span>约剩 <strong>{days}</strong>天</span>
          {elapsedPct != null && <span className="text-caption">两次考试间隔已过 {elapsedPct}%</span>}
        </div>
      )}
      {elapsedPct != null && <Progress value={elapsedPct} aria-label="从上次考试到预计考试日的进度" />}
    </div>
  );
}
