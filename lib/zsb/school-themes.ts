// 53 所湖北专升本高校「一校一色」专属主题配色库：
// 主色提取自各校真实校徽并经浅/暗双模式可读性与质感校准；
// 底纹 motif 结合院校学科基因（waves 江汉水脉 / grid 理工精密 / diagonal 师范文理 / dots 医药经管）。

export type SchoolMotif = 'grid' | 'waves' | 'diagonal' | 'dots';

export type SchoolTheme = {
  /** 校徽主品牌色（用于页头渐变、光晕、顶线与强调点缀） */
  primary: string;
  /** 辅助调和色（用于副光晕与双色渐变过渡） */
  secondary: string;
  /** 院校气质背景微纹 */
  motif: SchoolMotif;
  /** 校色中文雅称（用于屏幕阅读/元信息提示） */
  toneName: string;
};

const SCHOOL_THEMES: Record<string, SchoolTheme> = {
  // —— 公办本科院校（17+ 所）——
  sch_zppp7s: { primary: '#255fb0', secondary: '#5a94d6', motif: 'waves', toneName: '汉水青蓝' }, // 汉江师范学院
  sch_1wc02m3: { primary: '#145095', secondary: '#3f83c4', motif: 'diagonal', toneName: '二师靛蓝' }, // 湖北第二师范学院
  sch_at0n4q: { primary: '#39629e', secondary: '#6b94cc', motif: 'grid', toneName: '孝感工蓝' }, // 湖北工程学院
  sch_165bzzr: { primary: '#b93d47', secondary: '#d99a26', motif: 'dots', toneName: '经院朱红' }, // 湖北经济学院
  sch_fcu3os: { primary: '#1b316b', secondary: '#a74d36', motif: 'grid', toneName: '藏蓝盾金' }, // 湖北警官学院
  sch_1r6qpif: { primary: '#1d6fa3', secondary: '#4fa3cc', motif: 'waves', toneName: '温泉碧蓝' }, // 湖北科技学院
  sch_1p3tzyf: { primary: '#a63833', secondary: '#c9705b', motif: 'grid', toneName: '铜都赭红' }, // 湖北理工学院
  sch_1w3v15f: { primary: '#456199', secondary: '#2f8a7a', motif: 'diagonal', toneName: '清江黛蓝' }, // 湖北民族大学
  sch_10emeaa: { primary: '#1f5e99', secondary: '#4e8ec4', motif: 'grid', toneName: '汽院工蓝' }, // 湖北汽车工业学院
  sch_16ovkca: { primary: '#4a3a8c', secondary: '#7766bd', motif: 'diagonal', toneName: '湖师雅紫' }, // 湖北师范大学
  sch_1xh18pj: { primary: '#2e6f56', secondary: '#5ba082', motif: 'diagonal', toneName: '隆中黛绿' }, // 湖北文理学院
  sch_zvg5a4: { primary: '#247d6d', secondary: '#5eb0a0', motif: 'dots', toneName: '杏林碧青' }, // 湖北医药学院
  sch_jsch8q: { primary: '#b54a45', secondary: '#c8835a', motif: 'dots', toneName: '本草丹砂' }, // 湖北中医药大学
  sch_g71le0: { primary: '#1f5382', secondary: '#4d87b8', motif: 'diagonal', toneName: '东坡文蓝' }, // 黄冈师范学院
  sch_gazkhs: { primary: '#1a687a', secondary: '#479bad', motif: 'waves', toneName: '江汉青澜' }, // 江汉大学
  sch_1los8y0: { primary: '#1e5e8f', secondary: '#c2862d', motif: 'grid', toneName: '荆楚青金' }, // 荆楚理工学院
  sch_0dry7q: { primary: '#193d73', secondary: '#3e6db3', motif: 'diagonal', toneName: '纺大藏青' }, // 武汉纺织大学
  sch_jwli6d: { primary: '#2e749e', secondary: '#6ba7c9', motif: 'dots', toneName: '轻工天青' }, // 武汉轻工大学
  sch_8q4ky2: { primary: '#35558f', secondary: '#6588c2', motif: 'dots', toneName: '商院深蓝' }, // 武汉商学院
  sch_09x705: { primary: '#b53a4e', secondary: '#de7854', motif: 'diagonal', toneName: '体院绛红' }, // 武汉体育学院
  sch_1wgnlj2: { primary: '#1e74b5', secondary: '#4caee0', motif: 'waves', toneName: '长江蔚蓝' }, // 长江大学

  // —— 民办本科与独立学院 ——
  sch_93wqg1: { primary: '#356a9c', secondary: '#6da8ca', motif: 'waves', toneName: '汉口晴蓝' }, // 汉口学院
  sch_1gaf7hu: { primary: '#2e5d38', secondary: '#5b8f64', motif: 'diagonal', toneName: '知行松绿' }, // 湖北大学知行学院
  sch_19lmwhw: { primary: '#323a82', secondary: '#636cb8', motif: 'diagonal', toneName: '恩施靛紫' }, // 湖北恩施学院
  sch_1wqmw0b: { primary: '#2472ad', secondary: '#5ba2d6', motif: 'grid', toneName: '新技明蓝' }, // 湖北工程学院新技术学院
  sch_rdfadx: { primary: '#994349', secondary: '#c47278', motif: 'grid', toneName: '工技绛褐' }, // 湖北工业大学工程技术学院
  sch_0w7ac0: { primary: '#9c3018', secondary: '#cf9627', motif: 'dots', toneName: '法商朱金' }, // 湖北经济学院法商学院
  sch_1dfdnbz: { primary: '#1a609e', secondary: '#4f91c9', motif: 'grid', toneName: '科技海蓝' }, // 湖北汽车工业学院科技学院
  sch_1izswz0: { primary: '#2457c5', secondary: '#803464', motif: 'dots', toneName: '商贸钴蓝' }, // 湖北商贸学院
  sch_1cn18l3: { primary: '#3e5791', secondary: '#7189c2', motif: 'diagonal', toneName: '文理青靛' }, // 湖北师范大学文理学院
  sch_13wd7q2: { primary: '#234494', secondary: '#5274c4', motif: 'grid', toneName: '襄阳星蓝' }, // 湖北文理学院理工学院
  sch_e2f3zn: { primary: '#2e7ba8', secondary: '#c94048', motif: 'dots', toneName: '药护青红' }, // 湖北医药学院药护学院
  sch_jxs6ip: { primary: '#c4372f', secondary: '#ca9432', motif: 'waves', toneName: '荆楚炽红' }, // 荆州学院
  sch_1yd5h2v: { primary: '#2a8238', secondary: '#5ab068', motif: 'waves', toneName: '三峡翠绿' }, // 三峡大学科技学院
  sch_1xek3go: { primary: '#206aa8', secondary: '#549cd6', motif: 'diagonal', toneName: '文华晴蓝' }, // 文华学院
  sch_5x5ptq: { primary: '#246aa3', secondary: '#579ad1', motif: 'grid', toneName: '武工科技蓝' }, // 武昌工学院
  sch_1tgdqaa: { primary: '#b34640', secondary: '#d67872', motif: 'grid', toneName: '武理丹红' }, // 武昌理工学院
  sch_12xqbcm: { primary: '#3f5f94', secondary: '#77a4d1', motif: 'diagonal', toneName: '首义雅蓝' }, // 武昌首义学院
  sch_fc6ujc: { primary: '#3f632d', secondary: '#73995e', motif: 'grid', toneName: '城院林绿' }, // 武汉城市学院
  sch_gg24va: { primary: '#1e5c52', secondary: '#4d9185', motif: 'diagonal', toneName: '传媒墨青' }, // 武汉传媒学院
  sch_7ve46u: { primary: '#1f7045', secondary: '#4fa376', motif: 'waves', toneName: '东湖翡翠' }, // 武汉东湖学院
  sch_1qux4ez: { primary: '#3e2d8a', secondary: '#7361bd', motif: 'dots', toneName: '经贸紫靛' }, // 武汉纺织大学外经贸学院
  sch_1ebl4ha: { primary: '#2f65b8', secondary: '#5eb4e0', motif: 'grid', toneName: '邮电天蓝' }, // 武汉工程大学邮电与信息工程学院
  sch_6tpm81: { primary: '#2a7f7b', secondary: '#5db0ac', motif: 'grid', toneName: '工科青绿' }, // 武汉工程科技学院
  sch_8hrqq7: { primary: '#1e7345', secondary: '#4ca674', motif: 'dots', toneName: '工商翠碧' }, // 武汉工商学院
  sch_w2vjv6: { primary: '#2e8569', secondary: '#69b89f', motif: 'grid', toneName: '华夏玉绿' }, // 武汉华夏理工学院
  sch_jvwjtz: { primary: '#3b5996', secondary: '#6d8cc9', motif: 'waves', toneName: '晴川靛蓝' }, // 武汉晴川学院
  sch_24gii9: { primary: '#38769c', secondary: '#78acc9', motif: 'diagonal', toneName: '设工艺术青' }, // 武汉设计工程学院
  sch_muyfwg: { primary: '#1f8a8d', secondary: '#c79a63', motif: 'dots', toneName: '生院青金' }, // 武汉生物工程学院
  sch_16w7b19: { primary: '#9c4352', secondary: '#c97482', motif: 'diagonal', toneName: '体科玫红' }, // 武汉体育学院体育科技学院
  sch_hzy9m5: { primary: '#cc453f', secondary: '#e07d67', motif: 'diagonal', toneName: '文理赤红' }, // 武汉文理学院
  sch_1mivdj4: { primary: '#2e2978', secondary: '#cf4830', motif: 'dots', toneName: '武院紫红' }, // 武汉学院
  sch_0n6v0j: { primary: '#4f5a8f', secondary: '#828ec2', motif: 'waves', toneName: '长文黛紫' }, // 长江大学文理学院
};

