'use client';

import { useEffect, useState } from 'react';

const TARGET = new Date('2027-04-17T09:00:00+08:00').getTime();

type Left = { days: number; hours: number; minutes: number; seconds: number; isOver: boolean };

const EMPTY: Left = { days: 0, hours: 0, minutes: 0, seconds: 0, isOver: false };

function Unit({ value, label, wide }: { value: number; label: string; wide?: boolean }) {
  const text = wide ? String(value) : String(value).padStart(2, '0');
  return (
    <div className="flex min-w-[60px] flex-col items-center sm:min-w-[88px]">
      <div
        key={text}
        className="animate-[fadeIn_320ms_ease-out] text-4xl font-extrabold leading-none tabular-nums tracking-tight sm:text-6xl"
      >
        {text}
      </div>
      <span className="mt-2 text-[11px] font-medium tracking-[0.18em] text-fd-muted-foreground sm:mt-3 sm:text-xs">
        {label}
      </span>
    </div>
  );
}

function Colon() {
  return (
    <div className="flex h-[2.4rem] translate-y-[-2px] animate-pulse items-center justify-center text-xl font-bold text-sky-600/70 sm:h-[3.4rem] sm:text-3xl dark:text-sky-400/70">
      :
    </div>
  );
}

function useCountdown(): Left {
  const [left, setLeft] = useState<Left>(EMPTY);

  useEffect(() => {
    const tick = () => {
      const diff = TARGET - Date.now();
      if (diff <= 0) {
        setLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isOver: true });
        return;
      }
      setLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
        isOver: false,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return left;
}

export function Countdown() {
  const left = useCountdown();

  if (left.isOver) {
    return (
      <div className="flex flex-col items-center">
        <p className="text-lg font-bold text-sky-600 sm:text-xl dark:text-sky-400">
          🎉 考试已开始，祝逢考必过！
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <p className="mb-5 text-center text-xs font-medium tracking-wide text-fd-muted-foreground sm:text-sm">
        2027 年湖北省专升本考试 · 4 月 17 日 · 还有
      </p>
      <div className="flex items-start justify-center gap-1.5 sm:gap-5">
        <Unit value={left.days} label="天" wide />
        <Colon />
        <Unit value={left.hours} label="时" />
        <Colon />
        <Unit value={left.minutes} label="分" />
        <Colon />
        <Unit value={left.seconds} label="秒" />
      </div>
    </div>
  );
}
