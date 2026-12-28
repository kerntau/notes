import { box, circle, pen } from './renderer.mjs';

const science = pen('blue');
const earth = pen('teal');
const green = pen('green');
const learn = pen('amber');
const law = pen('indigo');
const health = pen('rose');
const art = pen('violet');
const orb = circle(12, 12, 9);
const scales = 'M12 2v19m-5 0h10M4 6l16-2M5 6l-3 8q3 4 6 0Zm14-1-3 8q3 4 6 0Z';
const book = 'M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14';
const sapling = 'M12 21v-7Q3 14 3 6q9 0 9 8Zm0-3Q12 7 21 7q0 9-9 9';
const bulb = 'M9 18q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4ZM10 21h4';
const cap = 'M2 8 12 3l10 5-10 5ZM6 10v7q6 5 12 0v-7';

export const CATEGORY_ICONS = {
  '工学': science('M12 2 3 7v10l9 5 9-5V7Z' + circle(12, 12, 4), circle(12, 12, 4)),
  '理学': science('M8 3h8m-6 0v7L3 21h18L14 10V3M7 15h10', 'M7 15h10l4 6H3Z'),
  '医学': health('M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z'),
  '管理学': law(box(2, 7, 20, 14) + 'M8 7V3h8v4M2 12h20m-10 0v4', 'M2 7h20v5H2Z'),
  '经济学': learn(orb + 'M9 8l3 4 3-4M8 12h8m-4 0v5', orb),
  '文学': art(book, 'M12 6q5-3 10-1v14q-5-2-10 1Z'),
  '教育学': learn(cap + 'M22 8v7', 'M2 8 12 3l10 5-10 5Z'),
  '艺术学': art('M4 21q8 0 8-8L21 4l-1-2-12 8q-6 1-4 11Zm4-11 4 3', 'M4 21q8 0 8-8l-4-3q-6 1-4 11Z'),
  '法学': law(scales, 'M5 6l-3 8q3 4 6 0Zm14-1-3 8q3 4 6 0Z'),
  '农学': green(sapling, 'M12 14Q3 14 3 6q9 0 9 8Z'),
  '历史学': learn('M3 8 12 3l9 5ZM6 11v6m6-6v6m6-6v6M3 21h18', 'M3 8 12 3l9 5Z'),
  '哲学': art(orb + 'M9 3q9 9 0 18M15 3q-9 9 0 18M3 12h18'),
  '军事学': law('M12 2 4 5v7q0 6 8 10 8-4 8-10V5ZM8 14l4-5 4 5', 'M12 2 4 5v7q0 6 8 10Z'),
  '交叉学科': science(circle(8, 12, 6) + circle(16, 12, 6), circle(8, 12, 6)),
};

