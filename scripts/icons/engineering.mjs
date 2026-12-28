import { box, circle, pen } from './renderer.mjs';

const digital = pen('blue');
const signal = pen('indigo');
const machine = pen('slate');
const civil = pen('amber');
const lab = pen('violet');
const eco = pen('teal');
const screen = box(2, 4, 20, 14) + 'M12 18v3m-4 0h8';
const chip = box(5, 5, 14, 14) + 'M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3';
const car = 'M3 10h18v8H3ZM6 18v2m12-2v2M6 14h1m10 0h1';
const shield = 'M12 2 4 5v7q0 6 8 10 8-4 8-10V5Z';
const block = 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10';
const drop = 'M12 2Q5 10 5 14a7 7 0 1 0 14 0Q19 10 12 2Z';

export const ENGINEERING_ICONS = {
  '计算机科学与技术': digital(screen + 'M9 8l-3 3 3 3m6-6 3 3-3 3', 'M2 14h20v4H2Z'),
  '计算机科学与技术(移动互联网信息与技术方向)': digital(box(5, 2, 14, 20, 3) + 'M10 18h4M8 9q4-4 8 0m-6 3q2-2 4 0', 'M5 15h14v6H5Z'),
  '软件工程': signal(box(2, 3, 20, 18) + 'M2 8h20M6 12l3 3-3 3m7-1h4', 'M2 3h20v5H2Z'),
  '软件工程（中软卓越工程师班）': digital('M9 3H4v18h5M15 3h5v18h-5m-5-5 4-8'),
  '人工智能': signal('M10 2Q9 9 2 11q7 2 8 10 2-8 8-10-7-2-8-9ZM19 2v5m-2.5-2.5h5M18 18h3m-1.5-1.5v3', 'M10 2q-1 7-8 9 7 2 8 10Z'),
  '智能科学与技术': signal(chip + circle(12, 12, 3), circle(12, 12, 3)),
  '数据科学与大数据技术': digital('M3 6c0-5 18-5 18 0S3 11 3 6Zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0', 'M3 6c0-5 18-5 18 0S3 11 3 6Z'),
  '网络工程': digital(box(8, 2, 8, 6) + box(2, 15, 7, 6) + box(15, 15, 7, 6) + 'M12 8v4M5.5 15v-3h13v3', box(8, 2, 8, 6)),
  '信息安全': signal(shield + circle(12, 10, 2) + 'M12 12v3', shield),
  '物联网工程': digital(circle(12, 12, 3) + circle(4, 5, 2) + circle(20, 5, 2) + circle(12, 21, 1.8) + 'M6 7l4 3m4 0 4-3m-6 8v4', circle(12, 12, 3)),
  '数字媒体技术': signal(screen + 'M10 8v6l5-3Z', 'M10 8v6l5-3Z'),
  '电子与计算机工程': digital(chip + 'M9 10h6v4H9Z', 'M5 5h14v14H5Z'),
  '电子信息工程': digital('M2 12h5l3-8 4 16 3-8h5M3 5h2m14 14h2'),
  '电子信息科学与技术': signal(chip + 'M10 9v6l5-3Z', 'M10 9v6l5-3Z'),
  '通信工程': digital('M12 10 8 21h8Zm-5 3q-5-4 0-8m10 8q5-4 0-8M4 16Q-2 9 4 2m16 14q6-7 0-14', 'M12 10 8 21h8Z'),
  '光电信息科学与工程': signal('M4 18 12 4l8 14ZM2 11h6m8-1 6-4m-5 7h5m-3 3 3 2', 'M4 18 12 4l8 14Z'),
  '电气工程及其自动化': civil('M14 2 4 14h7l-1 8 10-12h-7Z', 'M14 2 4 14h7l-1 8 10-12h-7Z'),
  '自动化': signal('M3 10a9 9 0 0 1 17-2l-5-1m6 7a9 9 0 0 1-17 2l5 1M10 9l5 3-5 3Z', 'M10 9l5 3-5 3Z'),
  '测控技术与仪器': machine('M3 18a10 10 0 1 1 18 0ZM12 7V5M6 10l-2-1m8 6 5-6', circle(12, 15, 2)),
  '机器人工程': signal(box(4, 7, 16, 13, 4) + 'M12 7V3m-2 0h4M8 12v2m8-2v2m-6 3h4M2 12v3m20-3v3', box(4, 7, 16, 13, 4)),
  '机电技术教育/电子信息科学与技术': digital(chip + 'M13 8l-3 4h4l-3 4'),
  '机械设计制造及其自动化': machine('M2 20h20M5 20 12 4l7 16M6 13q6 4 12 0', circle(12, 5, 3)),
  '机械工程': machine('M12 2 21 7v10l-9 5-9-5V7Z' + circle(12, 12, 4), circle(12, 12, 4)),
  '机械电子工程': machine(circle(12, 12, 8) + 'M2 7v10m20-10v10M13 7l-4 6h6l-4 5', 'M13 7l-4 6h6l-4 5Z'),
  '智能制造工程': digital('M3 21h15v-4H3Zm4-4L4 9l9-5 5 4M16 12l2-4 4 2' + circle(6, 8, 2), 'M3 21h15v-4H3Z'),
  '车辆工程': machine(car + 'M3 10l3-6h12l3 6', 'M3 10l3-6h12l3 6Z'),
  '新能源汽车工程': eco(car + 'M3 10l3-6h2m8 0h2l3 6m-8-9-3 4h4l-3 4', 'M3 10h18v8H3Z'),
  '智能车辆工程': digital(car + 'M7 4q5-4 10 0m-8 3q3-3 6 0', 'M3 10h18v8H3Z'),
  '汽车服务工程': machine('M3 17v-6l5-1 3-5h6l3 6h2v6h-2M8 17h6M11 10h8' + circle(6, 17, 2.5) + circle(17, 17, 2.5), 'M10 10l2-5h5l3 5Z'),
  '汽车服务工程（赛车工程方向）': civil('M2 9h4l3 3h3l3-4 3 5 4 2v2h-2M8 17h7' + circle(5, 17, 3) + circle(17.5, 17, 2.5) + 'M2 5h7'),
  '飞行器设计与工程': digital('M12 2q2 0 2 6l8 6v2l-8-3v5l3 3-5-1-5 1 3-3v-5l-8 3v-2l8-6q0-6 2-6Z', 'M10 8v5l-8 3v-2Z'),
  '飞行器制造工程': machine('M4 17 20 4l-3 12-7 3ZM6 17l-3-6h5m4 6-2 4H6l1-3', 'M4 17 20 4l-3 12Z'),
  '工业设计': signal('M3 21V3l18 18ZM8 16v-3l3 3ZM12 3l9 9m-3-1 2-2', 'M3 21h18l-4-4H3Z'),
  '建筑学': civil('M2 21h20M5 21V7l10-5v19m0-12 5 3v9M9 9v1m0 4v1', 'M15 9l5 3v9h-5Z'),
  '土木工程': machine('M2 14h20M5 4v16M19 4v16M2 11l3-5q7 13 14 0l3 5M9 11v3m6-3v3'),
  '土木工程（岩土方向）': civil('M3 5h18M8 5v9l4 6 4-6V5M2 10h3m14 0h3M2 16h4m12 0h4', 'M8 5h8v9l-4 6-4-6Z'),
  '智能建造': machine('M3 21h11M6 21V4l4-2v19M2 7h20l-5-3H7m11 3v6m-2 0h4v5h-4Z', 'M6 4v17h4V2Z'),
  '建筑电气与智能化': civil('M2 10 12 2l10 8M5 8v13h14V8m-6 1-4 5h6l-4 5', 'M2 10 12 2l10 8Z'),
  '建筑环境与能源应用工程': eco('M2 10 12 2l10 8M5 8v13h14V8m-7 9q-7-5 3-7 2 7-3 7Z', 'M12 17q-7-5 3-7 2 7-3 7Z'),
  '城乡规划': civil('M2 21V6l7-3 6 3 7-3v15l-7 3-6-3ZM9 3v15M15 6v15', 'M9 3l6 3v15l-6-3Z'),
  '风景园林': eco('M3 20h18M9 20v-6M9 3C4 3 0 15 9 14 18 15 14 3 9 3Zm6 5q8-1 5 7h-5m2 0v5', 'M9 3C4 3 0 15 9 14 18 15 14 3 9 3Z'),
  '给排水科学与工程': digital(drop + 'M9 14q0 3 3 3', drop),
  '水利水电工程': digital('M3 5h7l4 11h7M3 9h5M3 13h5m-5 6q3-2 6 0t6 0 6 0M16 5h5m-5 4h5', 'M3 5h7l4 11H3Z'),
  '测绘工程': machine('M4 4v6l16-2V2ZM12 10v11m-7 0 7-10 7 10', 'M4 4v6l16-2V2Z'),
  '勘查技术与工程': civil('M2 20h20M5 15l3-10 6 10ZM15 3l7 7-5 6-4-6', 'M5 15l3-10 6 10Z'),
  '安全工程': civil('M2 18h20v-3H2ZM4 15a8 8 0 0 1 16 0M9 11V5h6v6', 'M4 15a8 8 0 0 1 16 0Z'),
  '材料科学与工程': lab(block, 'M3 7l9-5 9 5-9 5Z'),
  '材料成型及控制工程': machine('M3 3h18v4H3Zm6 4v5h6V7m-6 8-6 3v3h18v-3l-6-3Z', 'M9 15l-6 3v3h18v-3l-6-3Z'),
  '金属材料工程': machine('M3 4h18v4h-7v8h7v4H3v-4h7V8H3Z', 'M3 4h18v4H3Z'),
  '无机非金属材料工程': machine('M2 4h20v16H2ZM2 9h20M2 15h20M8 4v5m8 0v6M9 15v5', 'M2 9h14v6H2Z'),
  '高分子材料与工程': lab(circle(5, 8, 3) + circle(19, 8, 3) + circle(12, 18, 3) + 'M7 10l3 6m7-6-3 6M8 8h8', circle(12, 18, 3)),
  '材料物理': signal(block + 'M12 2v5m-9 10 5-3m13 3-5-3', 'M3 7l9 5v10l-9-5Z'),
  '焊接技术与工程': civil('M2 20h20M8 13 4 9l6-6 4 4ZM6 11l-3 3m11 0 4-4m-2 6h5m-11-3v3'),
  '宝石及材料工艺学': lab('M6 4h12l4 6-10 11L2 10ZM2 10h20M9 5l-1 5 4 11 4-11-1-5', 'M8 10h8l-4 11Z'),
  '化学工程与工艺': lab('M8 3h8m-6 0v6L3 21h18L14 9V3M7 14h10', 'M7 14h10l4 7H3Z'),
  '过程装备与控制工程': machine(box(6, 3, 12, 18, 5) + 'M6 9h12M6 15h12M2 12h4m12-7h4v4', 'M6 9h12v6H6Z'),
  '石油工程': machine(drop + 'M9 18l6-8', 'M5 14h14a7 7 0 1 1-14 0Z'),
  '环境工程': eco('M4 20 16 8M6 18C-1 4 14 6 21 3c-1 13-5 19-15 15ZM11 13h6', 'M6 18C-1 4 14 6 21 3Z'),
  '生物工程': eco('M6 2c0 10 12 10 12 20M18 2C18 12 6 12 6 22M7 5h10m-8 4h6m-6 6h6m-8 4h10'),
  '生物制药': eco('M4 12 12 4c5-5 13 3 8 8l-8 8c-5 5-13-3-8-8Zm4-4 8 8M6 16h4m-2-2v4', 'M8 8l4-4c5-5 13 3 8 8l-4 4Z'),
  '制药工程': lab(box(5, 3, 14, 18) + 'M5 8h14m-7 3v7m-3.5-3.5h7', 'M5 3h14v5H5Z'),
  '生物医学工程': digital('M2 12h5l3-6 4 12 3-6h5M8 3h8M8 21h8'),
  '食品科学与工程': eco('M12 7q9-5 9 4c0 6-4 12-9 9-5 3-9-3-9-9q0-9 9-4Zm0 0Q9 2 16 2q1 5-4 5Z', 'M12 7Q9 2 16 2q1 5-4 5Z'),
  '食品质量与安全': eco(shield + 'M8 12l3 3 5-6', 'M12 2 4 5v7q0 6 8 10Z'),
  '酿酒工程': civil('M5 3h14v5a7 7 0 0 1-14 0ZM12 15v6m-4 0h8M5 8h14', 'M5 8h14A7 7 0 0 1 5 8Z'),
  '烹饪与营养教育': civil('M6 15q-7-3-2-8l3-1q5-8 10 0 10 2 1 9v6H6Zm0 1h12', 'M6 16h12v5H6Z'),
  '烹饪与营养教育（楚菜）': civil('M2 11h20q-1 10-10 10T2 11ZM6 7l9-5m-3 5 9-4M7 18h10', 'M2 11h20q-1 10-10 10T2 11Z'),
  '纺织工程': signal('M4 3h16M4 21h16M6 3v18m12-18v18M6 11l12-5M6 16l12-5M6 21l12-5', 'M6 11l12-5v5L6 16Z'),
  '印刷工程': machine('M6 8V3h12v5M6 18H2V8h20v10h-4M6 13h12v8H6Zm3 4h6', 'M2 8h20v5H2Z'),
};