const FALLBACK_PUBLIC: SchoolTheme = {
  primary: '#1b457d',
  secondary: '#3a78c2',
  motif: 'grid',
  toneName: '荆楚藏青',
};

const FALLBACK_PRIVATE: SchoolTheme = {
  primary: '#23668a',
  secondary: '#5b9cc2',
  motif: 'diagonal',
  toneName: '江城青蓝',
};

/** 获取指定高校的一校一色定制主题。 */
export function getSchoolTheme(schoolId: string, type?: string | null): SchoolTheme {
  return SCHOOL_THEMES[schoolId] ?? (type === '公办' ? FALLBACK_PUBLIC : FALLBACK_PRIVATE);
}

/** 14 学科门类「一科一色」沉浸主题（与 16 套双色实面专业 SVG 图标色盘 100% 同步）。 */
const MAJOR_CATEGORY_THEMES: Record<string, SchoolTheme> = {
  工学: { primary: '#1c5bd6', secondary: '#3b82f6', motif: 'grid', toneName: '工学钴蓝' },
  理学: { primary: '#2157b8', secondary: '#4f8ef7', motif: 'grid', toneName: '理学天蓝' },
  医学: { primary: '#b83254', secondary: '#e05d7b', motif: 'dots', toneName: '医学玫瑰' },
  管理学: { primary: '#b85c14', secondary: '#e08b36', motif: 'dots', toneName: '管理琥珀' },
  经济学: { primary: '#0e7490', secondary: '#2da3be', motif: 'waves', toneName: '经济海青' },
  教育学: { primary: '#0f7a5c', secondary: '#34ad8a', motif: 'diagonal', toneName: '教育翡翠' },
  文学: { primary: '#494ec0', secondary: '#767be0', motif: 'diagonal', toneName: '文学靛紫' },
  法学: { primary: '#384699', secondary: '#6575c7', motif: 'diagonal', toneName: '法学深靛' },
  艺术学: { primary: '#a8326a', secondary: '#d95d94', motif: 'diagonal', toneName: '艺术洋红' },
  农学: { primary: '#257a44', secondary: '#4ead6f', motif: 'waves', toneName: '农学翠绿' },
  历史学: { primary: '#9c5b1e', secondary: '#c98842', motif: 'diagonal', toneName: '历史赭金' },
  哲学: { primary: '#3c4d69', secondary: '#6a7f9e', motif: 'diagonal', toneName: '哲学墨灰' },
  军事学: { primary: '#2f4b57', secondary: '#5a7d8c', motif: 'grid', toneName: '军事松青' },
  交叉学科: { primary: '#2a5fc4', secondary: '#148f82', motif: 'grid', toneName: '交叉青蓝' },
};

