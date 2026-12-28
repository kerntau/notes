'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button';
import { Input } from './input';
import { X } from './icons';
import { cn } from './cn';

/** 保留搜索框焦点，清空时同步撤销列表筛选。 */
export function SearchField({ value, label, placeholder, onChange, startIcon, isLabelHidden, hasClear, containerClassName }: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  startIcon?: ReactNode;
  isLabelHidden?: boolean;
  hasClear?: boolean;
  containerClassName?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [composing, setComposing] = useState<string | null>(null);
  const text = composing ?? value;
  return (
    <div className={containerClassName}>
      <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'mb-1 block text-sm font-medium'}>{label}</label>
      <div className="relative">
        {startIcon && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">{startIcon}</span>}
        <Input ref={ref} id={id} value={text}
          onCompositionStart={(event) => setComposing(event.currentTarget.value)}
          onCompositionEnd={(event) => {
            setComposing(null);
            onChange(event.currentTarget.value);
          }}
          onChange={(event) => {
            if (composing !== null || (event.nativeEvent as InputEvent).isComposing) setComposing(event.target.value);
            else onChange(event.target.value);
          }}
          placeholder={placeholder} autoComplete="off" enterKeyHint="search"
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || composing !== null || event.nativeEvent.keyCode === 229) {
              event.stopPropagation();
              return;
            }
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape' && value) {
              event.preventDefault();
              event.stopPropagation();
              onChange('');
            }
          }}
          className={cn(startIcon && 'pl-9', hasClear && text && 'pr-11')} />
        {hasClear && text && (
          <Button variant="ghost" size="icon" aria-label="清空搜索" className="absolute top-1/2 right-0 -translate-y-1/2"
            onClick={() => { setComposing(null); onChange(''); ref.current?.focus(); }}>
            <X aria-hidden size={16} />
          </Button>
        )}
      </div>
    </div>
  );
}
