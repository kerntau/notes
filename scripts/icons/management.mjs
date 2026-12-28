import { box, circle, pen } from './renderer.mjs';

const office = pen('indigo');
const finance = pen('amber');
const service = pen('teal');
const briefcase = box(2, 7, 20, 14) + 'M8 7V3h8v4';
const sheet = box(4, 3, 16, 18);
const bag = 'M4 7h16l1 14H3ZM8 9V6a4 4 0 0 1 8 0v3';
const board = 'M2 4h20M4 4v13h16V4M12 17v4m-4 0h8';

export const MANAGEMENT_ICONS = {
  '工商管理': office(briefcase + 'M2 12q10 4 20 0M12 12v4', 'M2 7h20v5q-10 4-20 0Z'),
  '工商管理（创业管理）': office(briefcase + 'M7 16l4-4 3 2 3-3', 'M2 7h20v3H2Z'),
  '创业管理': service('M8 16C7 9 11 4 21 3c0 10-6 14-13 13Zm0 0-5 5m5-5V9L3 12v4m5 0h7l-3 5H8' + circle(15, 9, 1.6), 'M8 16V9L3 12v4Z'),
  '市场营销': finance('M3 9h5l10-5v15L8 14H3ZM8 9v5l2 7H6l-2-7m17-5v4', 'M8 9l10-5v15L8 14Z'),
  '市场营销（创业管理）': finance(board + 'M7 13l4-4 3 2 3-3m-3 0h3v3', 'M4 4h16v3H4Z'),
  '会计学': finance(sheet + 'M8 8h8M8 13h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5m3.5 0h.5', 'M4 3h16v7H4Z'),
  '财务管理': finance('M4 7l14-4v4M3 7h18v13H3Zm18 4h-6v5h6', 'M21 11h-6v5h6Z'),
  '财务会计教育': finance('M2 6q4-2 10 1 6-3 10-1v14q-6-2-10 0-6-2-10 0Zm10 1v13M6 10v5m-2-2h4m8-2h3m-3 4h3', 'M12 7q6-3 10-1v14q-6-2-10 0Z'),
  '审计学': finance(sheet + 'M8 8h8M8 14l3 3 5-6', 'M4 3h16v8H4Z'),
  '工程管理': office('M8 5H4v16h16V5h-4M8 3h8v5H8Zm0 10h8m-8 4h5', 'M8 3h8v5H8Z'),
  '工程造价': finance('M2 20 20 2v18Zm9-4h5v-5ZM3 5h6M6 2v6', 'M2 20 20 2v5L7 20Z'),
  '工业工程': office('M3 21V5h4l1 8 6-5v5l7-5v13ZM7 17h1m4 0h1m4 0h1', 'M3 5h4l1 8v8H3Z'),
  '电子商务': service('M2 3h3l3 13h11l3-9H6M10 20h.5m6.5 0h.5M14 7v5m-3-2h6', 'M6 7h16l-3 9H8Z'),
  '跨境电子商务': service(bag + 'M7 14h10l-3-3m3 3-3 3', 'M4 7h16v3H4Z'),
  '零售业管理': service('M5 13v8h14v-8M2 10l3-7h14l3 7ZM2 10q2 6 7 0 3 6 6 0 4 6 7 0m-12 6h4v5h-4Z', 'M2 10l3-7h14l3 7Z'),
  '物流管理': service('M3 17V5h12v12H8m7-9h4l3 5v4h-2M15 13h7' + circle(6, 18, 2.5) + circle(17.5, 18, 2.5), 'M15 8h4l3 5h-7Z'),
  '旅游管理': service(box(5, 6, 14, 14, 3) + 'M9 6V2h6v4M9 10v6m6-6v6M8 20v2m8-2v2', 'M9 6h6v14H9Z'),
  '旅游管理与服务教育': service('M12 2v20M12 5h7l3 3-3 3h-7m0 2H5l-3 3 3 3h7', 'M12 5h7l3 3-3 3h-7Z'),
  '酒店管理': service('M3 21V5m0 7h15q3 0 3 3v6m-18-4h18M7 12V8h4v4M15 8h5v4', 'M3 12h18v5H3Z'),
  '会展经济与管理': office(board + 'M8 9h8m-8 4h5', 'M4 4h16v3H4Z'),
  '人力资源管理': office(circle(9, 7, 4) + 'M2 20q0-6 7-6t7 6Zm13-9 2 2 5-6', 'M2 20q0-6 7-6t7 6Z'),
  '行政管理': office('M2 8 12 3l10 5ZM6 11v6m6-6v6m6-6v6M3 21h18', 'M2 8 12 3l10 5Z'),
  '公共事业管理': office('M2 21V9h6V3h8v6h6v12ZM10 21v-7h4v7M12 7v2', 'M8 3h8v9H8Z'),
  '国际商务': office(briefcase + circle(12, 14, 4) + 'M8 14h8m-4-4v8', circle(12, 14, 4)),
  '信息管理与信息系统': office(box(2, 3, 20, 15) + 'M7 14v-3m5 3V7m5 7V9m-5 9v3m-5 0h10', 'M2 14h20v4H2Z'),
  '大数据管理与应用': office('M3 6c0-5 18-5 18 0S3 11 3 6Zm0 0v12q0 4 9 4M21 6v4M3 12q0 3 7 3M14 20v-3m4 3v-7m4 7v-5', 'M3 6c0-5 18-5 18 0S3 11 3 6Z'),
  '文化产业管理': office('M2 20h20M4 9h16L12 2ZM6 12v5m12-5v5M10 12l5 2.5-5 2.5Z', 'M4 9h16L12 2Z'),
  '体育经济与管理': service('M7 3h10v8a5 5 0 0 1-10 0ZM7 6H3q0 7 4 7m10-7h4q0 7-4 7m-5 3v5m-4 0h8', 'M7 3h10v8a5 5 0 0 1-10 0Z'),
  '健康服务与管理': service(briefcase + 'M9 14h6m-3-3v6', 'M2 7h20v3H2Z'),
  '养老服务管理': service('M12 12C0 5 12 0 12 5c2-5 12 0 0 7ZM3 15h8l4 3 6-3q1 4-8 6L3 19Z', 'M12 12C0 5 12 0 12 5c2-5 12 0 0 7Z'),
};
