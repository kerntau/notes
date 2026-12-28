'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, Copy, Phone } from '@/components/ui/icons';

/** 复制按钮显示的招办电话，完整联系方式与值班时间可在提示中查看。 */
export function AdmissionsPhone({ phone, display = phone, hours }: {
  phone: string;
  display?: string;
  hours?: string | null;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = setTimeout(() => setStatus('idle'), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(display);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <>
      <Button onClick={copy} className="tnum h-auto min-h-11 max-w-full bg-white py-1 text-left whitespace-normal" variant="secondary" size="sm" title={hours ? `${phone}（${hours}）` : phone}>
        <Phone size={12} className="text-[var(--c-accent)]" />
        <span className="min-w-0 break-words">招办 {display.split(/(\d{3,4}[-－—]\d{7,8}|\d{7,11})/g).map((part, index) =>
          index % 2 ? <span className="whitespace-nowrap" key={index}>{part}</span> : part)}</span>
        {status === 'copied' ? <Check size={12} className="text-[var(--c-emerald)]" /> : <Copy size={11} />}
      </Button>
      <span role="status" className={status === 'manual' ? 'select-text break-all' : 'sr-only'}>
        {status === 'manual' ? `请手动复制 ${display}` : status === 'copied' ? '电话已复制' : ''}
      </span>
    </>
  );
}
