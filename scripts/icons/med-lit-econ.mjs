// 医学(16) + 文学(14) + 经济学(13) = 43 个本科专业专属独立极简渐变微立体图形（安全区 [8..32]）。
export const MED_LIT_ECON_ICONS = {
  // === 医学 (16) ===
  临床医学: {
    palette: 'rose',
    body: `<path d="M13 10.5v7.5a7 7 0 0 0 14 0v-7.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M20 25v3a3 3 0 0 0 6 0v-3.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="26" cy="22.5" r="3" fill="url(#ac)" stroke="url(#fg)" stroke-width="2"/>`,
  },
  '临床医学（全科医学方向)': {
    palette: 'crimson',
    body: `<path d="M20 8.5l10 3.8v7.6c0 5.8-4.2 9.8-10 11.8-5.8-2-10-6-10-11.8v-7.6l10-3.8Z" fill="url(#fg)"/>
<path d="M20 14.5v10M15 19.5h10" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`,
  },
  中西医临床医学: {
    palette: 'rose',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M20 9.5a10.5 10.5 0 0 1 0 21 5.25 5.25 0 0 1 0-10.5 5.25 5.25 0 0 0 0-10.5Z" fill="url(#fg)"/>
<circle cx="20" cy="14.8" r="1.8" fill="#fff"/>
<circle cx="20" cy="25.2" r="1.8" fill="url(#fg)"/>`,
  },
  中医学: {
    palette: 'emerald',
    body: `<path d="M10.5 18.5h19v1.5a9.5 9.5 0 0 1-19 0v-1.5Z" fill="url(#fg)"/>
<path d="M23.5 10l-5 8.5" stroke="url(#fg)" stroke-width="3" stroke-linecap="round"/>
<path d="M14.5 14c2.5-2.5 5.5-2.5 7 0" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  针灸推拿学: {
    palette: 'amber',
    body: `<circle cx="17.5" cy="22.5" r="7.5" fill="url(#ac)"/>
<path d="M16 24l13.5-13.5" stroke="url(#fg)" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="29" cy="11" r="2.2" fill="url(#fg)"/>
<circle cx="17.5" cy="22.5" r="2.6" fill="url(#fg)"/>`,
  },
  护理学: {
    palette: 'rose',
    body: `<path d="M20 30c-5.2-3.5-9.5-7-9.5-11.5a5.5 5.5 0 0 1 9.5-3.7 5.5 5.5 0 0 1 9.5 3.7C29.5 23 25.2 26.5 20 30Z" fill="url(#fg)"/>
<path d="M14 19.5h3l1.5-3.2 2.4 5.6 1.6-2.4H26" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  助产学: {
    palette: 'pink',
    body: `<circle cx="18" cy="14.5" r="3.8" fill="url(#fg)"/>
<path d="M11.5 28.5c0-4.5 3-7.5 6.8-7.5 2 0 3.7.8 5 2.2" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>
<circle cx="25.5" cy="21" r="3" fill="url(#ac)"/>
<path d="M21 29c1.5-3 5-4 8-2.5" stroke="url(#ac)" stroke-width="2.6" stroke-linecap="round"/>`,
  },
  药学: {
    palette: 'teal',
    body: `<rect x="10" y="15" width="20" height="10" rx="5" transform="rotate(-45 20 20)" fill="url(#fg)"/>
<path d="M15 25l10-10" stroke="#fff" stroke-width="2"/>
<circle cx="15.5" cy="15.5" r="2.2" fill="url(#ac)"/>`,
  },
  中药学: {
    palette: 'jade',
    body: `<path d="M20 29V15" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M20 23c-5.5 0-9-3-9-8.5 5.5 0 9 3 9 8.5Z" fill="url(#ac)"/>
<path d="M20 19c5.5 0 9-3 9-8.5-5.5 0-9 3-9 8.5Z" fill="url(#fg)"/>`,
  },
  口腔医学: {
    palette: 'azure',
    body: `<path d="M14.5 10c-3 0-4.8 2.4-4.8 5.6 0 3.8 1.6 7.5 3.2 12.6.6 1.8 2.6 1.8 3.2 0l1.6-4.8a2.4 2.4 0 0 1 4.6 0l1.6 4.8c.6 1.8 2.6 1.8 3.2 0 1.6-5.1 3.2-8.8 3.2-12.6 0-3.2-1.8-5.6-4.8-5.6-2 0-3.5 1-5.5 1s-3.5-1-5.5-1Z" fill="url(#fg)"/>
<path d="M14.5 14a2.2 2.2 0 0 0-1.6 2.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  口腔医学技术: {
    palette: 'cyan',
    body: `<path d="M15 11c-2.8 0-4.5 2.2-4.5 5 0 3.4 1.5 6.8 3 11.4.5 1.5 2.3 1.5 2.8 0l1.4-4.2a2.4 2.4 0 0 1 4.6 0l1.4 4.2c.5 1.5 2.3 1.5 2.8 0 1.5-4.6 3-8 3-11.4 0-2.8-1.7-5-4.5-5-1.8 0-3.2.9-5 .9s-3.2-.9-5-.9Z" fill="url(#ac)"/>
<path d="M15 16.5l5 3 5-3M20 19.5v6" stroke="url(#fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  医学检验技术: {
    palette: 'indigo',
    body: `<path d="M14 10h12M16 10v13.5a4 4 0 0 0 8 0V10" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>
<path d="M16 18.5h8v5a4 4 0 0 1-8 0v-5Z" fill="url(#fg)"/>
<circle cx="20" cy="14.5" r="1.2" fill="url(#fg)"/>`,
  },
  医学影像技术: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="10" width="21" height="20" rx="3.5" fill="url(#fg)"/>
<circle cx="20" cy="19.5" r="6" fill="url(#ac)" opacity="0.9"/>
<path d="M20 13.5v12M14 19.5h12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  康复治疗学: {
    palette: 'teal',
    body: `<circle cx="20" cy="11.5" r="3" fill="url(#fg)"/>
<path d="M11.5 18c5 1.5 12 1.5 17 0M20 17v6.5l-4.5 6M20 23.5l4.5 6" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="20" cy="20" r="9.5" fill="url(#ac)" opacity="0.35"/>`,
  },
  预防医学: {
    palette: 'emerald',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M20 12.5l6.5 2.5v4.8c0 3.8-2.7 6.4-6.5 7.7-3.8-1.3-6.5-3.9-6.5-7.7V15l6.5-2.5Z" fill="url(#fg)"/>
<path d="M17.5 19.8l1.8 1.8 3.5-3.6" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  眼视光学: {
    palette: 'azure',
    body: `<path d="M8.5 20s4.5-7 11.5-7 11.5 7 11.5 7-4.5 7-11.5 7S8.5 20 8.5 20Z" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.1"/>
<circle cx="20" cy="20" r="4.2" fill="url(#fg)"/>
<circle cx="20" cy="20" r="1.5" fill="#fff"/>`,
  },

  // === 文学 (14) ===
  汉语言文学: {
    palette: 'indigo',
    body: `<path d="M28.5 9.5c-6 .6-11.2 4.2-14.2 9.5l4.7 4.7c5.3-3 8.9-8.2 9.5-14.2Z" fill="url(#fg)"/>
<path d="M14.3 19l-4.8 9.5 9.5-4.8" fill="url(#ac)"/>
<path d="M15 29.5h13" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  汉语国际教育: {
    palette: 'crimson',
    body: `<circle cx="17" cy="20" r="8" fill="url(#ac)"/>
<path d="M17 12v16M9.5 20h15" stroke="url(#fg)" stroke-width="2"/>
<rect x="21.5" y="13.5" width="9.5" height="13" rx="2.5" fill="url(#fg)"/>
<path d="M24.2 18h4M24.2 22h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  英语: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="10.5" width="21" height="17" rx="4.2" fill="url(#fg)"/>
<path d="M15 27.5l-3.5 3.5v-3.5" fill="url(#fg)"/>
<path d="M16.2 22.8l3.8-8.6 3.8 8.6M17.5 20h5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  商务英语: {
    palette: 'azure',
    body: `<rect x="9" y="11" width="15" height="12.5" rx="3.2" fill="url(#fg)"/>
<rect x="16" y="17.5" width="15" height="12.5" rx="3.2" fill="url(#ac)"/>
<path d="M13.5 16.5h6M13.5 19.8h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
<path d="M20 23.5h7" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  日语: {
    palette: 'rose',
    body: `<rect x="9.5" y="11" width="21" height="18" rx="3.5" fill="url(#ac)"/>
<circle cx="20" cy="20" r="5.2" fill="url(#fg)"/>`,
  },
  法语: {
    palette: 'indigo',
    body: `<path d="M20 9l-2 9-4 12h3.5l2.5-5.5 2.5 5.5H26l-4-12-2-9Z" fill="url(#fg)"/>
<path d="M14.5 21.5h11M12.5 29.5h15" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  翻译: {
    palette: 'teal',
    body: `<rect x="9.5" y="10.5" width="11.5" height="11.5" rx="2.8" fill="url(#fg)"/>
<rect x="19" y="18" width="11.5" height="11.5" rx="2.8" fill="url(#ac)"/>
<path d="M24 11.5l3 2.5-3 2.5M16 28.5l-3-2.5 3-2.5" stroke="url(#fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  新闻学: {
    palette: 'slate',
    body: `<rect x="9.5" y="10.5" width="21" height="19" rx="3" fill="url(#ac)"/>
<rect x="12.5" y="13.5" width="15" height="5" rx="1.2" fill="url(#fg)"/>
<path d="M12.5 22h7M12.5 25.5h7M22 22h5.5M22 25.5h5.5" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  传播学: {
    palette: 'violet',
    body: `<circle cx="14.5" cy="20" r="3.6" fill="url(#fg)"/>
<path d="M19.5 14.8a7.5 7.5 0 0 1 0 10.4" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M23.5 11.5a12 12 0 0 1 0 17" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  广告学: {
    palette: 'orange',
    body: `<path d="M10.5 17.5l15.5-5.5v15l-15.5-5.5v-4Z" fill="url(#fg)"/>
<path d="M26 12v15" stroke="url(#ac)" stroke-width="2.8" stroke-linecap="round"/>
<path d="M14 23l1.8 6h3.2" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  广播电视学: {
    palette: 'purple',
    body: `<rect x="9.5" y="13.5" width="21" height="15.5" rx="3.2" fill="url(#fg)"/>
<path d="M15.5 9.5l4.5 4 4.5-4" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="12.5" y="16.5" width="11" height="9.5" rx="1.6" fill="url(#ac)"/>
<circle cx="26.8" cy="18.8" r="1.2" fill="#fff"/><circle cx="26.8" cy="23.2" r="1.2" fill="#fff"/>`,
  },
  网络与新媒体: {
    palette: 'pink',
    body: `<rect x="10" y="10" width="20" height="20" rx="5" fill="url(#fg)"/>
<path d="M17.5 15.5l7.5 4.5-7.5 4.5v-9Z" fill="#fff"/>
<circle cx="28" cy="12" r="3" fill="url(#ac)"/>`,
  },
  秘书学: {
    palette: 'steel',
    body: `<rect x="11" y="9" width="18" height="22" rx="3" fill="url(#ac)"/>
<path d="M15 15h10M15 19.5h10M15 24h6.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="26" cy="25.5" r="3.5" fill="url(#fg)"/>`,
  },
  编辑出版学: {
    palette: 'indigo',
    body: `<path d="M9.5 11.5A2.5 2.5 0 0 1 12 9h8v21h-8a2.5 2.5 0 0 1-2.5-2.5v-16Z" fill="url(#fg)"/>
<path d="M30.5 11.5A2.5 2.5 0 0 0 28 9h-8v21h8a2.5 2.5 0 0 0 2.5-2.5v-16Z" fill="url(#ac)"/>
<path d="M13 15h4M13 19.5h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
<path d="M23 15h4M23 19.5h4" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>`,
  },

  // === 经济学 (13) ===
  经济学: {
    palette: 'teal',
    body: `<path d="M9.5 29h21" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M11 24l5.5-5.5 4 3 7.5-9.5v17H11v-5Z" fill="url(#ac)"/>
<path d="M11 24l5.5-5.5 4 3 7.5-9.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M23.5 12h4.5v4.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  金融学: {
    palette: 'gold',
    body: `<ellipse cx="20" cy="14" rx="8.5" ry="3.5" fill="url(#fg)"/>
<path d="M11.5 14v5.5c0 1.9 3.8 3.5 8.5 3.5s8.5-1.6 8.5-3.5V14" fill="url(#ac)"/>
<path d="M11.5 19.5V25c0 1.9 3.8 3.5 8.5 3.5s8.5-1.6 8.5-3.5v-5.5" fill="url(#fg)"/>`,
  },
  经济与金融: {
    palette: 'teal',
    body: `<circle cx="15.5" cy="21" r="6.5" fill="url(#fg)"/>
<circle cx="24.5" cy="18.5" r="6.5" fill="url(#ac)" opacity="0.9"/>
<path d="M14 21h3M15.5 19.5v3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  金融工程: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="10" width="21" height="20" rx="3.5" fill="url(#ac)"/>
<path d="M13 24l4-5 3.5 2.5L26 14" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="26" cy="14" r="2.2" fill="url(#fg)"/>
<circle cx="13" cy="24" r="2.2" fill="url(#fg)"/>`,
  },
  金融数学: {
    palette: 'indigo',
    body: `<path d="M27 11.5H13.5l7 8.5-7 8.5H27" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="27" cy="20" r="3" fill="url(#ac)"/>`,
  },
  互联网金融: {
    palette: 'azure',
    body: `<circle cx="20" cy="20" r="10" fill="url(#fg)"/>
<path d="M16 16l4 4 4-4M16 21.5h8M20 20v6.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="28.5" cy="11.5" r="2.8" fill="url(#ac)"/>`,
  },
  投资学: {
    palette: 'emerald',
    body: `<rect x="11" y="17" width="4" height="10" rx="1.4" fill="url(#ac)"/>
<path d="M13 13v17" stroke="url(#ac)" stroke-width="1.8" stroke-linecap="round"/>
<rect x="18" y="13" width="4" height="11" rx="1.4" fill="url(#fg)"/>
<path d="M20 9.5v19" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>
<rect x="25" y="15" width="4" height="10" rx="1.4" fill="url(#fg)"/>
<path d="M27 11v18" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  财政学: {
    palette: 'amber',
    body: `<path d="M10 15.5L20 9.5l10 6v13.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 10 29V15.5Z" fill="url(#ac)"/>
<circle cx="20" cy="21" r="5" fill="url(#fg)"/>
<path d="M18 21h4M20 19v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  税收学: {
    palette: 'orange',
    body: `<path d="M12 9.5h16v21l-3.2-2.2-3.2 2.2-1.6-1.2-1.6 1.2-3.2-2.2L12 30.5v-21Z" fill="url(#fg)"/>
<path d="M16.5 23l7-7" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/>
<circle cx="17" cy="16.5" r="1.4" fill="#fff"/><circle cx="23" cy="22.5" r="1.4" fill="#fff"/>`,
  },
  经济统计学: {
    palette: 'cyan',
    body: `<circle cx="20" cy="20" r="10" fill="url(#ac)"/>
<path d="M20 10a10 10 0 0 1 10 10H20V10Z" fill="url(#fg)"/>
<circle cx="20" cy="20" r="3.5" fill="#fff"/>`,
  },
  国际经济与贸易: {
    palette: 'cobalt',
    body: `<circle cx="20" cy="20" r="10" fill="url(#ac)"/>
<path d="M12.5 16h12l-3-3M27.5 24h-12l3 3" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  '国际经济与贸易/市场营销': {
    palette: 'teal',
    body: `<circle cx="17.5" cy="20" r="8" fill="url(#ac)"/>
<path d="M17.5 12v16M10 20h15" stroke="url(#fg)" stroke-width="1.8"/>
<path d="M23 13l7 7-7 7" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  商务经济学: {
    palette: 'steel',
    body: `<rect x="9.5" y="13" width="21" height="16.5" rx="3" fill="url(#ac)"/>
<path d="M14 23.5l4-4 3 2.5 5-5.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M15.5 13v-2.5h9V13" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
};
