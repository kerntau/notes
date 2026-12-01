'use client';

// 政务顶栏实时日期与 2027 统考倒计时：水合前展示占位符 `--`，水合后输出精确天数。

import { useEffect, useState } from 'react';
import { Tooltip } from '@/components/ui/tooltip';
import examDates from '@/content/data/exam-dates.json';
import { useI18n } from '@/lib/i18n';

type Upcoming = { year: number; label: string; date: string; status: string; note?: string };
type HistoryItem = { year: number; date: string; note?: string };

const TARGET_2027 = (examDates.upcoming as Upcoming[]).find((i) => i.year === 2027) ?? {
  year: 2027,
  label: '考试',
  date: '2027-04-17',
  status: '预计',
  note: '按4月中旬规律预估，待省教育厅公布',
};
const TARGET_MS = new Date(`${TARGET_2027.date}T09:00:00+08:00`).getTime();
const HISTORY_RECENT = (examDates.history as HistoryItem[]).filter((i) => i.year === 2025 || i.year === 2026);

function formatDateZh(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function formatToday(nowMs: number, isEn: boolean): string {
  const d = new Date(nowMs);
  if (isEn) {
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS_ZH[d.getDay()]}`;
}

/** 顶部实用信息条内联日期与 2027 考期倒计时（全站唯一 role="timer"）。 */
export function Countdown({ compact = false }: { compact?: boolean }) {
  const { t, isEn } = useI18n();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const days =
    now === null ? '--' : String(Math.max(0, Math.ceil((TARGET_MS - now) / 86_400_000)));
  const dateLabel = now === null ? null : formatToday(now, isEn);

  const recentRefZh = HISTORY_RECENT.map((h) => formatDateZh(h.date)).join('、');
  const recentRefEn = HISTORY_RECENT.map((h) => h.date).join(', ');
  const tipContent = (
    <div className="space-y-1">
      <p className="font-medium">
        {t(
          `预估目标日：${formatDateZh(TARGET_2027.date)}（${TARGET_2027.date}）`,
          `Est. exam date: ${TARGET_2027.date}`,
        )}
      </p>
      <p className="opacity-85">
        {t(
          `参考依据：近两年分别为 ${recentRefZh}，${TARGET_2027.note ?? '按 4 月中旬规律预估，待省教育厅公布'}。`,
          `Basis: recent exams fell on ${recentRefEn} (mid-April pattern, pending official notice).`,
        )}
      </p>
    </div>
  );

  return (
    <div
      role="timer"
      aria-label={t('距离 2027 年湖北专升本预计考试日天数', 'Days remaining until the estimated 2027 Hubei ZSB exam')}
      className="tnum inline-flex min-w-0 items-center gap-1.5 text-xs text-[var(--c-fg-sub)]"
    >
      {!compact && dateLabel && (
        <>
          <span className="hidden truncate sm:inline">{dateLabel}</span>
          <span className="hidden text-[var(--c-border-strong)] sm:inline" aria-hidden>·</span>
        </>
      )}
      <Tooltip side="bottom" content={tipContent}>
        <span
          tabIndex={0}
          className="cursor-help truncate underline decoration-[var(--c-border-strong)] decoration-dotted underline-offset-4 outline-none focus-visible:text-[var(--c-accent)]"
        >
          {t('距 2027 统考预计 ', '2027 Exam in ')}
          <strong className="font-bold text-[var(--c-navy)] dark:text-[var(--c-gold)]">{days}</strong>
          {t(' 天', 'd')}
        </span>
      </Tooltip>
    </div>
  );
}
