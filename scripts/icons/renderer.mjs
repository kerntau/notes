// 图形在 24 × 24 网格内绘制，浅色衬底留给列表，门类筛选只显示符号。
const palette = {
  blue: ['#355BD4', '#EAF1FF'],
  indigo: ['#5245CA', '#EFEDFF'],
  violet: ['#8444B1', '#F5EDFF'],
  teal: ['#087D78', '#E2F6F4'],
  green: ['#287845', '#E6F6EB'],
  amber: ['#A25612', '#FFF2DD'],
  rose: ['#B63F66', '#FFEAF1'],
  slate: ['#405A89', '#EAF0F8'],
};

/** 圆与矩形为仪表、机械和建筑提供一致的圆角。 */
export function circle(x, y, r) {
  const arc = `a${r} ${r} 0 1 1`;
  return `M${x - r} ${y}${arc} ${r * 2} 0${arc} -${r * 2} 0Z`;
}

/** 生成小尺寸圆角矩形轮廓。 */
export function box(x, y, width, height, r = 2) {
  const w = width - 2 * r;
  const h = height - 2 * r;
  return `M${x + r} ${y}h${w}q${r} 0 ${r} ${r}v${h}q0 ${r} -${r} ${r}h-${w}q-${r} 0 -${r} -${r}v-${h}q0 -${r} ${r} -${r}Z`;
}

/** 同一学科的图形共用色系，明暗分层和线宽独立控制。 */
export function pen(color) {
  return (outline, shade) => ({
    palette: color,
    body: (shade ? `<path d="${shade}" fill="currentColor" opacity=".18"/>\n` : '') +
      `<path d="${outline}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  });
}

/** 生成独立的静态矢量资源，不依赖客户端脚本。 */
export function renderIconSvg(color, body, category = false) {
  const [ink, paper] = palette[color];
  const viewport = category ? '0 0 24 24' : '-4 -4 32 32';
  const tile = category ? '' : `<rect x="-4" y="-4" width="32" height="32" rx="8" fill="${paper}"/>\n`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="${viewport}" color="${ink}" fill="none">
${tile}${body}
</svg>\n`;
}
