'use client';

import { formatNumber } from '@/lib/zsb/metrics';
import { SelectField } from './select';
import { Button } from './button';
import { ArrowRight } from './icons';

/** 图表选年与招生清单共用有记录的年份，跳转前保留当前清单的筛选。 */
export function TrendYear({ years, year, plan, target, onChange, onVisit, label = '总计划' }: {
  years: number[];
  year: number;
  plan?: number | null;
  target: '专业' | '院校';
  label?: '普通计划' | '总计划';
  onChange: (year: number) => void;
  onVisit: (year: number) => void;
}) {
  return (
    <div className="trend-year tnum">
      <SelectField size="sm" variant="ghost" label="趋势年份" isLabelHidden value={String(year)}
        options={years.slice().reverse().map((value) => ({ value: String(value), label: value + ' 年' }))}
        onChange={(value) => onChange(Number(value))} />
      <span>{label} <strong>{formatNumber(plan)}</strong>{plan != null && ' 人'}</span>
      <Button variant="ghost" onClick={() => onVisit(year)} aria-label={'查看 ' + year + ' 年招生' + target}>
        招生{target}<ArrowRight size={15} aria-hidden />
      </Button>
    </div>
  );
}
