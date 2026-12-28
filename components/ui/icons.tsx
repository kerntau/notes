import type { SVGProps } from 'react';
import { withBase } from '@/lib/zsb/base-path';

type IconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/** 导航、查询和数据展示共用的图标类型。 */
export type Icon = (props: IconProps) => React.JSX.Element;

/** 以 24 像素为基准，色块独立于描边，缩放时保留内部留白。 */
function draw(outline: string, shade?: string): Icon {
  return function SymbolIcon({ size = 24, strokeWidth = 1.75, ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={props['aria-label'] || props['aria-labelledby'] ? undefined : true}
        {...props}
      >
        {shade && <path d={shade} fill="currentColor" fillOpacity=".16" stroke="none" />}
        <path d={outline} />
      </svg>
    );
  };
}

/** 沿用原版实录标，站内和浏览器共用同一份矢量图。 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img src={withBase('/logo.svg?v=10')} alt="" aria-hidden width={size} height={size}
      className={className} decoding="sync" draggable={false} />
  );
}

// 导航与院校
export const Home = draw(
  'M3.5 10.8q0-1.25 1-2.05l6.1-5.05a2.2 2.2 0 0 1 2.8 0l6.1 5.05q1 .8 1 2.05v7.45a2.5 2.5 0 0 1-2.5 2.5h-4v-5.5a2 2 0 0 0-4 0v5.5H6a2.5 2.5 0 0 1-2.5-2.5Z',
  'M3.5 10 12 3l8.5 7v9l-1 1.75H14v-5.5a2 2 0 0 0-4 0v5.5H5L3.5 19Z',
);
export const Compass = draw(
  'M21.35 12a9.35 9.35 0 1 1-18.7 0 9.35 9.35 0 0 1 18.7 0ZM16.1 7.9l-2.2 6-6 2.2 2.2-6Z',
  'M16.1 7.9l-2.2 6-6 2.2 2.2-6Z',
);
export const School = draw(
  'm3 7.9 8-4.5q1-.55 2 0l8 4.5v1.6H3ZM5.25 12.2v5.4m4.5-5.4v5.4m4.5-5.4v5.4m4.5-5.4v5.4M2.75 20.5h18.5',
  'M3 7.9 12 3l9 4.9v1.6H3Z',
);
export const Building2 = draw(
  'M2 21h20M4 21V5q0-2 2-2h6q2 0 2 2v16m0-12h4q2 0 2 2v10M8 7h2m-2 4h2m-2 4h2',
  'M14 9h6v12h-6Z',
);
export const BookOpen = draw(
  'M12 6q-4-2.6-8.5-1.8a1.2 1.2 0 0 0-1 1.2v12a1 1 0 0 0 1.2 1q4.4-.5 8.3 1.8 3.9-2.3 8.3-1.8a1 1 0 0 0 1.2-1v-12a1.2 1.2 0 0 0-1-1.2Q16 3.4 12 6Zm0 0v14.2',
  'M12 6q4-2.6 9.5-1.6v14q-5.6-.5-9.5 1.8Z',
);
export const LibraryBig = draw(
  'M3 3.6h5V21H3Zm0 4.2h5M11.5 4v17M14 5l4-1 3.9 15.6-4 1Z',
  'M3 7.8h5V21H3Zm11-2.8 4-1 3.9 15.6-4 1Z',
);
export const GraduationCap = draw(
  'm2 8.7 10-5 10 5-10 5Zm4 2.2v5.9q6 5.4 12 0v-5.9m3.5-1.7v6',
  'm2 8.7 10-5 10 5-10 5Z',
);
export const Rows = draw('M4 5.5h2.5M10 5.5h10M4 12h2.5M10 12h10M4 18.5h2.5M10 18.5h10');
export const LayoutGrid = draw(
  'M3 6q0-3 3-3h1q3 0 3 3v1q0 3-3 3H6q-3 0-3-3ZM14 6q0-3 3-3h1q3 0 3 3v1q0 3-3 3h-1q-3 0-3-3ZM3 17q0-3 3-3h1q3 0 3 3v1q0 3-3 3H6q-3 0-3-3ZM14 17q0-3 3-3h1q3 0 3 3v1q0 3-3 3h-1q-3 0-3-3Z',
  'M4 5h5v4H4Zm11 0h5v4h-5ZM4 15h5v5H4Zm11 0h5v5h-5Z',
);
export const MapPin = draw(
  'M20 10.2c0 5.4-6.1 10.1-8 11.2-1.9-1.1-8-5.8-8-11.2a8 8 0 1 1 16 0Zm-5.3 0a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 1 1 5.4 0Z',
  'M4 10a8 8 0 0 0 16 0q-.5 5-8 11.4Q4.5 16 4 10Z',
);
export const Globe = draw(
  'M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0Zm-18.6 0h18.6M12 2.7q-8 9.3 0 18.6 8-9.3 0-18.6Z',
  'M12 2.7q-8 9.3 0 18.6 8-9.3 0-18.6Z',
);

// 数据、比较与筛选
export const ChartNoAxesCombined = draw(
  'm3.1 12.5 6-6 5 3.6 6.8-6.5M4 17v3.5m5.4-8.7v8.7m5.2-5.4v5.4M20 10v10.5',
);
export const Compare = draw(
  'M7.6 5H5q-2 0-2 2v10q0 2 2 2h2.6M16.4 5H19q2 0 2 2v10q0 2-2 2h-2.6M12 2.75v18.5M6 12h2.5m7 0H18',
  'M12 5h7q2 0 2 2v10q0 2-2 2h-7Z',
);
export const ChartLine = draw(
  'M3 3.5v15q0 2 2 2h16M6.8 14.9l4.1-5.4 4.2 2.9 5.6-7.1',
  'M6.8 14.9l4.1-5.4 4.2 2.9 5.6-7.1v12H6.8Z',
);
export const BarChart3 = draw(
  'M3 20.4v-7h4v7m3 0V4h4v16.4m3 0V9h4v11.4M2 20.4h20',
  'M10 4h4v16h-4Z',
);
export const TrendingUp = draw('m2.5 17 6.2-6.2 4.2 4.2 8.4-8.4m-6.6 0h6.6v6.6');
export const Layers = draw(
  'm2.2 7.2 9.8-4.6 9.8 4.6-9.8 4.6ZM2.2 12l9.8 4.6 9.8-4.6M2.2 16.8l9.8 4.6 9.8-4.6',
  'm2.2 7.2 9.8-4.6 9.8 4.6-9.8 4.6Z',
);
export const Target = draw(
  'M21 11a9 9 0 1 1-8-8m3.1 9A4.1 4.1 0 1 1 12 7.9m0 4.1 5.3-5.3m0 0V4.6L20 2v2.5h2L19.6 7Z',
  'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
);
export const Users = draw(
  'M12.6 7.4a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0ZM2 20c0-3.6 3.3-5.6 7-5.6s7 2 7 5.6Zm14-16a3.5 3.5 0 0 1 .2 6.8m2 4.2c2 .8 3.6 2.3 3.6 5',
  'M2 20q0-5.6 7-5.6t7 5.6Z',
);
export const SlidersHorizontal = draw(
  'M2.5 7h3m5 0h11m-19 10h11m5 0h3m-11-10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm8 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  'M10.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm8 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
);
export const CalendarDays = draw(
  'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM8 2.5V7m8-4.5V7M3 10h18M7.7 14h.2m4 0h.2m4 0h.2m-8.6 3.3h.2m4 0h.2',
  'M3 10V8q0-3 3-3h12q3 0 3 3v2Z',
);
export const Clock = draw(
  'M21.2 12a9.2 9.2 0 1 1-18.4 0 9.2 9.2 0 0 1 18.4 0ZM12 6.6V12l3.8 2.4',
  'M12 2.8A9.2 9.2 0 0 1 19.7 17L12 12Z',
);
export const ScoreSheet = draw(
  'M9 3.5H6.5A2.5 2.5 0 0 0 4 6v12.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V6a2.5 2.5 0 0 0-2.5-2.5H15M9 2.5h6v4H9Zm-.8 9h7.6m-7.6 4.8h4.6',
  'M9 2.5h6v4H9ZM4 15.5h16v3q0 2.5-2.5 2.5h-11Q4 21 4 18.5Z',
);
export const FileText = draw(
  'M13.5 2.5H7q-2 0-2 2v15q0 2 2 2h10q2 0 2-2V8ZM13.5 3v5H19m-10 5h6m-6 4h4',
  'M13.5 2.5V8H19Z',
);
export const Receipt = draw(
  'M4.5 3.1h15V21L16 19l-4 2-4-2-3.5 2ZM8 7h8m-8 4h4m-4 4h4m4-4h.1M16 15h.1',
  'M4.5 3h15v4h-15Z',
);
export const Banknote = draw(
  'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm10.7 7a2.7 3.3 0 1 1-5.4 0 2.7 3.3 0 1 1 5.4 0ZM6 12h.1m11.8 0h.1',
  'M14.7 12a2.7 3.3 0 1 1-5.4 0 2.7 3.3 0 1 1 5.4 0Z',
);
export const BedDouble = draw(
  'M4 12V6q0-2 2-2h12q2 0 2 2v6M2 17v-3q0-2 2-2h16q2 0 2 2v3ZM4 17v3m16-3v3M7 12V9h10v3m-5-3v3',
  'M2 17v-3q0-2 2-2h16q2 0 2 2v3Z',
);

// 操作、联系与反馈
export const Search = draw('M18 10.6a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 1 1 14.8 0ZM16 16l5 5');
export const ZoomIn = draw('M18 10.6a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 1 1 14.8 0ZM16 16l5 5M7.5 10.6h6.2m-3.1-3.1v6.2');
export const ChevronRight = draw('M9.5 6l4.6 4.6a2 2 0 0 1 0 2.8L9.5 18');
export const ChevronLeft = draw('M14.5 6l-4.6 4.6a2 2 0 0 0 0 2.8l4.6 4.6');
export const ChevronsLeft = draw('m11 6.5-5.5 5.5 5.5 5.5m7.5-11L13 12l5.5 5.5');
export const ChevronsRight = draw('m5.5 6.5 5.5 5.5-5.5 5.5m7.5-11 5.5 5.5-5.5 5.5');
export const ChevronDown = draw('M6 9.5l4.6 4.6a2 2 0 0 0 2.8 0L18 9.5');
export const ChevronUp = draw('M6 14.5l4.6-4.6a2 2 0 0 1 2.8 0l4.6 4.6');
export const ArrowRight = draw('M3.4 12h17.2m-6.9-7 7 7-7 7');
export const ArrowLeft = draw('M20.6 12H3.4m6.9-7-7 7 7 7');
export const ArrowUp = draw('M12 20.6V3.4m-7 6.9 7-7 7 7');
export const ArrowDown = draw('M12 3.4v17.2m-7-6.9 7 7 7-7');
export const ArrowUpDown = draw('M7.5 19V4L3 8.5m4.5-4.5L12 8.5M16.5 5v15L12 15.5m4.5 4.5 4.5-4.5');
export const ArrowUpRight = draw('M5.6 18.4 18.4 5.6M6.9 5.6h11.5v11.5');
export const ExternalLink = draw('M9.5 4H6Q3 4 3 7v11q0 3 3 3h11q3 0 3-3v-3.5m-9.5-1L21 3m-7 0h7v7');
export const Check = draw('m3.5 12 5.8 5.8L20.5 6.6');
export const X = draw('m5.5 5.5 13 13m0-13-13 13');
export const Menu = draw('M3 6h18M3 12h18M3 18h13');
export const Ellipsis = draw('M5 11.5v1m7-1v1m7-1v1');
export const GripVertical = draw('M9 5v.6m6-.6v.6M9 11.7v.6m6-.6v.6M9 18.4v.6m6-.6v.6');
export const Columns = draw('M6 3.5h12q3 0 3 3v11q0 3-3 3H6q-3 0-3-3v-11q0-3 3-3ZM9 4v16m6-16v16', 'M9 4h6v16H9Z');
export const Square = draw('M6 3.5h12q2.5 0 2.5 2.5v12q0 2.5-2.5 2.5H6q-2.5 0-2.5-2.5V6q0-2.5 2.5-2.5Z');
export const Upload = draw('M12 15V3m-5 5 5-5 5 5M3.5 14v4q0 2.5 2.5 2.5h12q2.5 0 2.5-2.5v-4');
export const Funnel = draw('M3 4h18v2l-7 7.5v5L10 21v-7.5L3 6Z', 'M3 4h18v2l-7 7.5h-4L3 6Z');
export const EyeOff = draw('M3 3l18 18M8.7 5.8A9 9 0 0 1 12 5q6 0 10 7l-2.5 3.5m-3.7 2.8Q8 21 2 12q1-2.4 3-4M9 10a3.5 3.5 0 0 0 5 5');
export const Wrench = draw('M14 3.2a6 6 0 0 0-4.5 7.7L3 17.4a2.5 2.5 0 0 0 3.6 3.5l6.5-6.5A6.5 6.5 0 0 0 21.5 8L17 11l-4-4 3.2-4Z');
export const Mic = draw('M9 5.5a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0Zm-4 5a7 7 0 0 0 14 0M12 18v3m-3 0h6', 'M9 6h6v5a3 3 0 0 1-6 0Z');
export const CopyCheck = draw('M3 15V5q0-2.5 2.5-2.5h9M10 8h8q2.5 0 2.5 2.5V19q0 2.5-2.5 2.5h-8q-2.5 0-2.5-2.5v-8.5Q7.5 8 10 8Zm1 6.5 2 2.2 4-4.1');
export const Copy = draw(
  'M10 8h8q2.5 0 2.5 2.5V19q0 2.5-2.5 2.5h-8q-2.5 0-2.5-2.5v-8.5Q7.5 8 10 8ZM3 15V5q0-2.5 2.5-2.5h9',
  'M7.5 8h13v13.5h-13Z',
);
export const RefreshCw = draw('M3 11c1-8.3 12.3-11 17.3-2.6M21 3.1v6.1h-6.1M21 13c-1 8.3-12.3 11-17.3 2.6M3 20.9v-6.1h6.1');
export const RotateCcw = draw('M3.5 9.2a8.7 8.7 0 1 1 .4 7M3.1 3.4v6.2h6.2');
export const MessageCircle = draw(
  'M21.6 11.4c0 5-4.1 8.7-9.6 8.7q-2 0-4-.8l-5 1.6 1.4-4.4q-2-2.3-2-5.1C2.4 6.5 6.7 3 12 3s9.6 3.5 9.6 8.4ZM8 11.4h.1m3.9 0h.1m3.9 0h.1',
  'M3 20.9 4.4 16.5Q12 19 20 16q-4 6-12 3.3Z',
);
export const Phone = draw(
  'M4.4 3.1 8 2.8l2 5.5-2.7 2.9a15 15 0 0 0 5.5 5.5l2.9-2.7 5.5 2-.3 3.6q-.2 2-2.7 1.7A18 18 0 0 1 2.7 5.8q-.3-2.5 1.7-2.7Z',
  'M4.4 3.1 8 2.8l2 5.5-2.7 2.9ZM12.8 16.7l2.9-2.7 5.5 2-.3 3.6Z',
);
export const Coffee = draw(
  'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 0h1a3.4 3.4 0 1 1 0 6.8h-1M7.1 5.5l-.6-2.4m6.1 2.4.6-2.4',
  'M3 14h14v1a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Z',
);
export const Heart = draw(
  'M12 20.8C9.2 18.7 2.3 14 2.3 9c0-5 5.9-7.5 9.7-2.8C15.8 1.5 21.7 4 21.7 9c0 5-6.9 9.7-9.7 11.8Z',
  'M2.5 10.2Q12 16 21 9.5q0 4.4-9 11.3Z',
);
export const Sparkles = draw(
  'M10 5q1 7 7.6 8.2Q11 14.4 10 21.4 9 14.4 2.4 13.2 9 12 10 5ZM18 2v6m-3-3h6m-1.6 12.4v3.2m-1.6-1.6H21',
  'M10 5q1 7 7.6 8.2Q11 14.4 10 21.4 9 14.4 2.4 13.2 9 12 10 5Z',
);
export const Info = draw('M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0ZM12 7.5v.3m-1.4 3.7H12v5h1.4');
export const CirclePlus = draw('M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0ZM7.7 12h8.6M12 7.7v8.6');
export const CircleCheck = draw('M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0ZM7.5 12l3.3 3.3 5.7-6.1');
export const CircleX = draw('M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0ZM8.8 8.8l6.4 6.4m0-6.4-6.4 6.4');
export const AlertTriangle = draw(
  'M10 4.7q2-3.5 4 0l7.1 12.4q2 3.4-2 3.4H4.9q-4 0-2-3.4ZM12 9v4.5m0 3.2v.2',
  'M10 4.7q2-3.5 4 0l7.1 12.4q2 3.4-2 3.4H4.9q-4 0-2-3.4Z',
);
export const ShieldCheck = draw(
  'M12 2.3 20 5v6.2c0 5.2-4.5 8.7-8 10.5-3.5-1.8-8-5.3-8-10.5V5Zm-3.7 9.4 2.6 2.7 4.9-5.2',
  'M4 10.3q8 13 16 0 0 6-8 11.4Q4 17 4 10.3Z',
);