/** 按专业名与学科门类获取「一科一色」沉浸横幅主题。 */
export function getMajorTheme(name?: string | null, category?: string | null): SchoolTheme {
  if (category && MAJOR_CATEGORY_THEMES[category]) return MAJOR_CATEGORY_THEMES[category];
  if (name) {
    if (/(护理|药学|临床|医学|康复|助产|中医|口腔)/.test(name)) return MAJOR_CATEGORY_THEMES.医学;
    if (/(计算机|软件|数据|网络|人工智能|电子|通信|自动化|机械|电气|土木|建筑|工程)/.test(name)) return MAJOR_CATEGORY_THEMES.工学;
    if (/(会计|财务|管理|工商|市场|营销|物流|旅游|电商|人力)/.test(name)) return MAJOR_CATEGORY_THEMES.管理学;
    if (/(经济|金融|国际贸易|投资|财政|税收)/.test(name)) return MAJOR_CATEGORY_THEMES.经济学;
    if (/(教育|体育|学前|小学)/.test(name)) return MAJOR_CATEGORY_THEMES.教育学;
    if (/(设计|美术|音乐|舞蹈|播音|动画|影视|表演|艺术)/.test(name)) return MAJOR_CATEGORY_THEMES.艺术学;
    if (/(法学|知识产权|社会工作)/.test(name)) return MAJOR_CATEGORY_THEMES.法学;
    if (/(汉语言|英语|日语|翻译|新闻|传播|广告)/.test(name)) return MAJOR_CATEGORY_THEMES.文学;
  }
  return MAJOR_CATEGORY_THEMES.工学;
}
