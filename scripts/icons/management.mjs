// 管理学 30 个本科专业专属独立极简渐变微立体图形（安全区 [8..32]）。
export const MANAGEMENT_ICONS = {
  工商管理: {
    palette: 'amber',
    body: `<rect x="15.5" y="9" width="9" height="6" rx="2" fill="url(#fg)"/>
<rect x="9" y="24.5" width="8.5" height="6" rx="2" fill="url(#ac)"/>
<rect x="22.5" y="24.5" width="8.5" height="6" rx="2" fill="url(#fg)"/>
<path d="M20 15v5M13.2 24.5V20h13.6v4.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  '工商管理（创业管理）': {
    palette: 'orange',
    body: `<path d="M20 9c4.5 3.5 6.5 8.5 5 14l-5 3-5-3c-1.5-5.5.5-10.5 5-14Z" fill="url(#fg)"/>
<circle cx="20" cy="17.5" r="2.4" fill="#fff"/>
<path d="M15 23l-3.5 3.5h4.5M25 23l3.5 3.5H24M20 26v4" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  创业管理: {
    palette: 'amber',
    body: `<circle cx="20" cy="17" r="7" fill="url(#fg)"/>
<path d="M16.5 25.5h7M17.5 28.8h5" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>
<path d="M20 13.5v4l2.5 1.5" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  市场营销: {
    palette: 'orange',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<circle cx="20" cy="20" r="6.5" fill="#fff"/>
<circle cx="20" cy="20" r="3.4" fill="url(#fg)"/>
<path d="M23 17l6.5-6.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  '市场营销（创业管理）': {
    palette: 'crimson',
    body: `<rect x="9.5" y="21.5" width="5" height="8" rx="1.5" fill="url(#ac)"/>
<rect x="17.5" y="16.5" width="5" height="13" rx="1.5" fill="url(#ac)"/>
<rect x="25.5" y="11" width="5" height="18.5" rx="1.5" fill="url(#fg)"/>
<path d="M11 16.5l7-4.5 9-3" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  会计学: {
    palette: 'amber',
    body: `<rect x="11" y="8.5" width="18" height="23" rx="3.5" fill="url(#fg)"/>
<rect x="14.5" y="12" width="11" height="4.5" rx="1.3" fill="url(#ac)"/>
<circle cx="16" cy="21" r="1.4" fill="#fff"/><circle cx="20" cy="21" r="1.4" fill="#fff"/><circle cx="24" cy="21" r="1.4" fill="#fff"/>
<circle cx="16" cy="26" r="1.4" fill="#fff"/><rect x="18.8" y="24.6" width="6.6" height="2.8" rx="1.2" fill="url(#ac)"/>`,
  },
  财务管理: {
    palette: 'gold',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#fg)"/>
<path d="M16 14.5l4 4.5 4-4.5M15.5 20.5h9M15.5 24h9M20 19v8.5" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  财务会计教育: {
    palette: 'amber',
    body: `<rect x="9.5" y="10" width="21" height="19.5" rx="3.2" fill="url(#ac)"/>
<path d="M9.5 15.5h21M16.5 15.5v14" stroke="url(#fg)" stroke-width="2"/>
<path d="M20 20.5h7M20 24.8h5" stroke="url(#fg)" stroke-width="2.1" stroke-linecap="round"/>`,
  },
  审计学: {
    palette: 'steel',
    body: `<circle cx="18.5" cy="18.5" r="8" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.5"/>
<path d="M24.5 24.5l5.5 5.5" stroke="url(#fg)" stroke-width="3" stroke-linecap="round"/>
<path d="M15 18.5l2.4 2.4 4.6-4.8" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  工程管理: {
    palette: 'amber',
    body: `<rect x="10.5" y="10.5" width="19" height="20.5" rx="3" fill="url(#ac)"/>
<rect x="15.5" y="8" width="9" height="4.5" rx="1.5" fill="url(#fg)"/>
<path d="M14.5 18l2 2 3.8-4M14.5 24.5h11" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  工程造价: {
    palette: 'orange',
    body: `<path d="M10 27.5V11l20 16.5H10Z" fill="url(#fg)"/>
<path d="M14.5 23.5v-5.5l7 5.5h-7Z" fill="#fff"/>
<path d="M13.5 30.5h13" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  工业工程: {
    palette: 'slate',
    body: `<rect x="9.5" y="10" width="7" height="7" rx="1.8" fill="url(#fg)"/>
<rect x="23.5" y="10" width="7" height="7" rx="1.8" fill="url(#ac)"/>
<rect x="16.5" y="23" width="7" height="7" rx="1.8" fill="url(#fg)"/>
<path d="M16.5 13.5h7M20 13.5V23" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  电子商务: {
    palette: 'cobalt',
    body: `<path d="M9 12h3.5l2.5 12h12.5l2.5-8.5H13.5" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14.5 15.5h15L27.5 24H15.5l-1-8.5Z" fill="url(#ac)"/>
<circle cx="17" cy="28.5" r="2" fill="url(#fg)"/><circle cx="26" cy="28.5" r="2" fill="url(#fg)"/>`,
  },
  跨境电子商务: {
    palette: 'azure',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<ellipse cx="20" cy="20" rx="4.8" ry="10.5" stroke="url(#fg)" stroke-width="2"/>
<path d="M10 17h20M10 23h20" stroke="url(#fg)" stroke-width="1.9"/>
<circle cx="27.5" cy="12.5" r="3" fill="url(#fg)"/>`,
  },
  零售业管理: {
    palette: 'pink',
    body: `<path d="M10 16.5l2-6h16l2 6a3.5 3.5 0 0 1-5 3 3.5 3.5 0 0 1-5 0 3.5 3.5 0 0 1-5 0 3.5 3.5 0 0 1-5-3Z" fill="url(#fg)"/>
<path d="M12.5 20.5V29h15v-8.5" fill="url(#ac)"/>
<rect x="17.5" y="23" width="5" height="6" rx="1" fill="url(#fg)"/>`,
  },
  物流管理: {
    palette: 'cyan',
    body: `<rect x="9" y="13.5" width="14.5" height="12.5" rx="2.5" fill="url(#fg)"/>
<path d="M23.5 17h5l2.5 4v5h-7.5v-9Z" fill="url(#ac)"/>
<circle cx="14.5" cy="27.5" r="2.5" fill="#fff" stroke="url(#fg)" stroke-width="2"/>
<circle cx="26.5" cy="27.5" r="2.5" fill="#fff" stroke="url(#fg)" stroke-width="2"/>`,
  },
  旅游管理: {
    palette: 'teal',
    body: `<path d="M20 9a8.5 8.5 0 0 1 8.5 8.5c0 6-8.5 13.5-8.5 13.5s-8.5-7.5-8.5-13.5A8.5 8.5 0 0 1 20 9Z" fill="url(#fg)"/>
<circle cx="20" cy="17.5" r="3.4" fill="#fff"/>`,
  },
  旅游管理与服务教育: {
    palette: 'emerald',
    body: `<path d="M9.5 12.5l7-2.5 7 2.5 7-2.5v17.5l-7 2.5-7-2.5-7 2.5V12.5Z" fill="url(#ac)"/>
<path d="M16.5 10v17.5M23.5 12.5V30" stroke="url(#fg)" stroke-width="2"/>
<circle cx="20" cy="19.5" r="2.8" fill="url(#fg)"/>`,
  },
  酒店管理: {
    palette: 'amber',
    body: `<path d="M10.5 25a9.5 9.5 0 0 1 19 0H10.5Z" fill="url(#fg)"/>
<rect x="8.5" y="25.5" width="23" height="3.2" rx="1.6" fill="url(#ac)"/>
<path d="M17.5 12.5h5M20 12.5V15.5" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  会展经济与管理: {
    palette: 'violet',
    body: `<rect x="9.5" y="12" width="21" height="17" rx="3" fill="url(#ac)"/>
<path d="M9.5 15a3 3 0 0 1 3-3h15a3 3 0 0 1 3 3v3h-21v-3Z" fill="url(#fg)"/>
<path d="M15 9.5v4M25 9.5v4M14.5 23h4M21.5 23h4" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  人力资源管理: {
    palette: 'indigo',
    body: `<circle cx="16.5" cy="15" r="4" fill="url(#fg)"/>
<path d="M10 28.5a6.5 6.5 0 0 1 13 0H10Z" fill="url(#fg)"/>
<circle cx="25.5" cy="16.5" r="3.2" fill="url(#ac)"/>
<path d="M22.5 28.5a5 5 0 0 1 7.5-4.3v4.3h-7.5Z" fill="url(#ac)"/>`,
  },
  行政管理: {
    palette: 'cobalt',
    body: `<path d="M10 15.5L20 10l10 5.5H10Z" fill="url(#fg)"/>
<path d="M13 17.5v9M17.7 17.5v9M22.3 17.5v9M27 17.5v9" stroke="url(#ac)" stroke-width="2.6" stroke-linecap="round"/>
<rect x="9.5" y="27" width="21" height="3" rx="1.2" fill="url(#fg)"/>`,
  },
  公共事业管理: {
    palette: 'teal',
    body: `<circle cx="20" cy="14" r="4" fill="url(#fg)"/>
<circle cx="12.5" cy="24.5" r="3.5" fill="url(#ac)"/>
<circle cx="27.5" cy="24.5" r="3.5" fill="url(#ac)"/>
<path d="M16 17l-2.5 4.5M24 17l2.5 4.5M16 24.5h8" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  国际商务: {
    palette: 'cobalt',
    body: `<rect x="9.5" y="13.5" width="21" height="15.5" rx="3.2" fill="url(#fg)"/>
<path d="M15.5 13.5V11a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v2.5" stroke="url(#fg)" stroke-width="2.2"/>
<path d="M9.5 20h21" stroke="#fff" stroke-width="1.8" opacity="0.75"/>
<rect x="17.5" y="18" width="5" height="4" rx="1" fill="url(#ac)"/>`,
  },
  信息管理与信息系统: {
    palette: 'indigo',
    body: `<rect x="9.5" y="10" width="21" height="5.5" rx="2" fill="url(#fg)"/>
<rect x="9.5" y="17.3" width="21" height="5.5" rx="2" fill="url(#ac)"/>
<rect x="9.5" y="24.5" width="21" height="5.5" rx="2" fill="url(#fg)"/>
<circle cx="13.2" cy="12.8" r="1.1" fill="#fff"/><circle cx="13.2" cy="27.3" r="1.1" fill="#fff"/>`,
  },
  大数据管理与应用: {
    palette: 'cyan',
    body: `<rect x="9.5" y="10.5" width="9.5" height="9.5" rx="2.5" fill="url(#fg)"/>
<rect x="21" y="10.5" width="9.5" height="5.5" rx="2" fill="url(#ac)"/>
<rect x="21" y="18" width="9.5" height="11.5" rx="2.5" fill="url(#fg)"/>
<rect x="9.5" y="22" width="9.5" height="7.5" rx="2" fill="url(#ac)"/>`,
  },
  文化产业管理: {
    palette: 'purple',
    body: `<path d="M10 12.5a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-15Z" fill="url(#ac)"/>
<path d="M20 13l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L20 13Z" fill="url(#fg)"/>`,
  },
  体育经济与管理: {
    palette: 'emerald',
    body: `<path d="M13.5 10.5h13v7a6.5 6.5 0 0 1-13 0v-7Z" fill="url(#fg)"/>
<path d="M13.5 12.5H10a2.5 2.5 0 0 0 0 5h3.5M26.5 12.5H30a2.5 2.5 0 0 1 0 5h-3.5" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M20 24v5M15.5 29h9" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  健康服务与管理: {
    palette: 'emerald',
    body: `<path d="M20 29.5c-5-3.4-9-6.8-9-11.2a5.2 5.2 0 0 1 9-3.5 5.2 5.2 0 0 1 9 3.5c0 4.4-4 7.8-9 11.2Z" fill="url(#ac)"/>
<path d="M20 16v7M16.5 19.5h7" stroke="url(#fg)" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  养老服务管理: {
    palette: 'rose',
    body: `<path d="M10.5 20L20 11l9.5 9v9.5a1.5 1.5 0 0 1-1.5 1.5H12a1.5 1.5 0 0 1-1.5-1.5V20Z" fill="url(#ac)"/>
<path d="M20 26.5c-2.6-1.8-4.5-3.5-4.5-5.6a2.6 2.6 0 0 1 4.5-1.8 2.6 2.6 0 0 1 4.5 1.8c0 2.1-1.9 3.8-4.5 5.6Z" fill="url(#fg)"/>`,
  },
};
