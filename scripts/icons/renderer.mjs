// 统一 Apple / 飞书 风格简约渐变微立体 SVG 图标渲染器（40x40 安全区 [8..32]）。
// 严格遵守三层极简构图：柔和浅渐变圆角背板 + 135° 主渐变几何符号 + 磨砂柔光叠层。

export const PALETTES = {
  // 蓝色系（计算机、电子、通信、理学）
  cobalt:  { bg1: '#F1F6FF', bg2: '#DCE9FF', bd: '#C9DDFD', fg1: '#4D8DFF', fg2: '#1D4ED8', ac1: '#A8C8FF', ac2: '#60A5FA' },
  azure:   { bg1: '#EFF8FF', bg2: '#D8EEFF', bd: '#BEE0FD', fg1: '#38BDF8', fg2: '#0284C7', ac1: '#BAE6FD', ac2: '#38BDF8' },
  indigo:  { bg1: '#F3F2FF', bg2: '#E1DFFE', bd: '#CECAFD', fg1: '#7C73F9', fg2: '#4338CA', ac1: '#C7C3FE', ac2: '#818CF8' },
  cyan:    { bg1: '#EEFAFC', bg2: '#D2F1F7', bd: '#B5E6F0', fg1: '#22C1D6', fg2: '#0E7490', ac1: '#A5E8F3', ac2: '#22D3EE' },
  // 青绿系（教育、农学、生物、环境、经济）
  teal:    { bg1: '#EEFBF8', bg2: '#D1F3EB', bd: '#B4E8DC', fg1: '#26B59C', fg2: '#0F766E', ac1: '#99E6D6', ac2: '#2DD4BF' },
  emerald: { bg1: '#EFFBF5', bg2: '#D3F4E3', bd: '#B6EBD0', fg1: '#34C782', fg2: '#047857', ac1: '#A7F0C9', ac2: '#34D399' },
  jade:    { bg1: '#F1FBF2', bg2: '#D7F3DA', bd: '#BCEAC1', fg1: '#4ADE80', fg2: '#15803D', ac1: '#BBF7D0', ac2: '#4ADE80' },
  // 暖橙琥珀系（管理、建筑、财会、历史）
  amber:   { bg1: '#FFF9EE', bg2: '#FDE9C4', bd: '#FADAA0', fg1: '#F59E0B', fg2: '#B45309', ac1: '#FDE68A', ac2: '#FBBF24' },
  orange:  { bg1: '#FFF5EE', bg2: '#FDE1CC', bd: '#FBCBA8', fg1: '#FB823C', fg2: '#C2410C', ac1: '#FED7AA', ac2: '#FB923C' },
  gold:    { bg1: '#FEFBE9', bg2: '#FAF0BC', bd: '#F3E396', fg1: '#EAB308', fg2: '#A16207', ac1: '#FEF08A', ac2: '#FACC15' },
  // 玫红珊瑚系（医学、艺术、设计）
  rose:    { bg1: '#FFF1F4', bg2: '#FCDCE4', bd: '#F9C4D1', fg1: '#F45175', fg2: '#BE123C', ac1: '#FECDD3', ac2: '#FB7185' },
  pink:    { bg1: '#FDF2F8', bg2: '#FAD8EC', bd: '#F6BFDF', fg1: '#EC4899', fg2: '#BE185D', ac1: '#FBCFE8', ac2: '#F472B6' },
  crimson: { bg1: '#FFF2F1', bg2: '#FCDCD9', bd: '#F9C3BE', fg1: '#EF5350', fg2: '#B91C1C', ac1: '#FECACA', ac2: '#F87171' },
  // 紫罗兰系（法学、传媒、艺术、文学）
  violet:  { bg1: '#F6F2FF', bg2: '#E7DCFE', bd: '#D7C4FD', fg1: '#9361F9', fg2: '#6D28D9', ac1: '#DDD6FE', ac2: '#A78BFA' },
  purple:  { bg1: '#FAF2FF', bg2: '#EEDBFE', bd: '#E2C3FD', fg1: '#B05BF7', fg2: '#7E22CE', ac1: '#E9D5FF', ac2: '#C084FC' },
  // 工业石墨系（机械、材料、军工、哲学）
  slate:   { bg1: '#F3F6FA', bg2: '#DFE6F0', bd: '#CBD5E1', fg1: '#64748B', fg2: '#334155', ac1: '#CBD5E1', ac2: '#94A3B8' },
  steel:   { bg1: '#F1F5F9', bg2: '#DBE5F1', bd: '#C2D2E5', fg1: '#52739C', fg2: '#274060', ac1: '#B8CCE2', ac2: '#7A9BC4' },
};

/**
 * 渲染一枚完整的 40x40 现代渐变微立体 SVG。
 * body 中可使用：
 * - url(#fg)：主渐变（实面/粗描边）
 * - url(#ac)：浅叠层渐变（柔和层次/磨砂叠片）
 * - url(#gl)：半透明白色微光玻璃渐变
 */
export function renderIconSvg(paletteKey, body) {
  const p = PALETTES[paletteKey] || PALETTES.cobalt;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40" fill="none">
<defs>
<linearGradient id="bg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse"><stop stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient>
<linearGradient id="fg" x1="8" y1="7" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop stop-color="${p.fg1}"/><stop offset="1" stop-color="${p.fg2}"/></linearGradient>
<linearGradient id="ac" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop stop-color="${p.ac1}"/><stop offset="1" stop-color="${p.ac2}"/></linearGradient>
<linearGradient id="gl" x1="20" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity="0.72"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
</defs>
<rect x="0" y="0" width="40" height="40" rx="10" fill="url(#bg)"/>
<rect x="0" y="0" width="40" height="20" rx="10" fill="url(#gl)" opacity="0.5"/>
${body.trim()}
</svg>`;
}
