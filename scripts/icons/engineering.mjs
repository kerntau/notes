// 工学 69 个本科专业专属独立极简渐变微立体图形（每专业独一无二，安全区 [8..32]）。
export const ENGINEERING_ICONS = {
  // === 计算机与信息类 ===
  计算机科学与技术: {
    palette: 'cobalt',
    body: `<rect x="8.5" y="10" width="23" height="17" rx="3.5" fill="url(#fg)"/>
<path d="M15.5 29.5h9" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M16 15.5l-3 3 3 3M24 15.5l3 3-3 3M21.2 14.8l-2.4 7.4" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  '计算机科学与技术(移动互联网信息与技术方向)': {
    palette: 'azure',
    body: `<rect x="13" y="8" width="14" height="24" rx="3.2" fill="url(#fg)"/>
<rect x="15.2" y="11" width="9.6" height="15.5" rx="1.5" fill="url(#ac)"/>
<circle cx="20" cy="29.2" r="1.2" fill="#fff"/>
<path d="M17.2 17.5a4 4 0 0 1 5.6 0M18.6 19.6a2 2 0 0 1 2.8 0" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  软件工程: {
    palette: 'indigo',
    body: `<rect x="9" y="9.5" width="14" height="14" rx="3.2" fill="url(#ac)"/>
<rect x="17" y="16.5" width="14" height="14" rx="3.2" fill="url(#fg)"/>
<path d="M21 23.5h6M24 20.5v6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  },
  '软件工程（中软卓越工程师班）': {
    palette: 'cobalt',
    body: `<rect x="9" y="10" width="22" height="20" rx="3.5" fill="url(#ac)"/>
<path d="M9 13.5A3.5 3.5 0 0 1 12.5 10h15A3.5 3.5 0 0 1 31 13.5V16H9v-2.5Z" fill="url(#fg)"/>
<path d="M14 21.5l3 2.5-3 2.5M20 26.5h6" stroke="url(#fg)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="12.5" cy="13" r="1" fill="#fff"/><circle cx="15.8" cy="13" r="1" fill="#fff"/>`,
  },
  人工智能: {
    palette: 'violet',
    body: `<path d="M20 8.5l2.8 7.7 7.7 2.8-7.7 2.8-2.8 7.7-2.8-7.7-7.7-2.8 7.7-2.8L20 8.5Z" fill="url(#fg)"/>
<circle cx="29.5" cy="11.5" r="2.2" fill="url(#ac)"/>
<circle cx="11" cy="28.5" r="1.8" fill="url(#ac)"/>`,
  },
  智能科学与技术: {
    palette: 'indigo',
    body: `<circle cx="20" cy="20" r="9.5" fill="url(#ac)"/>
<circle cx="20" cy="20" r="4.5" fill="url(#fg)"/>
<path d="M20 8v4M20 28v4M8 20h4M28 20h4M11.8 11.8l2.8 2.8M25.4 25.4l2.8 2.8" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  数据科学与大数据技术: {
    palette: 'cobalt',
    body: `<ellipse cx="20" cy="12" rx="9.5" ry="3.5" fill="url(#fg)"/>
<path d="M10.5 12v7.5c0 1.9 4.3 3.5 9.5 3.5s9.5-1.6 9.5-3.5V12" fill="url(#ac)"/>
<path d="M10.5 19.5V27c0 1.9 4.3 3.5 9.5 3.5s9.5-1.6 9.5-3.5v-7.5" fill="url(#fg)"/>
<ellipse cx="20" cy="12" rx="9.5" ry="3.5" fill="url(#ac)" opacity="0.65"/>`,
  },
  网络工程: {
    palette: 'azure',
    body: `<path d="M20 11.5L11.5 26.5h17L20 11.5Z" stroke="url(#ac)" stroke-width="2.4" stroke-linejoin="round"/>
<circle cx="20" cy="11.5" r="3.6" fill="url(#fg)"/>
<circle cx="11.5" cy="26.5" r="3.6" fill="url(#fg)"/>
<circle cx="28.5" cy="26.5" r="3.6" fill="url(#fg)"/>`,
  },
  信息安全: {
    palette: 'cobalt',
    body: `<path d="M20 8.5l10 3.8v7.6c0 5.8-4.2 9.8-10 11.8-5.8-2-10-6-10-11.8v-7.6l10-3.8Z" fill="url(#fg)"/>
<rect x="16.2" y="19" width="7.6" height="6.2" rx="1.6" fill="#fff"/>
<path d="M17.8 19v-2.2a2.2 2.2 0 0 1 4.4 0V19" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>`,
  },
  物联网工程: {
    palette: 'cyan',
    body: `<path d="M12.5 15.5a10.6 10.6 0 0 1 15 0" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M15.4 18.8a6.5 6.5 0 0 1 9.2 0" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<rect x="16" y="22" width="8" height="8" rx="2.4" fill="url(#fg)"/>
<circle cx="20" cy="26" r="1.5" fill="#fff"/>`,
  },
  数字媒体技术: {
    palette: 'violet',
    body: `<rect x="8.5" y="10.5" width="23" height="19" rx="4" fill="url(#ac)"/>
<rect x="11.5" y="13.5" width="17" height="13" rx="2.2" fill="url(#fg)"/>
<path d="M18 16.8l6 3.2-6 3.2v-6.4Z" fill="#fff"/>`,
  },
  电子与计算机工程: {
    palette: 'indigo',
    body: `<rect x="11" y="11" width="18" height="18" rx="3.5" fill="url(#ac)"/>
<rect x="15" y="15" width="10" height="10" rx="2" fill="url(#fg)"/>
<path d="M16 8v3M24 8v3M16 29v3M24 29v3M8 16h3M8 24h3M29 16h3M29 24h3" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="20" cy="20" r="2" fill="#fff"/>`,
  },

  // === 电子、通信与电气自动化 ===
  电子信息工程: {
    palette: 'cobalt',
    body: `<rect x="12" y="12" width="16" height="16" rx="3" fill="url(#fg)"/>
<path d="M16 8.5v3.5M20 8.5v3.5M24 8.5v3.5M16 28v3.5M20 28v3.5M24 28v3.5M8.5 16H12M8.5 24H12M28 16h3.5M28 24h3.5" stroke="url(#ac)" stroke-width="2" stroke-linecap="round"/>
<path d="M16 20h2.5l1.5-3 2 6 1.5-3H25" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  电子信息科学与技术: {
    palette: 'azure',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M11 20h4.5l2.5-6 4 12 2.5-6H29" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  通信工程: {
    palette: 'cyan',
    body: `<path d="M20 30.5V16.5" stroke="url(#fg)" stroke-width="2.8" stroke-linecap="round"/>
<path d="M15.5 30.5h9" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="20" cy="15.5" r="2.8" fill="url(#fg)"/>
<path d="M13.5 10.5a9.2 9.2 0 0 0 0 10M26.5 10.5a9.2 9.2 0 0 1 0 10" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  光电信息科学与工程: {
    palette: 'amber',
    body: `<path d="M20 9l10 19H10L20 9Z" fill="url(#ac)"/>
<path d="M9 21.5l11-4 11 4" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="20" cy="17.5" r="3" fill="url(#fg)"/>`,
  },
  电气工程及其自动化: {
    palette: 'amber',
    body: `<circle cx="20" cy="20" r="11" fill="url(#ac)"/>
<path d="M21.8 9.5L13.5 21h5.8l-1.5 9.5L26.5 19h-5.8l1.1-9.5Z" fill="url(#fg)"/>`,
  },
  自动化: {
    palette: 'cobalt',
    body: `<path d="M11 20a9 9 0 0 1 15.6-6.1M29 20a9 9 0 0 1-15.6 6.1" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M26.5 10.2v4.2h-4.2M13.5 29.8v-4.2h4.2" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="20" cy="20" r="3.6" fill="url(#ac)"/>`,
  },
  测控技术与仪器: {
    palette: 'cyan',
    body: `<path d="M10 25.5a10 10 0 1 1 20 0" fill="url(#ac)"/>
<path d="M10 25.5a10 10 0 1 1 20 0" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M20 25.5l5.5-7" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="20" cy="25.5" r="2.6" fill="url(#fg)"/>`,
  },
  机器人工程: {
    palette: 'indigo',
    body: `<path d="M20 9v3.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="20" cy="8.5" r="1.8" fill="url(#fg)"/>
<rect x="10" y="12.5" width="20" height="16.5" rx="5" fill="url(#fg)"/>
<rect x="13.5" y="16.5" width="13" height="6.5" rx="3" fill="url(#ac)"/>
<circle cx="17" cy="19.8" r="1.5" fill="#fff"/><circle cx="23" cy="19.8" r="1.5" fill="#fff"/>`,
  },
  '机电技术教育/电子信息科学与技术': {
    palette: 'steel',
    body: `<rect x="9.5" y="11" width="13" height="18" rx="3" fill="url(#ac)"/>
<circle cx="24" cy="20" r="7" fill="url(#fg)"/>
<circle cx="24" cy="20" r="2.5" fill="#fff"/>
<path d="M13 16h3.5M13 20h3M13 24h3.5" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },

  // === 机械、车辆与航空 ===
  机械设计制造及其自动化: {
    palette: 'slate',
    body: `<circle cx="20" cy="20" r="8.5" fill="url(#fg)"/>
<path d="M20 8.5v3M20 28.5v3M8.5 20h3M28.5 20h3M11.9 11.9l2.1 2.1M26 26l2.1 2.1M28.1 11.9L26 14M14 26l-2.1 2.1" stroke="url(#fg)" stroke-width="3" stroke-linecap="round"/>
<circle cx="20" cy="20" r="3.8" fill="url(#ac)"/>`,
  },
  机械工程: {
    palette: 'steel',
    body: `<circle cx="15.5" cy="16.5" r="6" fill="url(#fg)"/>
<circle cx="15.5" cy="16.5" r="2.2" fill="#fff"/>
<circle cx="25.5" cy="24.5" r="5" fill="url(#ac)"/>
<circle cx="25.5" cy="24.5" r="1.9" fill="url(#fg)"/>`,
  },
  机械电子工程: {
    palette: 'cobalt',
    body: `<circle cx="20" cy="20" r="9.5" fill="url(#ac)"/>
<path d="M20 8.5v2.5M20 29v2.5M8.5 20H11M29 20h2.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M21.2 13.5L16 20.5h4l-1.2 6L24 19.5h-4l1.2-6Z" fill="url(#fg)"/>`,
  },
  智能制造工程: {
    palette: 'indigo',
    body: `<path d="M11.5 29.5h17" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M15.5 29.5V21l6.5-6.5 6 4" stroke="url(#fg)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="15.5" cy="21" r="2.8" fill="url(#ac)"/>
<circle cx="22" cy="14.5" r="2.8" fill="url(#ac)"/>
<circle cx="28" cy="18.5" r="2.2" fill="url(#fg)"/>`,
  },
  车辆工程: {
    palette: 'steel',
    body: `<path d="M9.5 22.5l2.5-7a3 3 0 0 1 2.8-2h10.4a3 3 0 0 1 2.8 2l2.5 7v4.5a1.5 1.5 0 0 1-1.5 1.5h-18A1.5 1.5 0 0 1 9.5 27v-4.5Z" fill="url(#fg)"/>
<path d="M13.8 16h12.4l1.4 4H12.4l1.4-4Z" fill="url(#ac)"/>
<circle cx="14.5" cy="28" r="2.4" fill="#fff" stroke="url(#fg)" stroke-width="1.8"/>
<circle cx="25.5" cy="28" r="2.4" fill="#fff" stroke="url(#fg)" stroke-width="1.8"/>`,
  },
  新能源汽车工程: {
    palette: 'emerald',
    body: `<path d="M9.5 22l2.5-6.5a3 3 0 0 1 2.8-2h10.4a3 3 0 0 1 2.8 2l2.5 6.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-18A1.5 1.5 0 0 1 9.5 26.5V22Z" fill="url(#ac)"/>
<path d="M21 12.5l-4.5 7h3.5l-1 6.5 4.5-7H20l1-6.5Z" fill="url(#fg)"/>`,
  },
  智能车辆工程: {
    palette: 'azure',
    body: `<path d="M14 11.5a8.5 8.5 0 0 1 12 0" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M10.5 22.5l2.2-5.8a2.5 2.5 0 0 1 2.4-1.7h9.8a2.5 2.5 0 0 1 2.4 1.7l2.2 5.8v4.5a1.5 1.5 0 0 1-1.5 1.5H12a1.5 1.5 0 0 1-1.5-1.5v-4.5Z" fill="url(#fg)"/>
<circle cx="15" cy="24" r="1.5" fill="#fff"/><circle cx="25" cy="24" r="1.5" fill="#fff"/>`,
  },
  汽车服务工程: {
    palette: 'orange',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M25.5 14.5a4.5 4.5 0 0 1-5.8 5.8l-5.2 5.2a1.8 1.8 0 0 1-2.5-2.5l5.2-5.2a4.5 4.5 0 0 1 5.8-5.8l-2.2 2.2 2.5 2.5 2.2-2.2Z" fill="url(#fg)"/>`,
  },
  '汽车服务工程（赛车工程方向）': {
    palette: 'crimson',
    body: `<path d="M11 9.5v21" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M12.5 10.5h16.5l-2.5 5.5 2.5 5.5H12.5v-11Z" fill="url(#ac)"/>
<rect x="12.5" y="10.5" width="5.5" height="5.5" fill="url(#fg)"/>
<rect x="23.5" y="10.5" width="5" height="5.5" fill="url(#fg)"/>
<rect x="18" y="16" width="5.5" height="5.5" fill="url(#fg)"/>`,
  },
  飞行器设计与工程: {
    palette: 'azure',
    body: `<path d="M20 8.5l2.8 8.5 8.7 3.5-8.7 1.8-1.3 5.2 3.5 2.5h-10l3.5-2.5-1.3-5.2-8.7-1.8 8.7-3.5L20 8.5Z" fill="url(#fg)"/>
<circle cx="20" cy="18.5" r="2" fill="#fff"/>`,
  },
  飞行器制造工程: {
    palette: 'cobalt',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M20 11c2.5 0 3.2 4.5 1.5 7.5 3.5-.8 7.5.2 7.5 2.5s-4 3.2-7.5 1.5c1.7 3 .8 6.5-1.5 6.5s-3.2-3.5-1.5-6.5c-3.5 1.7-7.5.8-7.5-1.5s4-3.3 7.5-2.5C16.8 15.5 17.5 11 20 11Z" fill="url(#fg)"/>
<circle cx="20" cy="20" r="2.2" fill="#fff"/>`,
  },
  工业设计: {
    palette: 'orange',
    body: `<path d="M20 9L30 14.8v10.4L20 31l-10-5.8V14.8L20 9Z" fill="url(#ac)"/>
<path d="M20 9l10 5.8-10 5.8-10-5.8L20 9Z" fill="url(#fg)"/>
<path d="M20 20.6V31" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },

  // === 土木、建筑与水利测绘 ===
  建筑学: {
    palette: 'amber',
    body: `<path d="M9.5 30V15l10.5-6.5L30.5 15v15h-21Z" fill="url(#ac)"/>
<path d="M14.5 30V18.5h11V30h-11Z" fill="url(#fg)"/>
<path d="M20 8.5v10" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  土木工程: {
    palette: 'orange',
    body: `<path d="M8.5 26.5h23" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M10.5 26.5c1.5-8 5.5-12 9.5-12s8 4 9.5 12" fill="url(#ac)"/>
<path d="M10.5 26.5c1.5-8 5.5-12 9.5-12s8 4 9.5 12M15 26.5v-8.2M20 26.5v-12M25 26.5v-8.2" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  '土木工程（岩土方向）': {
    palette: 'amber',
    body: `<path d="M9 28.5l7.5-14 5.5 7 3.5-4.5 5.5 11.5H9Z" fill="url(#fg)"/>
<path d="M9 24.5h22v4H9v-4Z" fill="url(#ac)" opacity="0.8"/>`,
  },
  智能建造: {
    palette: 'cobalt',
    body: `<rect x="11" y="13" width="18" height="17" rx="2.5" fill="url(#fg)"/>
<path d="M15 17.5h3v3h-3v-3Zm7 0h3v3h-3v-3Zm-7 6h3v3h-3v-3Zm7 0h3v3h-3v-3Z" fill="#fff"/>
<path d="M16 9.5h8" stroke="url(#ac)" stroke-width="2.6" stroke-linecap="round"/>`,
  },
  建筑电气与智能化: {
    palette: 'indigo',
    body: `<path d="M10.5 30V15.5L20 9.5l9.5 6V30h-19Z" fill="url(#ac)"/>
<path d="M21.2 14.5L16 21.5h4l-1.2 6L24 20.5h-4l1.2-6Z" fill="url(#fg)"/>`,
  },
  建筑环境与能源应用工程: {
    palette: 'teal',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M20 11.5v17M12.6 15.8l14.8 8.4M27.4 15.8l-14.8 8.4" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="20" cy="20" r="3" fill="url(#fg)"/>`,
  },
  城乡规划: {
    palette: 'teal',
    body: `<rect x="9.5" y="10" width="9" height="9" rx="2" fill="url(#fg)"/>
<rect x="21.5" y="10" width="9" height="9" rx="2" fill="url(#ac)"/>
<rect x="9.5" y="21.5" width="9" height="9" rx="2" fill="url(#ac)"/>
<rect x="21.5" y="21.5" width="9" height="9" rx="2" fill="url(#fg)"/>`,
  },
  风景园林: {
    palette: 'emerald',
    body: `<circle cx="16.5" cy="17" r="6.5" fill="url(#fg)"/>
<circle cx="24" cy="19.5" r="5" fill="url(#ac)"/>
<path d="M16.5 23.5v6.5M24 24.5v5.5M10 30h20" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  给排水科学与工程: {
    palette: 'azure',
    body: `<path d="M20 9c5.2 6.8 8.5 11 8.5 15a8.5 8.5 0 1 1-17 0c0-4 3.3-8.2 8.5-15Z" fill="url(#fg)"/>
<path d="M15.8 24.5a4.5 4.5 0 0 0 4.5 4.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  },
  水利水电工程: {
    palette: 'cyan',
    body: `<path d="M9.5 12h7l3.5 16h-10.5V12Z" fill="url(#fg)"/>
<path d="M20 19.5c2.8-2.2 5.8-2.2 10.5 0v8.5H20v-8.5Z" fill="url(#ac)"/>
<path d="M20.5 24c2.5-1.5 5.5-1.5 9.5 0" stroke="url(#fg)" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  测绘工程: {
    palette: 'cobalt',
    body: `<circle cx="20" cy="20" r="8.5" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.2"/>
<circle cx="20" cy="20" r="2.6" fill="url(#fg)"/>
<path d="M20 8.5v4.5M20 27v4.5M8.5 20H13M27 20h4.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  勘查技术与工程: {
    palette: 'amber',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M24.8 15.2l-2.8 7.6-7.6 2.8 2.8-7.6 7.6-2.8Z" fill="url(#fg)"/>
<circle cx="20" cy="20" r="1.8" fill="#fff"/>`,
  },
  安全工程: {
    palette: 'orange',
    body: `<path d="M20 9c5.8 0 9.5 4 9.5 9.8v2.7H10.5v-2.7C10.5 13 14.2 9 20 9Z" fill="url(#fg)"/>
<rect x="8.5" y="21.5" width="23" height="3.2" rx="1.6" fill="url(#ac)"/>
<path d="M20 9v9" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  },

  // === 材料、化工、能源与环境 ===
  材料科学与工程: {
    palette: 'indigo',
    body: `<polygon points="20,9 29.5,14.5 29.5,25.5 20,31 10.5,25.5 10.5,14.5" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.2" stroke-linejoin="round"/>
<polygon points="20,14.5 24.8,17.2 24.8,22.8 20,25.5 15.2,22.8 15.2,17.2" fill="url(#fg)"/>`,
  },
  材料成型及控制工程: {
    palette: 'slate',
    body: `<rect x="10" y="9.5" width="20" height="6" rx="2" fill="url(#fg)"/>
<rect x="10" y="24.5" width="20" height="6" rx="2" fill="url(#fg)"/>
<rect x="13" y="17.5" width="14" height="5" rx="2" fill="url(#ac)"/>`,
  },
  金属材料工程: {
    palette: 'steel',
    body: `<path d="M12 12h16l3 7-11 11-11-11 3-7Z" fill="url(#fg)"/>
<path d="M12 12h16l-8 9-8-9Z" fill="url(#ac)" opacity="0.8"/>`,
  },
  无机非金属材料工程: {
    palette: 'cyan',
    body: `<polygon points="20,8.5 30,20 20,31.5 10,20" fill="url(#fg)"/>
<polygon points="20,13.5 25.5,20 20,26.5 14.5,20" fill="url(#ac)"/>`,
  },
  高分子材料与工程: {
    palette: 'purple',
    body: `<path d="M13 14.5l7 5.5 7-5.5M13 25.5l7-5.5 7 5.5" stroke="url(#ac)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="13" cy="14.5" r="3" fill="url(#fg)"/>
<circle cx="27" cy="14.5" r="3" fill="url(#fg)"/>
<circle cx="20" cy="20" r="3.2" fill="url(#fg)"/>
<circle cx="13" cy="25.5" r="3" fill="url(#fg)"/>
<circle cx="27" cy="25.5" r="3" fill="url(#fg)"/>`,
  },
  材料物理: {
    palette: 'cobalt',
    body: `<circle cx="20" cy="20" r="9.5" fill="url(#ac)"/>
<ellipse cx="20" cy="20" rx="9.5" ry="4" transform="rotate(45 20 20)" stroke="url(#fg)" stroke-width="2"/>
<circle cx="20" cy="20" r="3.2" fill="url(#fg)"/>`,
  },
  焊接技术与工程: {
    palette: 'orange',
    body: `<path d="M10.5 29.5l12-12" stroke="url(#fg)" stroke-width="3.2" stroke-linecap="round"/>
<path d="M24.5 10v4.5M29.5 15h-4.5M28 11l-3 3M28 19l-2.5-2.5" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="23.5" cy="16.5" r="2.8" fill="url(#ac)"/>`,
  },
  宝石及材料工艺学: {
    palette: 'pink',
    body: `<path d="M13.5 11h13L31 17.5 20 30.5 9 17.5 13.5 11Z" fill="url(#fg)"/>
<path d="M13.5 11L20 17.5 26.5 11M9 17.5h22" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" opacity="0.85"/>`,
  },
  化学工程与工艺: {
    palette: 'teal',
    body: `<path d="M16.5 9.5h7M17.5 9.5v6.5l-6.5 11a2.5 2.5 0 0 0 2.2 3.8h13.6a2.5 2.5 0 0 0 2.2-3.8l-6.5-11V9.5" fill="url(#ac)" stroke="url(#fg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M13.2 24h13.6l1.8 3.2a1.8 1.8 0 0 1-1.5 2.8H12.9a1.8 1.8 0 0 1-1.5-2.8l1.8-3.2Z" fill="url(#fg)"/>`,
  },
  过程装备与控制工程: {
    palette: 'steel',
    body: `<rect x="11" y="13" width="18" height="14" rx="5" fill="url(#fg)"/>
<path d="M8.5 20H11M29 20h2.5M20 9.5V13M16.5 9.5h7" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="20" cy="20" r="3.5" fill="url(#ac)"/>`,
  },
  石油工程: {
    palette: 'slate',
    body: `<path d="M20 9c4.5 6 7.5 10.2 7.5 14a7.5 7.5 0 1 1-15 0c0-3.8 3-8 7.5-14Z" fill="url(#fg)"/>
<path d="M17.5 24.5a3 3 0 0 0 3 2.8" stroke="url(#ac)" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  环境工程: {
    palette: 'emerald',
    body: `<circle cx="20" cy="20" r="10.5" fill="url(#ac)"/>
<path d="M26 13.5c-6 0-11 3.5-11 9.5 0 1.3.4 2.3.8 2.8h.7c6 0 9.5-4.3 9.5-12.3Z" fill="url(#fg)"/>
<path d="M14.5 26.5l8-8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  },

  // === 生物、制药、食品与轻工 ===
  生物工程: {
    palette: 'emerald',
    body: `<path d="M13.5 9.5c0 5.5 13 5.5 13 10.5s-13 5-13 10.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M26.5 9.5c0 5.5-13 5.5-13 10.5s13 5 13 10.5" stroke="url(#ac)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M15.5 13.5h9M15.5 26.5h9" stroke="url(#fg)" stroke-width="2" stroke-linecap="round"/>`,
  },
  生物制药: {
    palette: 'rose',
    body: `<rect x="11" y="15" width="18" height="10" rx="5" transform="rotate(-40 20 20)" fill="url(#ac)"/>
<path d="M20 20l6.8-5.7a5 5 0 0 0-6.4-7.7L13.6 12.3 20 20Z" fill="url(#fg)" opacity="0.92"/>
<rect x="11" y="15" width="18" height="10" rx="5" transform="rotate(-40 20 20)" stroke="url(#fg)" stroke-width="2"/>`,
  },
  制药工程: {
    palette: 'teal',
    body: `<rect x="12" y="11" width="16" height="19" rx="3.2" fill="url(#ac)"/>
<rect x="15" y="8.5" width="10" height="3.5" rx="1.2" fill="url(#fg)"/>
<path d="M20 16.5v8M16 20.5h8" stroke="url(#fg)" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  生物医学工程: {
    palette: 'rose',
    body: `<rect x="9" y="11" width="22" height="18" rx="4" fill="url(#fg)"/>
<path d="M12.5 20.5h3.5l2-5 3.2 9.5 2.3-4.5h4" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  食品科学与工程: {
    palette: 'jade',
    body: `<circle cx="20" cy="22" r="8.5" fill="url(#fg)"/>
<path d="M20 13.5c0-3 2.5-5 5.5-5 0 3-2.5 5-5.5 5Z" fill="url(#ac)"/>
<path d="M16.5 20.5a3.8 3.8 0 0 1 3.5-3.2" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>`,
  },
  食品质量与安全: {
    palette: 'emerald',
    body: `<path d="M20 8.5l9.5 3.6v7.4c0 5.5-4 9.3-9.5 11.3-5.5-2-9.5-5.8-9.5-11.3v-7.4L20 8.5Z" fill="url(#ac)"/>
<path d="M15.5 20l3 3.2 6.2-6.5" stroke="url(#fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  酿酒工程: {
    palette: 'crimson',
    body: `<path d="M14 9.5h12v5.5a6 6 0 0 1-12 0V9.5Z" fill="url(#ac)"/>
<path d="M14.5 14h11v1a5.5 5.5 0 0 1-11 0v-1Z" fill="url(#fg)"/>
<path d="M20 21v9M15.5 30h9" stroke="url(#fg)" stroke-width="2.3" stroke-linecap="round"/>`,
  },
  烹饪与营养教育: {
    palette: 'orange',
    body: `<path d="M13 21.5a4.8 4.8 0 0 1 1-9.2 5.8 5.8 0 0 1 12 0 4.8 4.8 0 0 1 1 9.2v4.5H13v-4.5Z" fill="url(#fg)"/>
<rect x="13" y="26" width="14" height="3.5" rx="1.4" fill="url(#ac)"/>`,
  },
  '烹饪与营养教育（楚菜）': {
    palette: 'crimson',
    body: `<path d="M10 21h20a9.5 9.5 0 0 1-19 0H10Z" fill="url(#fg)"/>
<path d="M15 30h10" stroke="url(#fg)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M15 16c0-2.2 1.5-2.2 1.5-4.5M20 15.5c0-2.2 1.5-2.2 1.5-4.5M25 16c0-2.2 1.5-2.2 1.5-4.5" stroke="url(#ac)" stroke-width="2" stroke-linecap="round"/>`,
  },
  纺织工程: {
    palette: 'pink',
    body: `<rect x="11" y="10" width="5" height="20" rx="2" fill="url(#fg)"/>
<rect x="24" y="10" width="5" height="20" rx="2" fill="url(#fg)"/>
<rect x="10" y="13" width="20" height="4.5" rx="2" fill="url(#ac)"/>
<rect x="10" y="22.5" width="20" height="4.5" rx="2" fill="url(#ac)"/>`,
  },
  印刷工程: {
    palette: 'cyan',
    body: `<circle cx="17" cy="18" r="6.5" fill="url(#fg)" opacity="0.88"/>
<circle cx="23.5" cy="18" r="6.5" fill="url(#ac)" opacity="0.85"/>
<circle cx="20.2" cy="23.5" r="6.5" fill="url(#fg)" opacity="0.55"/>`,
  },
};
