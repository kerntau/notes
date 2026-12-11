// 艺术学 31 个本科专业专属独立极简渐变微立体图形（安全区 [8..32]）。
export const ARTS_ICONS = {
  视觉传达设计: {
    palette: 'pink',
    body: `<path d="M9 20s4.2-7.5 11-7.5S31 20 31 20s-4.2 7.5-11 7.5S9 20 9 20Z" fill="url(#ac)"/>
<circle cx="20" cy="20" r="4.8" fill="url(#fg)"/>
<circle cx="21.5" cy="18.5" r="1.5" fill="#fff"/>`,
  },
  环境设计: {
    palette: 'teal',
    body: `<path d="M9.5 16L20 10l10.5 6v12L20 31 9.5 28V16Z" fill="url(#ac)"/>
<path d="M20 10v21M9.5 16L20 22l10.5-6" stroke="url(#fg)" stroke-width="2.1" stroke-linejoin="round"/>
<path d="M20 22l10.5-6v12L20 31v-9Z" fill="url(#fg)" opacity="0.82"/>`,
  },
  '环境设计（数字展示设计方向）': {
    palette: 'indigo',
    body: `<rect x="9" y="10" width="22" height="15" rx="3" fill="url(#fg)"/>
<path d="M13 14.5l4.5 5 3.5-3.5 6 4.5" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14 29h12M20 25v4" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  产品设计: {
    palette: 'orange',
    body: `<circle cx="17" cy="20" r="7.5" fill="url(#fg)"/>
<rect x="19" y="12.5" width="11.5" height="15" rx="3.5" fill="url(#ac)" opacity="0.9"/>`,
  },
  '产品设计(珠宝首饰设计方向)': {
    palette: 'rose',
    body: `<circle cx="20" cy="22.5" r="7.2" stroke="url(#fg)" stroke-width="2.8"/>
<path d="M16 12l4-3.5 4 3.5-4 4-4-4Z" fill="url(#ac)" stroke="url(#fg)" stroke-width="1.8" stroke-linejoin="round"/>`,
  },
  服装与服饰设计: {
    palette: 'pink',
    body: `<path d="M20 10a2.5 2.5 0 0 1 2.5 2.5c0 1.4-2.5 2-2.5 3.5" stroke="url(#fg)" stroke-width="2.1" stroke-linecap="round"/>
<path d="M20 16l10.5 6.5a1.5 1.5 0 0 1-.8 2.8H10.3a1.5 1.5 0 0 1-.8-2.8L20 16Z" fill="url(#ac)" stroke="url(#fg)" stroke-width="2" stroke-linejoin="round"/>
<path d="M13.5 25.5h13v4h-13v-4Z" fill="url(#fg)"/>`,
  },
  数字媒体艺术: {
    palette: 'purple',
    body: `<circle cx="17.5" cy="18.5" r="7.5" fill="url(#fg)"/>
<path d="M23.5 14l7.5 12.5H16L23.5 14Z" fill="url(#ac)" opacity="0.9"/>`,
  },
  动画: {
    palette: 'violet',
    body: `<rect x="9" y="11" width="22" height="18" rx="3.5" fill="url(#fg)"/>
<path d="M13 11v18M27 11v18M9 15.5h4M9 24.5h4M27 15.5h4M27 24.5h4" stroke="url(#ac)" stroke-width="1.8"/>
<path d="M18.2 17l5.2 3-5.2 3v-6Z" fill="#fff"/>`,
  },
  绘画: {
    palette: 'rose',
    body: `<path d="M26.5 9.5l4 4-11 11-5 1 1-5 11-11Z" fill="url(#fg)"/>
<path d="M14.5 25.5c-2.5 0-4.5 1.8-5 4.2 3.2.5 6.2-.5 7.2-3" fill="url(#ac)"/>`,
  },
  美术学: {
    palette: 'coral',
    body: `<path d="M20 9.5a10.5 10.5 0 1 0 0 21c1.6 0 2.7-1 2.7-2.4 0-.7-.3-1.3-.7-1.8-.4-.5-.5-.9-.5-1.4 0-1.1.9-2 2-2h2c2.8 0 5-2.2 5-5 0-4.6-4.6-8.4-10.5-8.4Z" fill="url(#fg)"/>
<circle cx="15" cy="17.5" r="1.7" fill="#fff"/><circle cx="19.5" cy="14" r="1.7" fill="#fff"/><circle cx="24.8" cy="16" r="1.7" fill="#fff"/><circle cx="15.8" cy="23.2" r="1.7" fill="url(#ac)"/>`,
  },
  工艺美术: {
    palette: 'amber',
    body: `<path d="M16 9.5h8l-1.5 4.5c3.5 2.2 5 5.5 4.2 9.5-.7 3.5-3 5.8-6.7 6.5-3.7-.7-6-3-6.7-6.5-.8-4 .7-7.3 4.2-9.5L16 9.5Z" fill="url(#fg)"/>
<path d="M14 21.5h12" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  音乐学: {
    palette: 'indigo',
    body: `<path d="M16.5 25.5V12.5l12-2.5v13" stroke="url(#fg)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="13.8" cy="26" r="3.4" fill="url(#fg)"/>
<circle cx="25.8" cy="23.5" r="3.4" fill="url(#ac)" stroke="url(#fg)" stroke-width="2"/>`,
  },
  音乐表演: {
    palette: 'violet',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M18.5 24.5v-11l7-1.8v9.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="16.2" cy="24.8" r="2.8" fill="url(#fg)"/>
<circle cx="23.2" cy="21.5" r="2.8" fill="url(#fg)"/>`,
  },
  音乐教育: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="13" width="21" height="15" rx="3" fill="url(#ac)"/>
<path d="M14.5 13v9.5M20 13v9.5M25.5 13v9.5" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>
<path d="M9.5 25.5h21" stroke="url(#fg)" stroke-width="1.6"/>`,
  },
  '音乐表演/音乐学': {
    palette: 'purple',
    body: `<path d="M12.5 26V14.5l15-3.5V23" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.5 18.5l15-3.5" stroke="url(#ac)" stroke-width="2.2"/>
<circle cx="10.8" cy="26.5" r="2.8" fill="url(#fg)"/>
<circle cx="25.8" cy="23.5" r="2.8" fill="url(#fg)"/>`,
  },
  舞蹈学: {
    palette: 'pink',
    body: `<circle cx="22.5" cy="11.5" r="2.6" fill="url(#fg)"/>
<path d="M11 22c4-5 8-6 11.5-4.5s4.5 6 7 11M16.5 19.5L13 29.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M11 16c4 3 10 3 17-2" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  舞蹈表演: {
    palette: 'rose',
    body: `<path d="M10.5 27c4-11 9-16 14-14s4.5 10.5-3 14.5c-4.5 2.4-7 0-5.5-4 1.4-3.6 7-5 13.5-3.5" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>
<circle cx="26.5" cy="12" r="2.4" fill="url(#ac)"/>`,
  },
  舞蹈教育: {
    palette: 'pink',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<circle cx="20" cy="13" r="2.3" fill="url(#fg)"/>
<path d="M13.5 18.5c4 1.5 9 1.5 13 0M20 17v6l-4 5.5M20 23l4 5.5" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  播音与主持艺术: {
    palette: 'purple',
    body: `<rect x="15.5" y="9" width="9" height="14" rx="4.5" fill="url(#fg)"/>
<path d="M12.5 19.5a7.5 7.5 0 0 0 15 0M20 27v3.5M16 30.5h8" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>
<path d="M17.5 14h5M17.5 17.5h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  广播电视编导: {
    palette: 'indigo',
    body: `<rect x="9.5" y="14.5" width="21" height="15" rx="3" fill="url(#fg)"/>
<path d="M9.5 14.5l20.5-4.5 1 4.5H9.5Z" fill="url(#ac)"/>
<path d="M14 13.5l2-3.5M20 12.2l2-3.5M26 11l2-3.5" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  摄影: {
    palette: 'slate',
    body: `<path d="M10 14.5h4l2-3.5h8l2 3.5h4a2 2 0 0 1 2 2V28a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V16.5a2 2 0 0 1 2-2Z" fill="url(#fg)"/>
<circle cx="20" cy="22" r="5" fill="url(#ac)"/>
<circle cx="20" cy="22" r="2.2" fill="#fff"/>`,
  },
  影视摄影与制作: {
    palette: 'violet',
    body: `<rect x="8.5" y="14" width="16.5" height="13" rx="3" fill="url(#fg)"/>
<path d="M25 18l6.5-3.5v12L25 23v-5Z" fill="url(#ac)"/>
<circle cx="13.5" cy="11.5" r="2.5" fill="url(#ac)"/>
<circle cx="20.5" cy="11.5" r="2.5" fill="url(#ac)"/>`,
  },
  表演: {
    palette: 'rose',
    body: `<path d="M10 12h11v9.5a5.5 5.5 0 0 1-11 0V12Z" fill="url(#fg)"/>
<path d="M19 16.5h11V26a5.5 5.5 0 0 1-11 0v-9.5Z" fill="url(#ac)"/>
<path d="M13.5 19.5a2.5 2.5 0 0 0 4 0" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
<path d="M22.5 24.5a2.5 2.5 0 0 1 4 0" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  戏剧影视美术设计: {
    palette: 'amber',
    body: `<path d="M10 11h20v18H10V11Z" fill="url(#ac)"/>
<path d="M10 11c4 5 5 11 4 18h-4V11Zm20 0c-4 5-5 11-4 18h4V11Z" fill="url(#fg)"/>
<circle cx="20" cy="19.5" r="3.2" fill="url(#fg)"/>`,
  },
  戏剧影视导演: {
    palette: 'orange',
    body: `<path d="M10.5 18.5l16-6.5v15l-16-6.5v-2Z" fill="url(#fg)"/>
<path d="M14 21.5l1.8 7h3.2l-1.5-6" fill="url(#ac)"/>
<path d="M29 15.5l2.5-1.5M29 19.5h3M29 23.5l2.5 1.5" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  '设计学类（视觉传达设计/环境设计/产品设计）': {
    palette: 'pink',
    body: `<circle cx="15" cy="15.5" r="5" fill="url(#fg)"/>
<rect x="21" y="10.5" width="9.5" height="9.5" rx="2.2" fill="url(#ac)"/>
<path d="M20 21l8.5 9.5h-17L20 21Z" fill="url(#fg)" opacity="0.88"/>`,
  },
  '设计学类（视觉传达设计、环境设计、产品设计）': {
    palette: 'rose',
    body: `<rect x="10" y="10" width="9.5" height="9.5" rx="2.5" fill="url(#fg)"/>
<circle cx="25.5" cy="14.8" r="4.8" fill="url(#ac)"/>
<rect x="10" y="21.5" width="20" height="8" rx="2.5" fill="url(#fg)" opacity="0.85"/>`,
  },
  '视觉传达设计/环境设计/产品设计': {
    palette: 'orange',
    body: `<path d="M10 29L29 10" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>
<path d="M10 10h8l11 11v8h-8L10 18v-8Z" fill="url(#ac)"/>
<circle cx="24" cy="15" r="2.2" fill="url(#fg)"/>`,
  },
  '视觉传达设计/环境设计/动画': {
    palette: 'violet',
    body: `<rect x="9.5" y="10.5" width="14" height="14" rx="3.5" fill="url(#ac)"/>
<circle cx="23.5" cy="23" r="7" fill="url(#fg)"/>
<path d="M21.8 20.5l4.2 2.5-4.2 2.5v-5Z" fill="#fff"/>`,
  },
  '设计学类（动画/美术学/视觉传达设计/环境设计）': {
    palette: 'purple',
    body: `<rect x="10" y="10" width="8.8" height="8.8" rx="2.4" fill="url(#fg)"/>
<rect x="21.2" y="10" width="8.8" height="8.8" rx="4.4" fill="url(#ac)"/>
<rect x="10" y="21.2" width="8.8" height="8.8" rx="4.4" fill="url(#ac)"/>
<rect x="21.2" y="21.2" width="8.8" height="8.8" rx="2.4" fill="url(#fg)"/>`,
  },
  '动画/美术学/视觉传达设计/环境设计': {
    palette: 'indigo',
    body: `<path d="M10 28.5l8-17 4.5 9 3.5-5.5 4.5 13.5H10Z" fill="url(#fg)"/>
<circle cx="26.5" cy="12" r="3" fill="url(#ac)"/>`,
  },
};
