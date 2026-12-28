import { ChevronDown } from '@/components/ui/icons';

/** 保留标题内的年份选择器，触屏调用系统列表，键盘可直接逐年选择。 */
export function AnnualHeading({ title, years, year, onSelect }: {
  title: string;
  years: number[];
  year: number;
  onSelect: (year: number) => void;
}) {
  return (
    <h2 className="annual-heading">
      <span className="annual-picker tnum">
        <span aria-hidden>{year} 年</span>
        <ChevronDown size={16} aria-hidden />
        <select value={year} aria-label={title + '年份'} onChange={(event) => onSelect(Number(event.target.value))}>
          {years.slice().reverse().map((item) => <option key={item} value={item}>{item} 年</option>)}
        </select>
      </span>
      {title}
    </h2>
  );
}
