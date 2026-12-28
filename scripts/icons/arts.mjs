import { box, circle, pen } from './renderer.mjs';

const design = pen('violet');
const stage = pen('rose');
const media = pen('indigo');
const frame = box(2, 4, 20, 16);
const film = frame + 'M6 4v16M18 4v16M2 9h4m-4 6h4m12 0h4m-4-6h4';
const note = 'M9 17V6l11-3v12' + circle(6, 17, 3) + circle(17, 15, 3);
const dancer = circle(12, 4, 2) + 'M12 9v5';

export const ARTS_ICONS = {
  '视觉传达设计': design('M2 12Q12-2 22 12 12 26 2 12Z' + circle(12, 12, 3), circle(12, 12, 3)),
  '环境设计': design('M3 20V9l9-6 9 6v11ZM3 20l6-6h6l6 6M9 14V9h6v5', 'M3 20l6-6h6l6 6Z'),
  '环境设计（数字展示设计方向）': design(frame + 'M3 17l5-6 5 5 3-3 5 4' + circle(15, 9, 2), 'M3 17l5-6 5 5 3-3 5 4v3H3Z'),
  '产品设计': design('M3 16 12 2l9 14-9 6ZM3 16l9-4 9 4m-9-4V2', 'M12 2v10l9 4Z'),
  '产品设计(珠宝首饰设计方向)': design(circle(12, 14, 7) + 'M7 4l5-2 5 2-5 6Z', 'M7 4l5-2 5 2-5 6Z'),
  '服装与服饰设计': stage('M8 3q4 6 8 0l6 5-3 4-2-2v11H7V10l-2 2-3-4ZM7 16h10', 'M7 16h10v5H7Z'),
  '数字媒体艺术': media(frame + 'M8 8l11 4-4 2-2 4Z', 'M8 8l11 4-4 2-2 4Z'),
  '动画': media(film + 'M10 9v6l5-3Z', 'M10 9v6l5-3Z'),
  '绘画': design('M8 13 18 3q4-2 3 2L11 16ZM8 13q-4-1-4 4l-2 4q10 0 9-5Z', 'M8 13q-4-1-4 4l-2 4q10 0 9-5Z'),
  '美术学': design('M12 3C-1 3-1 21 11 21q4 0 2-4-1-3 4-2c7 2 6-12-5-12ZM7 11v1m4-5v1m5 0v1', 'M11 21q4 0 2-4-1-3 4-2c-8-4-12 3-6 6Z'),
  '工艺美术': design('M8 3h8m-2 0q0 5 4 7 4 5-1 11H7Q2 15 6 10q4-2 4-7M6 15h12M6 11h12', 'M6 11h12v4H6Z'),
  '音乐学': stage(note, circle(6, 17, 3) + circle(17, 15, 3)),
  '音乐表演': stage('M13 17V3q8 1 7 8l-7-3' + circle(9, 17, 4), circle(9, 17, 4)),
  '音乐教育': stage(box(3, 4, 18, 16) + 'M7 4v10h2V4m6 0v10h2V4m-5 10v6', 'M7 4v10h2V4m6 0v10h2V4Z'),
  '音乐表演/音乐学': stage(note + 'M9 10l11-3', 'M9 6l11-3v4l-11 3Z'),
  '舞蹈学': stage(dancer + 'M3 4q9 10 18 0m-9 10L5 21m7-7 9-2'),
  '舞蹈表演': stage(dancer + 'M2 10q13 2 17-7m-7 11-5 5h12ZM12 19v3', 'M12 14l-5 5h12Z'),
  '舞蹈教育': stage(dancer + 'M2 8l10 1 10 5m-10 0-9 2m9-2 5 7'),
  '播音与主持艺术': media(box(8, 2, 8, 13, 4) + 'M4 11a8 8 0 0 0 16 0m-8 8v3M9 7h2M9 10h2', box(8, 2, 8, 13, 4)),
  '广播电视编导': media('M3 9h18v12H3ZM3 9 2 6l18-4 1 4ZM7 5l3 2m3-3 3 2m-6 7v5l5-2.5Z', 'M3 9 2 6l18-4 1 4Z'),
  '摄影': media('M3 7h4l2-3h6l2 3h4v13H3Z' + circle(12, 13, 4), circle(12, 13, 4)),
  '影视摄影与制作': media(box(2, 9, 13, 11) + 'M15 13l7-3v9l-7-3Z' + circle(5, 6, 3) + circle(12, 6, 3), 'M15 13l7-3v9l-7-3Z'),
  '表演': stage('M4 4q8 3 16 0v7q0 8-8 11-8-3-8-11ZM8 10h1m6 0h1m-7 5q3 3 6 0', 'M4 4q8 3 16 0v4H4Z'),
  '戏剧影视美术设计': stage('M2 21V3h20v18l-5-6 5-12H2l5 12Zm0-6h5m10 0h5M8 21h8', 'M2 21V3l5 12Zm20 0V3l-5 12Z'),
  '戏剧影视导演': media('M3 7h18v6H3ZM5 13l14 8M19 13 5 21M6 7V3m12 4V3', 'M3 7h18v6H3Z'),
  '设计学类（视觉传达设计/环境设计/产品设计）': design('M12 2 2 12l10 10 10-10Z' + circle(12, 12, 4), circle(12, 12, 4)),
  '设计学类（视觉传达设计、环境设计、产品设计）': design('M2 12 8 3l6 9ZM3 16h7v5H3Z' + circle(17, 16, 4), 'M2 12 8 3l6 9Z'),
  '视觉传达设计/环境设计/产品设计': design(box(3, 3, 13, 13) + circle(15, 15, 6), circle(15, 15, 6)),
  '视觉传达设计/环境设计/动画': media(film + circle(12, 12, 3), circle(12, 12, 3)),
  '设计学类（动画/美术学/视觉传达设计/环境设计）': design('M3 8 12 3l9 5v9l-9 5-9-5Zm7 1v7l6-3.5Z', 'M10 9v7l6-3.5Z'),
  '动画/美术学/视觉传达设计/环境设计': design(frame + 'M3 6l7 6-7 6m10-9 6 3-6 3Z', 'M13 9l6 3-6 3Z'),
};
