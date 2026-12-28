'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DialogBody } from '@/components/ui/adaptive-dialog';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/feedback';
import { LoadingRows } from '@/components/ui/loading-rows';
import { SelectField } from '@/components/ui/select';
import { loadMajors, loadPlans, loadSchools, type SchoolEntity } from '@/lib/zsb/data';
import { buildItems, parsePlanYear, PLAN_YEARS, type QueryItem } from '@/lib/zsb/query';
import { sharedMajors } from '@/lib/zsb/school-comparison';
import { SchoolChooser } from './school-chooser';
import { ComparisonTable } from './comparison-table';
import type { Selection, CompareRequest } from './provider';
import './comparison.css';

type Catalog = { year: number; schools: SchoolEntity[]; items: QueryItem[]; majors: Map<string, string> };

/** 查看模式沿用上次确认的选择，编辑中的未提交院校不会覆盖它。 */
export function ComparisonDialog({ request, open, close, saved, save, editing, setEditing }: {
  editing: boolean;
  setEditing: (value: boolean) => void;
  request: CompareRequest;
  open: boolean;
  close: () => void;
  saved: Selection;
  save: (selection: Selection) => void;
}) {
  const [selection, setSelection] = useState<Selection>(() => {
    const { schoolId } = request;
    const ids = schoolId && !saved.ids.includes(schoolId) && saved.ids.length < 3 ? [...saved.ids, schoolId] : saved.ids;
    return { ids, year: request.year ?? saved.year, majorId: request.majorId ?? (schoolId ? '' : saved.majorId) };
  });
  const [catalog, setCatalog] = useState<Catalog>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { ids, year, majorId } = selection;
  const fields = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setFailed(false);
    Promise.all([loadSchools(), loadPlans([year]), loadMajors()]).then(([schools, rows, majors]) => {
      if (!active) return;
      const names = new Map(majors.map((item) => [item.id, item.name]));
      setCatalog({ year, schools, items: buildItems(rows, year, 'all', ''), majors: names });
      setSelection((current) => {
        const valid = current.ids.filter((id) => schools.some((item) => item.id === id));
        return { ...current, ids: valid, majorId: names.has(current.majorId) ? current.majorId : '' };
      });
    }).catch((error) => {
      if (!active) return;
      console.error('加载院校对比失败', error);
      setFailed(true);
    });
    return () => { active = false; };
  }, [year, attempt, open]);

  const choosing = editing || ids.length < 2;
  const ready = catalog?.year === year && !failed;
  const selected = useMemo(() => ids.flatMap((id) => catalog?.schools.find((s) => s.id === id) ?? []), [ids, catalog]);
  const options = useMemo(() => {
    const choices = sharedMajors(catalog?.items ?? [], choosing ? [] : ids);
    const current = catalog?.majors.get(majorId);
    if (current && !choices.some((choice) => choice.value === majorId)) {
      choices.unshift({ value: majorId, label: current, count: 0 });
    }
    return [
      { value: '', label: '全校招生' },
      ...choices.map(({ value, label, count }) => ({ value, label, description: count ? count + ' 所' : '未招生' })),
    ];
  }, [ids, catalog, majorId, choosing]);

  function change(patch: Partial<Selection>) {
    const next = { ...selection, ...patch };
    setSelection(next);
    if (!choosing) save(next);
  }

  function showResults() {
    save(selection);
    if (!ids.length) return close();
    setEditing(false);
    fields.current?.parentElement?.scrollTo({ top: 0 });
    fields.current?.focus({ preventScroll: true });
  }

  const removing = !ids.length && saved.ids.length > 0;
  const footer = choosing && ready && (
    <div className="flex items-center gap-3">
      <Button variant="ghost" disabled={ids.length === 0} onClick={() => change({ ids: [] })}>清空</Button>
      <Button className="h-11 flex-1" disabled={ids.length < 2 && !removing} onClick={showResults}>
        {removing ? '确认清空对比' : ids.length >= 2 ? '对比 ' + ids.length + ' 所院校' : '请选择 2 至 3 所院校'}
      </Button>
    </div>
  );

  return (
    <DialogBody footer={footer}>
      <div ref={fields} tabIndex={-1} className="comparison outline-none">
        <div className="compare-fields">
          <SelectField label="对比年份" isLabelHidden options={PLAN_YEARS} value={String(year)}
            onChange={(value) => change({ year: parsePlanYear(value) })} />
          <SelectField label="对比专业" isLabelHidden hasSearch options={options} value={majorId}
            isDisabled={!ready || options.length < 2} onChange={(value) => change({ majorId: value })}
            searchPlaceholder="搜索本科专业" emptySearchText="所选院校没有该专业" />
        </div>
        {failed ? (
          <ErrorState message="暂时无法读取招生数据，请检查网络后重试。"
            action={<Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>重新加载</Button>} />
        ) : !ready || !catalog ? <LoadingRows rows={6} /> : choosing ? (
          <SchoolChooser catalog={catalog} selected={selected} request={request} majorId={majorId}
            onChange={(ids) => change({ ids })} />
        ) : (
          <ComparisonTable schools={selected} items={catalog.items} year={year} majorId={majorId} close={close} />
        )}
      </div>
    </DialogBody>
  );
}
