// 理学(12) + 教育学(9) + 农学(4) + 法学(4) + 历史学(1) = 30 个专业 + 14 学科门类专属独立图形。
export const SCI_EDU_OTHER_ICONS = {
  // === 理学 (12) ===
  数学与应用数学: {
    palette: 'cobalt',
    body: `<path d="M11 13.5h18M15.5 13.5v13.5c0 1.5-.8 2.5-2 2.5M24.5 13.5v12.5c0 1.8 1 2.8 2.6 2.8" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="20" cy="21" r="2.8" fill="url(#ac)"/>`,
  },
  数据计算及应用: {
    palette: 'indigo',
    body: `<rect x="9.5" y="10" width="8.5" height="8.5" rx="2.2" fill="url(#fg)"/>
<rect x="22" y="10" width="8.5" height="8.5" rx="2.2" fill="url(#ac)"/>
<rect x="9.5" y="21.5" width="8.5" height="8.5" rx="2.2" fill="url(#ac)"/>
<rect x="22" y="21.5" width="8.5" height="8.5" rx="2.2" fill="url(#fg)"/>
<path d="M12.2 14.2h3.1M13.8 12.7v3.1M24.5 25.8h3.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  应用物理学: {
    palette: 'cyan',
    body: `<ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(35 20 20)" fill="url(#ac)" stroke="url(#fg)" stroke-width="1.9"/>
<ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(-35 20 20)" stroke="url(#fg)" stroke-width="1.9"/>
<circle cx="20" cy="20" r="3" fill="url(#fg)"/>`,
  },
  化学: {
    palette: 'teal',
    body: `<polygon points="20,9.5 29,14.8 29,25.2 20,30.5 11,25.2 11,14.8" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.3" stroke-linejoin="round"/>
<circle cx="20" cy="20" r="4.5" stroke="url(#fg)" stroke-width="2"/>`,
  },
  应用化学: {
    palette: 'emerald',
    body: `<path d="M15 9.5h10M17 9.5v6l-6 11a2.5 2.5 0 0 0 2.2 3.8h13.6a2.5 2.5 0 0 0 2.2-3.8l-6-11v-6" fill="url(#fg)"/>
<circle cx="18" cy="24.5" r="1.6" fill="#fff"/><circle cx="22.5" cy="22" r="1.3" fill="url(#ac)"/>`,
  },
  生物科学: {
    palette: 'emerald',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<circle cx="17.5" cy="18.5" r="4.5" fill="url(#fg)"/>
<circle cx="24.5" cy="24" r="2.2" fill="url(#fg)"/>
<circle cx="25" cy="15" r="1.6" fill="#fff"/>`,
  },
  生物技术: {
    palette: 'teal',
    body: `<path d="M16 9.5h8v8.5l-4 3.5-4-3.5V9.5Z" fill="url(#fg)"/>
<path d="M13 28.5h14M20 21.5v7M23.5 14c4 1 6 4.5 5 9.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="20" cy="14" r="2" fill="url(#ac)"/>`,
  },
  地理科学: {
    palette: 'azure',
    body: `<circle cx="20" cy="18.5" r="8.5" fill="url(#fg)"/>
<path d="M13.5 16.5c2 0 3 2 5 2s3-2.5 5.5-2.5M14 22c3-1 6 1 9 0" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M12.5 25a10 10 0 0 0 15 0M20 28.5v2.5M15.5 31h9" stroke="url(#fg)" stroke-width="2.1" stroke-linecap="round"/>`,
  },
  地理信息科学: {
    palette: 'cobalt',
    body: `<path d="M20 10L30.5 15.5 20 21 9.5 15.5 20 10Z" fill="url(#fg)"/>
<path d="M9.5 20.5L20 26l10.5-5.5" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M9.5 25.5L20 31l10.5-5.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  人文地理与城乡规划: {
    palette: 'jade',
    body: `<path d="M9.5 29l7-12 4.5 6.5 3-4.5 6.5 10h-21Z" fill="url(#ac)"/>
<circle cx="25.5" cy="14" r="3.8" fill="url(#fg)"/>
<circle cx="25.5" cy="14" r="1.4" fill="#fff"/>`,
  },
  地质学: {
    palette: 'amber',
    body: `<path d="M9.5 28.5L17 12l5 8 3.5-5 5 13.5h-21Z" fill="url(#fg)"/>
<path d="M13 24.5h15.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>
<path d="M15.5 20h9.5" stroke="url(#ac)" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  应用心理学: {
    palette: 'violet',
    body: `<path d="M12 12c0 6 3.5 9.5 8 9.5s8-3.5 8-9.5M20 10v20.5M16.5 30.5h7" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="20" cy="16" r="4" fill="url(#ac)" opacity="0.7"/>`,
  },

  // === 教育学 (9) ===
  教育学: {
    palette: 'emerald',
    body: `<path d="M20 10L8.5 15.8 20 21.5l11.5-5.7L20 10Z" fill="url(#fg)"/>
<path d="M13 18.2v6.3c0 2 3.1 3.8 7 3.8s7-1.8 7-3.8v-6.3l-7 3.5-7-3.5Z" fill="url(#ac)"/>
<path d="M30 16.5v7.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  学前教育: {
    palette: 'pink',
    body: `<rect x="14.5" y="9.5" width="11" height="9" rx="2.5" fill="url(#fg)"/>
<rect x="9.5" y="20.5" width="9.5" height="9" rx="2.5" fill="url(#ac)"/>
<rect x="21" y="20.5" width="9.5" height="9" rx="2.5" fill="url(#fg)"/>
<circle cx="20" cy="14" r="1.8" fill="#fff"/>`,
  },
  小学教育: {
    palette: 'amber',
    body: `<rect x="9.5" y="10.5" width="21" height="19" rx="3.2" fill="url(#ac)"/>
<path d="M23.5 14l3 3-8.5 8.5-3.5.5.5-3.5L23.5 14Z" fill="url(#fg)"/>`,
  },
  教育技术学: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="11" width="21" height="15" rx="3.2" fill="url(#fg)"/>
<path d="M14 29.5h12M20 26v3.5" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>
<path d="M17.5 15.5l6.5 3-6.5 3v-6Z" fill="#fff"/>`,
  },
  艺术教育: {
    palette: 'rose',
    body: `<circle cx="17" cy="20" r="7.5" fill="url(#ac)"/>
<path d="M20 10l2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.3-4.4 2.3.8-5-3.6-3.5 5-.7L20 10Z" fill="url(#fg)"/>`,
  },
  体育教育: {
    palette: 'orange',
    body: `<circle cx="23.5" cy="11.5" r="2.8" fill="url(#fg)"/>
<path d="M12 20.5l4.5-3.5 4.5 2 4.5-3M16.5 24l4.5-5 4 5.5 3.5-1M12.5 28.5l5.5-4.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="13" cy="14" r="2.2" fill="url(#ac)"/>`,
  },
  社会体育指导与管理: {
    palette: 'emerald',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<circle cx="20" cy="20" r="6" stroke="url(#fg)" stroke-width="2.2"/>
<path d="M20 9.5v21M9.5 20h21" stroke="url(#fg)" stroke-width="1.8"/>`,
  },
  休闲体育: {
    palette: 'azure',
    body: `<circle cx="20" cy="14" r="5" fill="url(#ac)"/>
<path d="M9.5 23.5c3.5-3 7-3 10.5 0s7 3 10.5 0" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M9.5 28.5c3.5-3 7-3 10.5 0s7 3 10.5 0" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  运动康复: {
    palette: 'teal',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#fg)"/>
<path d="M12.5 20.5h3.5l2-4.5 3 8.5 2-4h4.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },

  // === 农学 (4) ===
  农学: {
    palette: 'jade',
    body: `<path d="M20 30V11" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="15" cy="15.5" rx="3.2" ry="1.8" transform="rotate(-35 15 15.5)" fill="url(#fg)"/>
<ellipse cx="25" cy="15.5" rx="3.2" ry="1.8" transform="rotate(35 25 15.5)" fill="url(#ac)"/>
<ellipse cx="15" cy="22" rx="3.4" ry="1.9" transform="rotate(-35 15 22)" fill="url(#ac)"/>
<ellipse cx="25" cy="22" rx="3.4" ry="1.9" transform="rotate(35 25 22)" fill="url(#fg)"/>`,
  },
  园艺: {
    palette: 'pink',
    body: `<circle cx="20" cy="14" r="4" fill="url(#fg)"/>
<circle cx="14.5" cy="19.5" r="4" fill="url(#ac)"/>
<circle cx="25.5" cy="19.5" r="4" fill="url(#ac)"/>
<circle cx="20" cy="19" r="3" fill="#fff"/>
<path d="M20 22v8.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  植物科学与技术: {
    palette: 'emerald',
    body: `<path d="M29 10.5c-9.5 0-16.5 5.5-16.5 14.5 0 1.8.5 3.2 1 4h1c9.5 0 14.5-6.5 14.5-18.5Z" fill="url(#fg)"/>
<path d="M11 29.5C15.5 24 20 19.5 25.5 15" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/>`,
  },
  园林: {
    palette: 'teal',
    body: `<path d="M10.5 17.5L20 11l9.5 6.5H10.5Z" fill="url(#fg)"/>
<path d="M14 17.5V28M26 17.5V28M10 28h20" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>
<rect x="15.5" y="19.5" width="9" height="8.5" rx="1.5" fill="url(#ac)"/>`,
  },
  林学: {
    palette: 'jade',
    body: `<path d="M20 9l7.5 10h-4l5 8h-17l5-8h-4L20 9Z" fill="url(#fg)"/>
<path d="M20 27v4" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>`,
  },

  // === 法学 (4) ===
  法学: {
    palette: 'violet',
    body: `<path d="M20 9.5v20M14.5 29.5h11M11.5 14h17" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M12.5 14L9.5 21.5a3.3 3.3 0 0 0 6 0L12.5 14Z" fill="url(#ac)"/>
<path d="M27.5 14L24.5 21.5a3.3 3.3 0 0 0 6 0L27.5 14Z" fill="url(#fg)"/>`,
  },
  知识产权: {
    palette: 'indigo',
    body: `<circle cx="20" cy="20" r="10" fill="url(#fg)"/>
<path d="M23.5 16.5a5 5 0 1 0 0 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  },
  '法学(知识产权方向)': {
    palette: 'purple',
    body: `<path d="M20 9l9.5 3.5v7.2c0 5.4-4 9.2-9.5 11.2-5.5-2-9.5-5.8-9.5-11.2v-7.2L20 9Z" fill="url(#ac)"/>
<path d="M23 17a4.2 4.2 0 1 0 0 6" stroke="url(#fg)" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  社会工作: {
    palette: 'rose',
    body: `<circle cx="15" cy="16" r="3.6" fill="url(#fg)"/>
<circle cx="25" cy="16" r="3.6" fill="url(#ac)"/>
<path d="M9.5 28.5a5.5 5.5 0 0 1 11 0H9.5Z" fill="url(#fg)"/>
<path d="M19.5 28.5a5.5 5.5 0 0 1 11 0h-11Z" fill="url(#ac)"/>`,
  },

  // === 历史学 (1) ===
  历史学: {
    palette: 'ochre',
    body: `<path d="M12 10h16M12 30h16" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M14 10v4.5c0 3 2.8 4.8 6 5.5 3.2-.7 6-2.5 6-5.5V10H14Z" fill="url(#fg)"/>
<path d="M14 30v-4.5c0-3 2.8-4.8 6-5.5 3.2.7 6 2.5 6 5.5V30H14Z" fill="url(#ac)"/>`,
  },
};

// 14 个教育部学科门类独立微立体图标
export const CATEGORY_ICONS = {
  工学: { palette: 'cobalt', body: `<rect x="11.5" y="11.5" width="17" height="17" rx="3.5" fill="url(#ac)"/><rect x="15.5" y="15.5" width="9" height="9" rx="2" fill="url(#fg)"/><path d="M16 8.5v3M24 8.5v3M16 28.5v3M24 28.5v3M8.5 16h3M8.5 24h3M28.5 16h3M28.5 24h3" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>` },
  理学: { palette: 'cyan', body: `<ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(35 20 20)" fill="url(#ac)" stroke="url(#fg)" stroke-width="1.9"/><ellipse cx="20" cy="20" rx="11" ry="4.5" transform="rotate(-35 20 20)" stroke="url(#fg)" stroke-width="1.9"/><circle cx="20" cy="20" r="3" fill="url(#fg)"/>` },
  医学: { palette: 'rose', body: `<path d="M20 8.5l10 3.8v7.6c0 5.8-4.2 9.8-10 11.8-5.8-2-10-6-10-11.8v-7.6l10-3.8Z" fill="url(#fg)"/><path d="M20 14.5v10M15 19.5h10" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>` },
  管理学: { palette: 'amber', body: `<rect x="15.5" y="9" width="9" height="6" rx="2" fill="url(#fg)"/><rect x="9" y="24.5" width="8.5" height="6" rx="2" fill="url(#ac)"/><rect x="22.5" y="24.5" width="8.5" height="6" rx="2" fill="url(#fg)"/><path d="M20 15v5M13.2 24.5V20h13.6v4.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` },
  经济学: { palette: 'teal', body: `<path d="M9.5 29h21" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/><path d="M11 24l5.5-5.5 4 3 7.5-9.5v17H11v-5Z" fill="url(#ac)"/><path d="M11 24l5.5-5.5 4 3 7.5-9.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` },
  文学: { palette: 'indigo', body: `<path d="M28.5 9.5c-6 .6-11.2 4.2-14.2 9.5l4.7 4.7c5.3-3 8.9-8.2 9.5-14.2Z" fill="url(#fg)"/><path d="M14.3 19l-4.8 9.5 9.5-4.8" fill="url(#ac)"/><path d="M15 29.5h13" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>` },
  教育学: { palette: 'emerald', body: `<path d="M20 10L8.5 15.8 20 21.5l11.5-5.7L20 10Z" fill="url(#fg)"/><path d="M13 18.2v6.3c0 2 3.1 3.8 7 3.8s7-1.8 7-3.8v-6.3l-7 3.5-7-3.5Z" fill="url(#ac)"/><path d="M30 16.5v7.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>` },
  艺术学: { palette: 'pink', body: `<path d="M20 9.5a10.5 10.5 0 1 0 0 21c1.6 0 2.7-1 2.7-2.4 0-.7-.3-1.3-.7-1.8-.4-.5-.5-.9-.5-1.4 0-1.1.9-2 2-2h2c2.8 0 5-2.2 5-5 0-4.6-4.6-8.4-10.5-8.4Z" fill="url(#fg)"/><circle cx="15" cy="17.5" r="1.7" fill="#fff"/><circle cx="19.5" cy="14" r="1.7" fill="#fff"/><circle cx="24.8" cy="16" r="1.7" fill="#fff"/>` },
  法学: { palette: 'violet', body: `<path d="M20 9.5v20M14.5 29.5h11M11.5 14h17" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/><path d="M12.5 14L9.5 21.5a3.3 3.3 0 0 0 6 0L12.5 14Z" fill="url(#ac)"/><path d="M27.5 14L24.5 21.5a3.3 3.3 0 0 0 6 0L27.5 14Z" fill="url(#fg)"/>` },
  农学: { palette: 'jade', body: `<path d="M29 10.5c-9.5 0-16.5 5.5-16.5 14.5 0 1.8.5 3.2 1 4h1c9.5 0 14.5-6.5 14.5-18.5Z" fill="url(#fg)"/><path d="M11 29.5C15.5 24 20 19.5 25.5 15" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/>` },
  历史学: { palette: 'ochre', body: `<path d="M12 10h16M12 30h16" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/><path d="M14 10v4.5c0 3 2.8 4.8 6 5.5 3.2-.7 6-2.5 6-5.5V10H14Z" fill="url(#fg)"/><path d="M14 30v-4.5c0-3 2.8-4.8 6-5.5 3.2.7 6 2.5 6 5.5V30H14Z" fill="url(#ac)"/>` },
  哲学: { palette: 'slate', body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/><path d="M24.8 15.2l-2.8 7.6-7.6 2.8 2.8-7.6 7.6-2.8Z" fill="url(#fg)"/><circle cx="20" cy="20" r="1.8" fill="#fff"/>` },
  军事学: { palette: 'steel', body: `<path d="M20 8.5l10 3.8v7.6c0 5.8-4.2 9.8-10 11.8-5.8-2-10-6-10-11.8v-7.6l10-3.8Z" fill="url(#fg)"/><path d="M20 14.2l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5 1.6-3.3Z" fill="#fff"/>` },
  交叉学科: { palette: 'indigo', body: `<circle cx="20" cy="15.5" r="6" fill="url(#fg)" opacity="0.88"/><circle cx="15.5" cy="23.2" r="6" fill="url(#ac)" opacity="0.88"/><circle cx="24.5" cy="23.2" r="6" fill="url(#fg)" opacity="0.65"/>` },
};
