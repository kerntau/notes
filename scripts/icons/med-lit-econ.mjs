import { box, circle, pen } from './renderer.mjs';

const med = pen('rose');
const care = pen('teal');
const word = pen('violet');
const media = pen('indigo');
const econ = pen('amber');
const cross = 'M8 12h8m-4-4v8';
const pulse = 'M2 12h6l2-4 4 8 2-4h6';
const tooth = 'M12 4C4 0 1 6 5 13c2 4 1 8 4 8l3-6 3 6c3 0 2-4 4-8 4-7 1-13-7-9Z';
const chat = 'M3 4h18v14H11l-6 4v-4H3Z';
const globe = circle(12, 12, 9) + 'M3 12h18M12 3q-8 9 0 18 8-9 0-18Z';
const yuan = 'M9 8l3 4 3-4M8 12h8m-4 0v5';

export const MED_LIT_ECON_ICONS = {
  '临床医学': med('M3 3v5a5 5 0 0 0 10 0V3m-2 0h2M3 3h2m3 10v2a5.5 5.5 0 0 0 11 0v-3' + circle(19, 9, 2.5), circle(19, 9, 2.5)),
  '临床医学（全科医学方向)': med(box(3, 3, 18, 18, 5) + cross, box(3, 3, 18, 18, 5)),
  '中西医临床医学': care(circle(12, 12, 9) + 'M12 3v18m3-9h4m-2-2v4M6 14q-1-5 4-6 0 6-4 6Z', 'M12 3a9 9 0 0 0 0 18Z'),
  '中医学': care('M3 12h18q-1 8-9 8t-9-8ZM12 12l5-9q5-1 4 2l-5 7M8 20v2m8-2v2', 'M3 12h18q-1 8-9 8t-9-8Z'),
  '针灸推拿学': care('M7 17 18 3m-3 0 4 3M3 19q4-4 9 0t9 0m-10-5h5m1-4h4'),
  '护理学': med('M6 14 3 6q9-6 18 0l-3 8ZM6 17q6 8 12 0M12 6v5m-2.5-2.5h5', 'M6 14 3 6q9-6 18 0l-3 8Z'),
  '助产学': med(circle(12, 12, 9) + 'M10 3q8 0 4 5-2 2-3 0M8 12h.2m7.6 0h.2m-6 4q2 2 4 0', 'M10 3q8 0 4 5-2 2-3 0Z'),
  '药学': med('M4 12 12 4a5.7 5.7 0 0 1 8 8l-8 8a5.7 5.7 0 0 1-8-8Zm4-4 8 8', 'M4 12l4-4 8 8-4 4a5.7 5.7 0 0 1-8-8Z'),
  '中药学': care('M12 21V10q-2-7 8-8 0 10-8 8Zm0 6Q2 16 3 7q9 0 9 9Zm0 3q1-8 9-7-1 7-9 7Z', 'M12 16Q2 16 3 7q9 0 9 9Z'),
  '口腔医学': med(tooth + 'M8 9q0-2 2-2', tooth),
  '口腔医学技术': care(tooth + 'M6 10h12M10 8h4v4h-4Z', 'M10 8h4v4h-4Z'),
  '医学检验技术': med('M8 3h9m-8 0-5 13a4 4 0 0 0 7 3l5-16M7 11h6m3 6h5m-2.5-2.5v5', 'M7 11h6l-2 8a4 4 0 0 1-7-3Z'),
  '医学影像技术': med(box(3, 3, 18, 18) + 'M12 6v12M9 8l-3 2m9-2 3 2M9 12l-3 2m9-2 3 2', 'M3 3h9v18H3Z'),
  '康复治疗学': care(pulse + 'M4 8a9 9 0 0 1 16 0M4 16a9 9 0 0 0 16 0'),
  '预防医学': med('M12 2 4 5v7q0 6 8 10 8-4 8-10V5Z' + cross, 'M12 2 4 5v7q0 6 8 10Z'),
  '眼视光学': care('M2 12q10-15 20 0-10 15-20 0Z' + circle(12, 12, 3.5), circle(12, 12, 3.5)),
  '汉语言文学': word('M5 3h15v15H7q-3 0-3 3V5q0-2 2-2ZM4 20q0 2 3 2h13M8 3v10l3-2 3 2V3', 'M8 3v10l3-2 3 2V3Z'),
  '汉语国际教育': word(chat + 'M8 8h8v5H8Zm4-2v10', 'M3 4h18v3H3Z'),
  '英语': word(chat + 'M8 15l4-9 4 9m-6-3h4', 'M3 4h18v3H3Z'),
  '商务英语': word(box(2, 7, 20, 14) + 'M8 7V3h8v4M8 18l4-8 4 8m-7-2h6', 'M2 7h20v3H2Z'),
  '日语': word(chat + circle(12, 11, 4), circle(12, 11, 4)),
  '法语': word('M3 21h18m-9-19q-1 13-8 19m8-19q1 13 8 19M8 15h8M9 9h6M9 21q3-7 6 0', 'M9 15l3-11 3 11Z'),
  '翻译': word('M2 6h12M8 3v3M4 9l7 7M12 6q-3 8-9 11m9 4 5-12 5 12m-8-4h6'),
  '新闻学': media('M3 3h14v15a3 3 0 0 0 6 0V7h-5m-15-4v15q0 3 3 3h14M7 8h6v4H7Zm0 8h6', 'M7 8h6v4H7Z'),
  '传播学': media(circle(12, 12, 2) + 'M7 7q-5 5 0 10M17 7q5 5 0 10M4 4q-7 8 0 16M20 4q7 8 0 16', circle(12, 12, 2)),
  '广告学': media('M2 4h20v13H2ZM12 17v4m-4 0h8M6 13l3-6 3 6m3-6v6q6-3 0-6Z', 'M2 4h20v3H2Z'),
  '广播电视学': media(box(2, 7, 20, 14, 3) + 'M7 2l5 5 5-5m-8 9v6l6-3Z', 'M9 11v6l6-3Z'),
  '网络与新媒体': media(box(5, 2, 14, 20, 3) + 'M9 18h6M8 10q4-5 8 0m-6 3q2-2 4 0', 'M5 15h14v7H5Z'),
  '秘书学': word('M12 4H4v17h16v-8M9 16l1-5 9-9 3 3-9 9Zm7-11 3 3', 'M9 16l1-5 9-9 3 3-9 9Z'),
  '编辑出版学': word('M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14M6 9h2m-2 4h2m8-4h2m-2 4h2', 'M12 6q5-3 10-1v14q-5-2-10 1Z'),
  '经济学': econ(circle(12, 12, 9) + 'M7 15l4-5 3 2 3-4', 'M7 15l4-5 3 2 3-4v7Z'),
  '金融学': econ(circle(12, 12, 9) + yuan, circle(12, 12, 9)),
  '经济与金融': econ(circle(8, 9, 6) + 'M12 5a8 8 0 1 1-7 10M18 5l3-2m0 0v4', circle(8, 9, 6)),
  '金融工程': econ('M12 2 3 7v10l9 5 9-5V7Z' + yuan, 'M12 2 3 7v10l9 5Z'),
  '金融数学': econ(box(3, 3, 18, 18) + 'M7 16 17 8' + circle(8, 8, 1.5) + circle(16, 16, 1.5), circle(8, 8, 1.5)),
  '互联网金融': econ(box(5, 2, 14, 20) + yuan + 'M10 5h4', 'M5 18h14v4H5Z'),
  '投资学': econ('M3 21h18M5 17v-3m6 3v-5m6 5V9M3 10l5-5 5 2 7-5m-5 0h5v4'),
  '财政学': econ('M2 8 12 2l10 6ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20', 'M2 8 12 2l10 6Z'),
  '税收学': econ('M5 2h14v20l-4-2-3 2-3-2-4 2Z' + yuan, 'M5 2h14v3H5Z'),
  '经济统计学': econ('M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8q-1-7-8-8Z', 'M14 2v8h8q-1-7-8-8Z'),
  '国际经济与贸易': econ(globe, 'M12 3q-8 9 0 18 8-9 0-18Z'),
  '国际经济与贸易/市场营销': econ('M2 7h19l-4-4m4 14H3l4 4M6 7v5m12 5v-5' + circle(12, 12, 2), circle(12, 12, 2)),
  '商务经济学': econ(box(2, 7, 20, 14) + 'M8 7V3h8v4M7 17v-3m5 3v-6m5 6v-4', 'M2 7h20v3H2Z'),
};