export const SCI_EDU_OTHER_ICONS = {
  '数学与应用数学': science('M3 7h7M6.5 3.5v7M15 7h6M4 15l6 6m-6 0 6-6m5 1h6m-6 4h6'),
  '数据计算及应用': science('M3 5v14h18M6 14q3 4 6-4t8-5' + circle(12, 10, 1.5), circle(12, 10, 1.5)),
  '应用物理学': science('M4 4c4-4 20 12 16 16S0 8 4 4Zm16 0c4 4-12 20-16 16S16 0 20 4Z' + circle(12, 12, 1.5)),
  '化学': science('M8 2h8M10 2v7a7 7 0 1 0 4 0V2M6 14h12', 'M5 14h14a7 7 0 0 1-14 0Z'),
  '应用化学': science('M2 3h8M4 3v15a2 2 0 0 0 4 0V3M4 12h4m5-6h8m-6 0v12a2 2 0 0 0 4 0V6m-4 9h4', 'M4 12h4v8H4Zm11 3h4v5h-4Z'),
  '生物科学': earth(orb + circle(10, 11, 4) + 'M15 16h1m0-8h1', circle(10, 11, 4)),
  '生物技术': earth('M7 2c0 10 10 10 10 20M17 2C17 12 7 12 7 22M7 4h10M9 9h6m-6 6h6m-8 5h10'),
  '地理科学': earth(orb + 'M4 9l6 1 3 3-4 7M15 4l-2 4 7 2-2 5 2 1', 'M4 9l6 1 3 3-4 7Z'),
  '地理信息科学': earth('M12 17C3 9 6 3 12 3s9 6 0 14ZM4 14 2 21h20l-2-7' + circle(12, 8, 2), 'M4 14l-2 7h20l-2-7-8 3Z'),
  '人文地理与城乡规划': earth('M2 21 9 7l5 9 4-6 4 11ZM7 12l3 2 2-2' + circle(16, 5, 2.5), 'M7 12l2-5 3 5-2 2Z'),
  '地质学': earth('M2 6l10-4 10 4-10 4ZM2 11l10 4 10-4M2 16l10 5 10-5', 'M2 6l10-4 10 4-10 4Z'),
  '应用心理学': art('M9 21v-3H5v-5H2l3-4q1-7 8-7c8 0 10 10 5 14v5M13 7q4 5-1 7-5-2 1-7Z', 'M13 7q4 5-1 7-5-2 1-7Z'),
  '教育学': learn(cap, 'M2 8 12 3l10 5-10 5Z'),
  '学前教育': learn('M6 11 12 2l6 9ZM3 14h7v7H3Z' + circle(17.5, 17.5, 3.5), 'M6 11 12 2l6 9Z'),
  '小学教育': learn('M4 4h16v13H4ZM12 17v4m-4 0h8M8 13l4-6 4 6M9 11h6', 'M4 4h16v3H4Z'),
  '教育技术学': learn(box(2, 3, 20, 15) + 'M12 18v3m-5 0h10M9 7v7l6-3.5Z', 'M9 7v7l6-3.5Z'),
  '艺术教育': art(book + 'M6 9l2 3m9-3-2 3', 'M2 5q5-2 10 1v14q-5-3-10-1Z'),
  '体育教育': learn(orb + 'M3 12h18M12 3v18M6 5q7 7 0 14M18 5q-7 7 0 14'),
  '社会体育指导与管理': earth(circle(15, 4, 2) + 'M3 12l5-4 5 1 4 4 5-2m-9-2-4 6 6 2 1 5m-7-7-6 5'),
  '休闲体育': earth(orb + 'M4 9l6-1 5 4-2 6-6 1M10 8l1-5m4 9 6-2m-8 8 3 2', 'M4 9l6-1 5 4-2 6-6 1Z'),
  '运动康复': health('M2 12h5l2-5 5 10 2-5h6M3 8q2-8 9-2 7-6 9 2M4 16l8 6 8-6'),
  '农学': green(sapling, 'M12 18Q12 7 21 7q0 9-9 9Z'),
  '园艺': green('M5 13h14l-2 8H7Zm7 0V6M12 11Q2 10 5 4q7 0 7 7Zm0-2q0-7 7-7 2 7-7 7Z', 'M5 13h14l-2 8H7Z'),
  '植物科学与技术': green('M4 21 17 8M6 18Q-1 4 21 3q1 20-15 15ZM11 14h5m-5 0V9', 'M6 18Q-1 4 21 3Z'),
  '园林': green('M2 21h20M6 21v-6m-4 0 4-9 4 9Zm14 6v-7' + circle(16, 9, 5), circle(16, 9, 5)),
  '林学': green('M3 17 9 3l6 14ZM9 17v4m4-11 3-6 6 13h-5v4', 'M3 17 9 3l6 14Z'),
  '法学': law(scales),
  '知识产权': law(bulb + 'M12 17v-5L9 9m3 3 3-3', 'M5 9h14l-4 9H9Z'),
  '法学(知识产权方向)': law(bulb + circle(12, 10, 3), circle(12, 10, 3)),
  '社会工作': law('M3 21v-7l5 4 4-3 4 3 5-4v7M12 12C0 5 12 0 12 5c2-5 12 0 0 7Z', 'M12 12C0 5 12 0 12 5c2-5 12 0 0 7Z'),
  '历史学': learn('M3 3h18M3 21h18M6 3v4l6 5-6 5v4m12-18v4l-6 5 6 5v4', 'M6 7h12l-6 5Zm0 10h12v4H6Z'),
};
