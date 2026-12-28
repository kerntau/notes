'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parsePlanYear } from '@/lib/zsb/query';
import { Button } from '@/components/ui/button';
import { Compare } from '@/components/ui/icons';
import { DialogBody, DialogFrame } from '@/components/ui/adaptive-dialog';
import { LoadingRows } from '@/components/ui/loading-rows';
import dynamic from 'next/dynamic';

const ComparisonDialog = dynamic(() => import('./comparison-dialog').then((m) => m.ComparisonDialog), {
  loading: () => <DialogBody><LoadingRows rows={6} /></DialogBody>,
});

export type CompareRequest = {
  schoolId?: string;
  majorId?: string;
  year?: number;
  candidates?: string[];
};

export type Selection = { ids: string[]; year: number; majorId: string };

const SelectionContext = createContext<{ saved: Selection; save: (next: Selection) => void } | null>(null);

const STORAGE_KEY = 'zsb:comparison';

function previousSelection(): Selection {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved?.ids) && saved.ids.length <= 3 && saved.ids.every((id: unknown) => typeof id === 'string')) {
      return {
        ids: [...new Set<string>(saved.ids)],
        year: parsePlanYear(saved.year),
        majorId: typeof saved.majorId === 'string' ? saved.majorId : '',
      };
    }
  } catch {
    // 无痕窗口禁用存储时仍可在本次抽屉中完成比较。
  }
  return { ids: [], year: 2026, majorId: '' };
}

function persist(selection: Selection) {
  try {
    if (!selection.ids.length) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // 本地偏好写入失败不影响数据展示。
  }
}


/** 目录快捷选择与院校对比抽屉只共享已经确认的院校。 */
export function useComparisonSelection() {
  const state = useContext(SelectionContext);
  if (!state) throw new Error('院校选择需要挂载 ComparisonProvider');
  return state;
}

type OpenCompare = (request?: CompareRequest) => void;
const Context = createContext<OpenCompare | null>(null);

function ComparisonPanel({ request, open, close }: { request: CompareRequest; open: boolean; close: () => void }) {
  const { saved, save } = useComparisonSelection();
  const [editing, setEditing] = useState(() => saved.ids.length < 2 || Boolean(request.schoolId && !saved.ids.includes(request.schoolId)));
  return (
    <DialogFrame title="院校对比" icon={<Compare size={20} className="text-primary" />} width={820} open={open} close={close}
      extra={!editing && <Button variant="ghost" className="text-primary" onClick={() => setEditing(true)}>编辑院校</Button>}>
      <ComparisonDialog request={request} open={open} saved={saved} save={save} close={close}
        editing={editing} setEditing={setEditing} />
    </DialogFrame>
  );
}

/** 共用同一个对比抽屉，只在用户主动进入时加载院校及当年计划。 */
export function ComparisonProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Selection>({ ids: [], year: 2026, majorId: '' });
  useEffect(() => { setSaved(previousSelection()); }, []);
  const save = useCallback((next: Selection) => {
    persist(next);
    setSaved(next);
  }, []);
  const selection = useMemo(() => ({ saved, save }), [saved, save]);
  const [dialog, setDialog] = useState<{ sequence: number; request: CompareRequest; open: boolean }>();
  const open = useCallback<OpenCompare>((request = {}) => {
    setDialog((previous) => ({ sequence: (previous?.sequence ?? 0) + 1, request, open: true }));
  }, []);
  return (
    <Context.Provider value={open}>
      <SelectionContext.Provider value={selection}>
        {children}
        {dialog && <ComparisonPanel key={dialog.sequence} request={dialog.request} open={dialog.open}
          close={() => setDialog({ ...dialog, open: false })} />}
      </SelectionContext.Provider>
    </Context.Provider>
  );
}

/** 从院校、专业、招生详情等不同位置带入当前对比条件。 */
export function useSchoolComparison() {
  const open = useContext(Context);
  if (!open) throw new Error('院校对比需要挂载 ComparisonProvider');
  return open;
}

/** 当入口空间有限时缩短按钮文案，读屏始终提供完整名称。 */
export function CompareButton({ label = '院校对比', className, ...request }: CompareRequest & { label?: string; className?: string }) {
  const open = useSchoolComparison();
  return (
    <Button type="button" variant="ghost" aria-label={label === '对比' ? '院校对比' : label}
      aria-haspopup="dialog" className={className ?? 'text-primary'} onClick={() => open(request)}>
      <Compare size={17} />{label}
    </Button>
  );
}
