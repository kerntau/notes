import { linePath, type chartLayout } from './chart-options';

type Frame = ReturnType<typeof chartLayout>;

/** 只为一根柱的顶部留圆角，保留堆叠分界与柱高。 */
function columnShape({ x, top, bottom, width, cap }: Frame['segments'][number]) {
  const radius = cap ? Math.min((bottom - top) / 2, width / 4, 3.5) : 0;
  const right = x + width;
  return `M${x} ${bottom}V${top + radius}Q${x} ${top} ${x + radius} ${top}H${right - radius}Q${right} ${top} ${right} ${top + radius}V${bottom}Z`;
}

/** 招生年份数量有限，按实际像素绘制矢量图，静态页面也能显示趋势。 */
export function ChartPlot({ frame, years, width, height, index, inspecting }: {
  frame: Frame;
  years: (string | number)[];
  width: number;
  height: number;
  index: number;
  inspecting: boolean;
}) {
  const { x, y, ticks, ticksX, top, left, right, bottom, segments, compact, marks, labels, lines } = frame;
  const last = years.length - 1;
  const sizes = compact ? 11 : 12;
  const highlighted = index >= 0 && (inspecting || index !== last);
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"
      focusable="false" aria-hidden="true" fontSize={sizes} fill="var(--c-muted-fg)">
      {ticks.map(({ value, label }) => (
        <g key={value}>
          <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke={value ? 'var(--c-border)' : 'var(--c-border-strong, #ccd6e3)'}
            strokeDasharray={value ? '3 4' : undefined} />
          <text x={left - 8} y={y(value)} dy=".34em" textAnchor="end">{label}</text>
        </g>
      ))}
      {marks.map((mark) => {
        const i = years.findIndex((year) => String(year) === String(mark.x));
        const anchor = x(i) + 46 > width ? 'end' : x(i) < 51 ? 'start' : 'middle';
        return (
          <g key={mark.x}>
            <line x1={x(i)} x2={x(i)} y1={top - 7} y2={bottom} stroke="var(--c-muted-fg)" opacity=".45" strokeDasharray="2 4" />
            <text x={x(i)} y="15" fill={mark.color} textAnchor={anchor}>{mark.label.replace(/^\d{4}\s*/, '')}</text>
          </g>
        );
      })}
      {ticksX.map(({ year, i }) => {
        if (highlighted && i !== index && Math.abs(x(i) - x(index)) < 34) return null;
        const selected = i === index;
        return (
          <text key={year} x={x(i)} y={bottom + 21} fontWeight={selected ? 650 : 450}
            fill={selected ? 'var(--c-accent)' : undefined} textAnchor="middle">{year}</text>
        );
      })}
      {highlighted && !ticksX.some((tick) => tick.i === index) && (
        <text x={x(index)} y={bottom + 21} textAnchor="middle" fill="var(--c-accent)" fontWeight="650">{years[index]}</text>
      )}
      {segments.map((segment) => (
        <g key={segment.name + segment.index} fill={segment.color} opacity={highlighted && segment.index !== index ? .63 : 1}>
          <path d={columnShape(segment)} />
          {segment.bottom - segment.top < 1.5 && <circle cx={segment.x + segment.width / 2} cy={segment.top} r="2.1" />}
        </g>
      ))}
      {highlighted && (
        <line x1={x(index)} x2={x(index)} y1={top - 4} y2={bottom} stroke="var(--c-fg-sub)" strokeDasharray="4 4" opacity=".75" />
      )}
      {lines.map((item) => (
        <g key={item.name} stroke={item.color} fill="none">
          <path d={linePath(item.data, x, y)} strokeWidth={compact ? 2.25 : 2.6} strokeLinecap="round"
            strokeLinejoin="round" strokeDasharray={item.dashed ? '4 5' : undefined} vectorEffect="non-scaling-stroke" />
          {item.data.map((value, i) => {
            if (value == null || !Number.isFinite(value)) return null;
            const selected = i === index;
            const solid = selected || i === last;
            const radius = selected ? 4.6 : solid ? 3.8 : compact ? 2.15 : 2.65;
            return (
              <g key={i}>
                {selected && <circle cx={x(i)} cy={y(value)} r="8.25" stroke="none" fill={item.color} opacity=".13" />}
                <circle cx={x(i)} cy={y(value)} r={radius} fill={solid ? item.color : 'var(--c-card)'}
                  stroke={solid ? 'var(--c-card)' : item.color} strokeWidth={solid ? 1.6 : 1.75} />
              </g>
            );
          })}
        </g>
      ))}
      {labels.map(({ name, color, label, y: anchor, baseline }) => (
        <g key={name}>
          {Math.abs(anchor - baseline) > 3 && (
            <path d={`M${x(last) + 4} ${anchor} L${x(last) + 10} ${baseline}`} fill="none" stroke={color} />
          )}
          <text fill={color} x={x(last) + 12} y={baseline} dy=".34em" fontSize={compact ? 11.5 : 12} fontWeight="650">{label}</text>
        </g>
      ))}
    </svg>
  );
}
