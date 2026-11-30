// 领域双语词典与结构化文本翻译器：
// 覆盖 53 所湖北招生高校、203 个本科专业、19 个高职大类、高频专科与专业课、制度节点与控线模板。

import type { Locale } from './ui-settings';

/** 全部 53 所湖北普通专升本招生高校（含历史停招及升格职本）官方英文名。 */
export const SCHOOL_NAME_EN: Record<string, string> = {
  汉江师范学院: 'Hanjiang Normal University',
  汉口学院: 'Hankou University',
  湖北大学知行学院: 'Zhixing College of Hubei University',
  湖北第二师范学院: 'Hubei University of Education',
  湖北恩施学院: 'Hubei Enshi College',
  湖北工程学院: 'Hubei Engineering University',
  湖北工程学院新技术学院: 'College of Technology, Hubei Engineering Univ.',
  湖北工业大学工程技术学院: 'College of Engineering & Technology, HBUT',
  湖北经济学院: 'Hubei University of Economics',
  湖北经济学院法商学院: 'College of Law & Business, HBUE',
  湖北警官学院: 'Hubei University of Police',
  湖北科技学院: 'Hubei University of Science and Technology',
  湖北理工学院: 'Hubei Polytechnic University',
  湖北民族大学: 'Hubei Minzu University',
  湖北汽车工业学院: 'Hubei University of Automotive Technology',
  湖北汽车工业学院科技学院: 'College of Science & Technology, HUAT',
  湖北商贸学院: 'Hubei Business College',
  湖北师范大学: 'Hubei Normal University',
  湖北师范大学文理学院: 'College of Arts & Science, HBNU',
  湖北文理学院: 'Hubei University of Arts and Science',
  湖北文理学院理工学院: 'College of Science & Engineering, HBUAS',
  湖北医药学院: 'Hubei University of Medicine',
  湖北医药学院药护学院: 'College of Pharmacy & Nursing, HUM',
  湖北中医药大学: 'Hubei University of Chinese Medicine',
  黄冈师范学院: 'Huanggang Normal University',
  江汉大学: 'Jianghan University',
  荆楚理工学院: 'Jingchu University of Technology',
  荆州学院: 'Jingzhou University',
  三峡大学科技学院: 'College of Science & Technology, CTGU',
  文华学院: 'Wenhua College',
  武昌工学院: 'Wuchang Institute of Technology',
  武昌理工学院: 'Wuchang University of Technology',
  武昌首义学院: 'Wuchang Shouyi University',
  武汉城市学院: 'Wuhan City College',
  武汉传媒学院: 'Wuhan University of Communication',
  武汉东湖学院: 'Wuhan Donghu University',
  武汉纺织大学: 'Wuhan Textile University',
  武汉纺织大学外经贸学院: 'College of International Business, WTU',
  武汉工程大学邮电与信息工程学院: 'College of Post & Telecom, WIT',
  武汉工程科技学院: 'Wuhan University of Engineering Science',
  武汉工商学院: 'Wuhan Technology and Business University',
  武汉华夏理工学院: 'Wuhan Huaxia Institute of Technology',
  武汉轻工大学: 'Wuhan Polytechnic University',
  武汉晴川学院: 'Wuhan Qingchuan University',
  武汉商学院: 'Wuhan Business University',
  武汉设计工程学院: 'Wuhan Institute of Design and Sciences',
  武汉生物工程学院: 'Wuhan Bioengineering Institute',
  武汉体育学院: 'Wuhan Sports University',
  武汉体育学院体育科技学院: 'College of Sports Science & Tech, WSU',
  武汉文理学院: 'Wuhan College of Arts and Science',
  武汉学院: 'Wuhan College',
  长江大学: 'Yangtze University',
  长江大学文理学院: 'College of Arts & Sciences, Yangtze Univ.',
  // 变迁日志中出现的升格职业本科及历史校名
  黄冈职业技术大学: 'Huanggang Polytechnic University',
  襄阳职业技术大学: 'Xiangyang Polytechnic University',
  武汉职业技术大学: 'Wuhan Polytechnic University (Vocational)',
  黄冈职业技术学院: 'Huanggang Polytechnic College',
  襄阳职业技术学院: 'Xiangyang Polytechnic College',
  武汉职业技术学院: 'Wuhan Polytechnic',
  湖北民族大学科技学院: 'Science & Tech College of Hubei Minzu Univ.',
  长江大学工程技术学院: 'College of Engineering & Tech, Yangtze Univ.',
  华中科技大学武昌分校: 'Wuchang Branch of HUST',
  华中科技大学文华学院: 'Wenhua College of HUST',
  中南财经政法大学武汉学院: 'Wuhan College of ZUEL',
  江汉大学文理学院: 'College of Arts & Science, Jianghan Univ.',
  武汉科技大学城市学院: 'City College of WUST',
  华中师范大学武汉传媒学院: 'Wuhan Media College of CCNU',
  武汉理工大学华夏学院: 'Huaxia College of WUT',
  中国地质大学江城学院: 'Jiangcheng College of CUG',
  武汉大学珞珈学院: 'Luojia College of Wuhan Univ.',
  武汉大学东湖分校: 'Donghu Branch of Wuhan Univ.',
  华中农业大学楚天学院: 'Chutian College of HZAU',
  中南民族大学工商学院: 'Business College of SCMZU',
  武汉工业学院工商学院: 'Business College of WPI',
  湖北工业大学商贸学院: 'Business College of HBUT',
  郧阳师范高等专科学校: 'Yunyang Teachers College',
  湖北民族学院: 'Hubei University for Nationalities',
};

/** 全部 203 个本科专业标准英文名（按教育部本科专业目录标准译法）。 */
export const MAJOR_NAME_EN: Record<string, string> = {
  学前教育: 'Preschool Education',
  机械设计制造及其自动化: 'Mechanical Design, Manufacturing & Automation',
  电气工程及其自动化: 'Electrical Engineering & Automation',
  电子信息工程: 'Electronic Information Engineering',
  计算机科学与技术: 'Computer Science & Technology',
  石油工程: 'Petroleum Engineering',
  食品科学与工程: 'Food Science & Engineering',
  食品质量与安全: 'Food Quality & Safety',
  生物工程: 'Bioengineering',
  临床医学: 'Clinical Medicine',
  中西医临床医学: 'Integrated Chinese & Western Clinical Medicine',
  医学影像技术: 'Medical Imaging Technology',
  护理学: 'Nursing',
  工程管理: 'Engineering Management',
  英语: 'English',
  广告学: 'Advertising',
  园艺: 'Horticulture',
  工商管理: 'Business Administration',
  金融学: 'Finance',
  国际经济与贸易: 'International Economics & Trade',
  市场营销: 'Marketing',
  会计学: 'Accounting',
  财务管理: 'Financial Management',
  电子商务: 'E-Commerce',
  动画: 'Animation',
  视觉传达设计: 'Visual Communication Design',
  环境设计: 'Environmental Design',
  服装与服饰设计: 'Fashion & Apparel Design',
  中医学: 'Traditional Chinese Medicine',
  针灸推拿学: 'Acupuncture & Tuina',
  药学: 'Pharmacy',
  中药学: 'Chinese Materia Medica',
  医学检验技术: 'Medical Laboratory Technology',
  通信工程: 'Communication Engineering',
  自动化: 'Automation',
  康复治疗学: 'Rehabilitation Therapy',
  旅游管理: 'Tourism Management',
  '设计学类（视觉传达设计/环境设计/产品设计）': 'Design (Visual Comm. / Env. / Product)',
  汉语言文学: 'Chinese Language & Literature',
  应用化学: 'Applied Chemistry',
  音乐学: 'Musicology',
  材料成型及控制工程: 'Material Forming & Control Engineering',
  产品设计: 'Product Design',
  城乡规划: 'Urban & Rural Planning',
  公共事业管理: 'Public Utilities Management',
  酒店管理: 'Hospitality Management',
  体育教育: 'Physical Education',
  电子信息科学与技术: 'Electronic Information Science & Technology',
  化学工程与工艺: 'Chemical Engineering & Technology',
  工程造价: 'Engineering Cost',
  经济学: 'Economics',
  小学教育: 'Primary Education',
  土木工程: 'Civil Engineering',
  建筑学: 'Architecture',
  口腔医学: 'Stomatology',
  数学与应用数学: 'Mathematics & Applied Mathematics',
  商务英语: 'Business English',
  环境工程: 'Environmental Engineering',
  '国际经济与贸易/市场营销': 'Int’l Economics & Trade / Marketing',
  新闻学: 'Journalism',
  生物科学: 'Biological Sciences',
  '音乐表演/音乐学': 'Music Performance / Musicology',
  '视觉传达设计/环境设计/动画': 'Visual Comm. / Environmental Design / Animation',
  印刷工程: 'Printing Engineering',
  植物科学与技术: 'Plant Science & Technology',
  建筑环境与能源应用工程: 'Building Environment & Energy Engineering',
  烹饪与营养教育: 'Culinary & Nutrition Education',
  体育经济与管理: 'Sports Economics & Management',
  社会体育指导与管理: 'Social Sports Guidance & Management',
  生物技术: 'Biotechnology',
  汽车服务工程: 'Automotive Service Engineering',
  制药工程: 'Pharmaceutical Engineering',
  园林: 'Landscape Gardening',
  软件工程: 'Software Engineering',
  财务会计教育: 'Financial Accounting Education',
  法学: 'Law',
  物流管理: 'Logistics Management',
  人力资源管理: 'Human Resource Management',
  测绘工程: 'Surveying & Mapping Engineering',
  机械电子工程: 'Mechatronic Engineering',
  舞蹈学: 'Dance Studies',
  播音与主持艺术: 'Broadcasting & Hosting Art',
  '设计学类（视觉传达设计、环境设计、产品设计）': 'Design (Visual Comm., Env. & Product)',
  工业工程: 'Industrial Engineering',
  生物医学工程: 'Biomedical Engineering',
  无机非金属材料工程: 'Inorganic Non-Metallic Materials Engineering',
  过程装备与控制工程: 'Process Equipment & Control Engineering',
  休闲体育: 'Leisure Sports',
  国际商务: 'International Business',
  信息管理与信息系统: 'Information Management & Info Systems',
  经济与金融: 'Economics & Finance',
  汉语国际教育: 'Teaching Chinese to Speakers of Other Languages',
  宝石及材料工艺学: 'Gemmology & Material Technology',
  勘查技术与工程: 'Prospecting Technology & Engineering',
  行政管理: 'Public Administration',
  广播电视学: 'Radio & Television Journalism',
  网络与新媒体: 'Network & New Media',
  文化产业管理: 'Cultural Industry Management',
  广播电视编导: 'Radio & Television Directing',
  地质学: 'Geology',
  数字媒体艺术: 'Digital Media Art',
  教育学: 'Education',
  日语: 'Japanese',
  摄影: 'Photography',
  数字媒体技术: 'Digital Media Technology',
  给排水科学与工程: 'Water Supply & Drainage Science & Engineering',
  秘书学: 'Secretarial Studies',
  '机电技术教育/电子信息科学与技术': 'Mechatronics Ed. / Electronic Info Sci. & Tech',
  '设计学类（动画/美术学/视觉传达设计/环境设计）': 'Design (Animation / Fine Arts / Visual / Env.)',
  '土木工程（岩土方向）': 'Civil Engineering (Geotechnical)',
  '汽车服务工程（赛车工程方向）': 'Automotive Service Engineering (Motorsport)',
  '临床医学（全科医学方向)': 'Clinical Medicine (General Practice)',
  '视觉传达设计/环境设计/产品设计': 'Visual Comm. / Environmental / Product Design',
  旅游管理与服务教育: 'Tourism Management & Service Education',
  '法学(知识产权方向)': 'Law (Intellectual Property)',
  材料科学与工程: 'Materials Science & Engineering',
  风景园林: 'Landscape Architecture',
  '动画/美术学/视觉传达设计/环境设计': 'Animation / Fine Arts / Visual / Env. Design',
  历史学: 'History',
  绘画: 'Painting',
  '计算机科学与技术(移动互联网信息与技术方向)': 'Computer Science & Tech (Mobile Internet)',
  '产品设计(珠宝首饰设计方向)': 'Product Design (Jewelry Design)',
  表演: 'Performing Arts',
  社会工作: 'Social Work',
  法语: 'French',
  财政学: 'Public Finance',
  物联网工程: 'Internet of Things Engineering',
  纺织工程: 'Textile Engineering',
  地理信息科学: 'Geographic Information Science',
  翻译: 'Translation & Interpreting',
  林学: 'Forestry',
  测控技术与仪器: 'Measurement, Control Tech & Instruments',
  金属材料工程: 'Metallic Materials Engineering',
  焊接技术与工程: 'Welding Technology & Engineering',
  预防医学: 'Preventive Medicine',
  信息安全: 'Information Security',
  教育技术学: 'Educational Technology',
  网络工程: 'Network Engineering',
  车辆工程: 'Vehicle Engineering',
  金融数学: 'Financial Mathematics',
  应用物理学: 'Applied Physics',
  审计学: 'Auditing',
  电子与计算机工程: 'Electronic & Computer Engineering',
  生物制药: 'Biopharmaceuticals',
  智能科学与技术: 'Intelligence Science & Technology',
  工艺美术: 'Arts & Crafts',
  投资学: 'Investment',
  机械工程: 'Mechanical Engineering',
  经济统计学: 'Economic Statistics',
  影视摄影与制作: 'Film & TV Cinematography & Production',
  会展经济与管理: 'Exhibition Economics & Management',
  水利水电工程: 'Water Conservancy & Hydropower Engineering',
  运动康复: 'Sports Rehabilitation',
  舞蹈表演: 'Dance Performance',
  美术学: 'Fine Arts',
  编辑出版学: 'Editing & Publishing',
  人文地理与城乡规划: 'Human Geography & Urban-Rural Planning',
  高分子材料与工程: 'Polymer Materials & Engineering',
  商务经济学: 'Business Economics',
  税收学: 'Taxation',
  地理科学: 'Geography Science',
  音乐表演: 'Music Performance',
  零售业管理: 'Retail Management',
  机器人工程: 'Robotics Engineering',
  化学: 'Chemistry',
  工业设计: 'Industrial Design',
  眼视光学: 'Optometry',
  '软件工程（中软卓越工程师班）': 'Software Engineering (Chinasoft Excellence Track)',
  传播学: 'Communication Studies',
  互联网金融: 'Internet Finance',
  材料物理: 'Materials Physics',
  光电信息科学与工程: 'Optoelectronic Information Science & Engineering',
  新能源汽车工程: 'New Energy Vehicle Engineering',
  数据科学与大数据技术: 'Data Science & Big Data Technology',
  大数据管理与应用: 'Big Data Management & Application',
  '烹饪与营养教育（楚菜）': 'Culinary & Nutrition Education (Chu Cuisine)',
  安全工程: 'Safety Engineering',
  助产学: 'Midwifery',
  口腔医学技术: 'Dental Technology',
  酿酒工程: 'Brewing Engineering',
  人工智能: 'Artificial Intelligence',
  跨境电子商务: 'Cross-Border E-Commerce',
  '市场营销（创业管理）': 'Marketing (Venture Management)',
  '环境设计（数字展示设计方向）': 'Environmental Design (Digital Exhibition)',
  金融工程: 'Financial Engineering',
  建筑电气与智能化: 'Building Electricity & Intelligence',
  智能制造工程: 'Intelligent Manufacturing Engineering',
  戏剧影视美术设计: 'Stage & Screen Art Design',
  健康服务与管理: 'Health Services & Management',
  '工商管理（创业管理）': 'Business Administration (Venture Management)',
  飞行器制造工程: 'Aircraft Manufacturing Engineering',
  智能建造: 'Intelligent Construction',
  应用心理学: 'Applied Psychology',
  数据计算及应用: 'Data Computing & Application',
  艺术教育: 'Art Education',
  舞蹈教育: 'Dance Education',
  飞行器设计与工程: 'Aircraft Design & Engineering',
  创业管理: 'Entrepreneurship Management',
  音乐教育: 'Music Education',
  戏剧影视导演: 'Drama, Film & TV Directing',
  智能车辆工程: 'Intelligent Vehicle Engineering',
  养老服务管理: 'Elderly Care Service Management',
  知识产权: 'Intellectual Property',
};

/** 教育部 2021 高职（专科）19 个专业大类。 */
export const VOC_CATEGORY_EN: Record<string, string> = {
  农林牧渔大类: 'Agriculture, Forestry & Fisheries',
  资源环境与安全大类: 'Resources, Environment & Safety',
  能源动力与材料大类: 'Energy, Power & Materials',
  土木建筑大类: 'Civil Engineering & Architecture',
  水利大类: 'Water Conservancy',
  装备制造大类: 'Equipment Manufacturing',
  生物与化工大类: 'Biology & Chemical Engineering',
  轻工纺织大类: 'Light Industry & Textiles',
  食品药品与粮食大类: 'Food, Drugs & Grain',
  交通运输大类: 'Transportation',
  电子与信息大类: 'Electronics & Information',
  医药卫生大类: 'Medicine & Health',
  财经商贸大类: 'Finance, Economics & Trade',
  旅游大类: 'Tourism',
  文化艺术大类: 'Culture & Arts',
  新闻传播大类: 'Journalism & Communication',
  教育与体育大类: 'Education & Sports',
  公安与司法大类: 'Public Security & Justice',
  公共管理与服务大类: 'Public Management & Services',
};

/** 常用高职专科专业与专业类英文名。 */
export const JUNIOR_MAJOR_EN: Record<string, string> = {
  护理: 'Nursing',
  护理类: 'Nursing',
  临床医学类: 'Clinical Medicine',
  药学类: 'Pharmacy',
  医学技术类: 'Medical Technology',
  康复治疗类: 'Rehabilitation Therapy',
  计算机类: 'Computer Science',
  电子信息类: 'Electronic Information',
  通信类: 'Communications',
  计算机应用技术: 'Computer Application Technology',
  计算机网络技术: 'Computer Network Technology',
  软件技术: 'Software Technology',
  大数据技术: 'Big Data Technology',
  人工智能技术应用: 'AI Technology Application',
  信息安全技术应用: 'Information Security Technology',
  学前教育: 'Preschool Education',
  小学教育: 'Primary Education',
  教育类: 'Education',
  大数据与会计: 'Big Data & Accounting',
  大数据与财务管理: 'Big Data & Financial Management',
  会计: 'Accounting',
  财务会计类: 'Finance & Accounting',
  工商管理类: 'Business Administration',
  电子商务: 'E-Commerce',
  电子商务类: 'E-Commerce',
  市场营销: 'Marketing',
  现代物流管理: 'Modern Logistics Management',
  机电一体化技术: 'Mechatronics Technology',
  电气自动化技术: 'Electrical Automation Technology',
  机械制造及自动化: 'Mechanical Manufacturing & Automation',
  新能源汽车技术: 'New Energy Vehicle Technology',
  建筑工程技术: 'Architectural Engineering Technology',
  工程造价: 'Engineering Cost',
  土建施工类: 'Civil Construction',
  视觉传达设计: 'Visual Communication Design',
  数字媒体技术: 'Digital Media Technology',
  数字媒体艺术设计: 'Digital Media Art Design',
  动漫制作技术: 'Animation Production Technology',
  商务英语: 'Business English',
  应用英语: 'Applied English',
  酒店管理与数字化运营: 'Hospitality & Digital Operations',
  旅游管理: 'Tourism Management',
  助产: 'Midwifery',
  药学: 'Pharmacy',
  医学检验技术: 'Medical Laboratory Technology',
  医学影像技术: 'Medical Imaging Technology',
  康复治疗技术: 'Rehabilitation Therapy Technology',
  口腔医学: 'Stomatology',
};

/** 高频专升本考试专业课标准英文名。 */
export const COURSE_NAME_EN: Record<string, string> = {
  大学英语: 'College English',
  英语: 'English',
  高等数学: 'Advanced Mathematics',
  高数: 'Advanced Mathematics',
  线性代数: 'Linear Algebra',
  概率论与数理统计: 'Probability & Statistics',
  大学语文: 'College Chinese',
  现代汉语: 'Modern Chinese',
  古代汉语: 'Classical Chinese',
  文学概论: 'Introduction to Literature',
  中国现代文学: 'Modern Chinese Literature',
  管理学: 'Management',
  管理学原理: 'Principles of Management',
  管理学基础: 'Fundamentals of Management',
  管理学概论: 'Introduction to Management',
  工程经济学: 'Engineering Economics',
  经济学: 'Economics',
  经济学基础: 'Fundamentals of Economics',
  西方经济学: 'Western Economics',
  微观经济学: 'Microeconomics',
  宏观经济学: 'Macroeconomics',
  会计学: 'Accounting',
  会计学原理: 'Principles of Accounting',
  会计基础: 'Fundamentals of Accounting',
  基础会计: 'Basic Accounting',
  会计学基础: 'Fundamentals of Accounting',
  财务管理: 'Financial Management',
  中级财务会计: 'Intermediate Financial Accounting',
  国际贸易学: 'International Trade',
  国际贸易概论: 'Introduction to International Trade',
  国际贸易实务: 'International Trade Practice',
  市场营销学: 'Marketing',
  电子商务概论: 'Introduction to E-Commerce',
  旅游学概论: 'Introduction to Tourism',
  新闻学概论: 'Introduction to Journalism',
  传播学概论: 'Introduction to Communication',
  法理学: 'Jurisprudence',
  民法学: 'Civil Law',
  刑法学: 'Criminal Law',
  宪法学: 'Constitutional Law',
  C语言程序设计: 'C Programming',
  C程序设计: 'C Programming',
  高级语言程序设计: 'High-Level Programming',
  程序设计基础: 'Programming Fundamentals',
  数据结构: 'Data Structures',
  计算机基础: 'Computer Fundamentals',
  计算机应用基础: 'Computer Application Fundamentals',
  计算机应用技能: 'Computer Application Skills',
  计算机与人工智能应用基础: 'Computing & AI Fundamentals',
  计算机网络: 'Computer Networks',
  操作系统: 'Operating Systems',
  数据库原理: 'Database Principles',
  Java程序设计: 'Java Programming',
  Python程序设计: 'Python Programming',
  电路: 'Electric Circuits',
  电路理论: 'Circuit Theory',
  电路分析: 'Circuit Analysis',
  电路分析基础: 'Fundamentals of Circuit Analysis',
  电路原理: 'Circuit Principles',
  电工电子技术: 'Electrical & Electronic Technology',
  模拟电子技术: 'Analog Electronics',
  数字电子技术: 'Digital Electronics',
  机械设计基础: 'Fundamentals of Mechanical Design',
  机械基础: 'Mechanical Fundamentals',
  机械制图: 'Mechanical Drawing',
  工程力学: 'Engineering Mechanics',
  材料力学: 'Mechanics of Materials',
  理论力学: 'Theoretical Mechanics',
  工程测量: 'Engineering Surveying',
  建筑材料: 'Building Materials',
  土木工程材料: 'Civil Engineering Materials',
  房屋建筑学: 'Building Architecture',
  工程项目管理: 'Engineering Project Management',
  工程造价管理: 'Engineering Cost Management',
  工程制图: 'Engineering Drawing',
  普通化学: 'General Chemistry',
  有机化学: 'Organic Chemistry',
  无机化学: 'Inorganic Chemistry',
  分析化学: 'Analytical Chemistry',
  化工原理: 'Principles of Chemical Engineering',
  微生物学: 'Microbiology',
  食品微生物学: 'Food Microbiology',
  生物化学: 'Biochemistry',
  基础护理学: 'Fundamentals of Nursing',
  人体解剖学: 'Human Anatomy',
  正常人体解剖学: 'Normal Human Anatomy',
  生理学: 'Physiology',
  病理学: 'Pathology',
  药理学: 'Pharmacology',
  诊断学: 'Diagnostics',
  内科学: 'Internal Medicine',
  外科学: 'Surgery',
  中医基础理论: 'Basic Theory of TCM',
  康复功能评定学: 'Rehabilitation Assessment',
  运动生理学: 'Exercise Physiology',
  运动解剖学: 'Sports Anatomy',
  运动技能: 'Athletic Skills',
  学校体育学: 'School Physical Education',
  教育学: 'Pedagogy',
  教育学原理: 'Principles of Education',
  心理学: 'Psychology',
  基础心理学: 'General Psychology',
  教育心理学: 'Educational Psychology',
  学前教育学: 'Preschool Pedagogy',
  学前儿童发展心理学: 'Early Childhood Development Psychology',
  综合英语: 'Comprehensive English',
  基础英语: 'Basic English',
  英语写作: 'English Writing',
  翻译基础: 'Translation Fundamentals',
  素描: 'Sketching',
  设计素描: 'Design Sketching',
  素描肖像: 'Portrait Sketching',
  色彩: 'Color Study',
  设计概论: 'Introduction to Design',
  艺术概论: 'Introduction to Art',
  设计基础: 'Design Fundamentals',
  乐理: 'Music Theory',
  基本乐理: 'Basic Music Theory',
  专业综合: 'Comprehensive Major Exam',
  数据科学导论: 'Introduction to Data Science',
  建筑基础综合: 'Architecture & Civil Comprehensive',
  计算机程序设计基础综合: 'Programming & Data Structures Comprehensive',
  程序设计基础综合: 'Programming & Data Structures Comprehensive',
  机械设计基础综合: 'Mechanics & Mechanical Design Comprehensive',
};

export const AUTHORITY_EN: Record<string, string> = {
  湖北省: 'Hubei Provincial Government',
  湖北省教育厅: 'Hubei Dept. of Education',
};

export const TRANSITION_EVENT_EN: Record<string, string> = {
  停招: 'Paused',
  升格: 'Upgraded',
  转设: 'Converted',
  新增招生: 'Added',
  更名: 'Renamed',
};

export const POLICY_NODES_EN: Record<number, { direction: string; title: string; detail: string }> = {
  2020: {
    direction: 'Eased',
    title: 'First Unified English Exam & Major Expansion',
    detail: 'Total quota jumped to 35,590 (2.9× of 2019), introducing province-wide unified English, clearing rounds, and Special Plan seats.',
  },
  2021: {
    direction: 'Eased',
    title: 'Peak of 53 Participating Universities',
    detail: 'Total quota rose to 41,370, with public regular seats hitting a historical peak of 16,034 (42.0% share).',
  },
  2022: {
    direction: 'Adjusted',
    title: 'Veterans Exempt from Written Tests; Ratio Trough',
    detail: 'Wuhan Sports Univ. exited; applicants surged to 97.5k and overall quota/applicant ratio hit a trough of 45.2%.',
  },
  2023: {
    direction: 'Tightened',
    title: 'Record 98.2k Applicants',
    detail: 'Wuhan Textile Univ. & Wuhan Polytechnic Univ. stopped recruiting; Special Plan expanded to poverty-monitoring households.',
  },
  2024: {
    direction: 'Tightened',
    title: 'No Multiple-Choice / True-False Questions',
    detail: 'All subjects removed MCQ/T-F items; Skills Competition exemption track and CHSI enrollment checks introduced; HUAT Sci-Tech exited.',
  },
  2025: {
    direction: 'Tightened',
    title: 'Public Seats Shrink; Standalone Skills Quota',
    detail: 'Public regular seats dropped to 10,043; 550 Skills Competition exemption seats were ring-fenced with no reallocation.',
  },
  2026: {
    direction: 'Tightened',
    title: 'First Dual 30% Single-Subject Cutoff Floors',
    detail: 'English ≥ 30 pts and major exam ≥ 30% of full score required; Hubei Univ. of Police exited (48 schools left); clearing seats surged to 4,925.',
  },
};

export const POLICY_2026_EN = {
  eligibility:
    '1. Regular Candidates: Full-time 2026 graduating associate-degree students at Hubei colleges who graduate on time (previous graduates cannot apply as Regular).\n2. Special Plan: Regular candidates verified from registered low-income or poverty-monitoring households.\n3. Retired Military Veterans: Enlisted in Hubei, honorably discharged without disciplinary records, completing associate study; may take the exam once.\n4. Skills Competition Exemption: WorldSkills competitors, National Vocational Skills winners (Excellence+), National/World Vocational College Skills 3rd Prize/Bronze+, or Hubei Provincial 1st Prize winners. Each candidate may pick one track and sit the exam once only; diploma must be obtained by Jul 31, 2026.',
  categories:
    'Four separate tracks & quotas: Regular, Special Plan, Retired Veterans, and Skills Competition Exemption. Unfilled Special Plan seats may be reallocated to Regular candidates; Veterans and Skills quotas are ring-fenced and cannot be transferred to other tracks.',
  review:
    'Registration runs on the provincial portal (zsb.e21.cn). Candidates print the application form and submit verification documents to their target university. Approved choices cannot be modified; candidates whose initial review fails have one correction window (Mar 18, 2026).',
  exams:
    'Public English (100 pts, provincial unified) + 1–2 major courses (school-set). Since 2024, no multiple-choice or true/false questions are allowed on either English or major papers.',
  admission:
    'Starting in 2026, universities publish single-subject minimum floors before admission (provincial baseline: English ≥ 30 pts and major exam ≥ 30% of full score; schools may set higher thresholds). Special Plan candidates are admitted first (unmatched applicants automatically roll into Regular competition). Unfilled first-round Regular seats enter a unified clearing round ranked primarily by English score. Admitted lists are posted publicly for 7 days.',
  feesAndStudy:
    'Full-time undergraduate study lasts 2–3 years (no major/school transfers after enrollment). Tuition matches regular undergraduates at the host university (~¥4,000–6,000/yr for public; ~¥15,000–28,000/yr for private). Exam fees: ¥30 for English + ¥50 per major subject (¥80 for 1 major exam, ¥130 for 2; ¥50 for Veterans), non-refundable.',
};

/** 翻译高校名（英文模式走标准校名表）。 */
export function trSchoolName(name: string | null | undefined, locale: Locale): string {
  if (!name) return '';
  if (locale === 'zh') return name;
  return SCHOOL_NAME_EN[name] ?? name;
}

/** 翻译院校变迁中带「（原XXX）」旧称的高校标题。 */
export function trRawSchoolName(raw: string | null | undefined, locale: Locale): string {
  if (!raw) return '';
  if (locale === 'zh') return raw;
  const m = raw.match(/^(.+?)[（(]原(.+?)[）)]$/);
  if (m) {
    const cur = SCHOOL_NAME_EN[m[1].trim()] ?? m[1].trim();
    const prev = SCHOOL_NAME_EN[m[2].trim()] ?? m[2].trim();
    return `${cur} (formerly ${prev})`;
  }
  return SCHOOL_NAME_EN[raw] ?? raw;
}

/** 翻译本科专业名（英文模式优先精确匹配，其次处理「/」分隔与括号方向）。 */
export function trMajorName(name: string | null | undefined, locale: Locale): string {
  if (!name) return '';
  if (locale === 'zh') return name;
  if (MAJOR_NAME_EN[name]) return MAJOR_NAME_EN[name];
  if (name.includes('/')) {
    return name
      .split('/')
      .map((p) => MAJOR_NAME_EN[p.trim()] ?? p.trim())
      .join(' / ');
  }
  return name;
}

/** 翻译高职 19 大类名称。 */
export function trVocCategory(name: string | null | undefined, locale: Locale): string {
  if (!name) return '';
  if (locale === 'zh') return name;
  return VOC_CATEGORY_EN[name] ?? name;
}

/** 翻译常用专科专业或专业类名。 */
export function trJuniorMajorName(name: string | null | undefined, locale: Locale): string {
  if (!name) return '';
  if (locale === 'zh') return name;
  return JUNIOR_MAJOR_EN[name] ?? MAJOR_NAME_EN[name] ?? VOC_CATEGORY_EN[name] ?? name;
}

/** 翻译考试专业课名称（支持罗马数字尾缀与括号内子科目拆分）。 */
export function trCourseName(name: string | null | undefined, locale: Locale): string {
  if (!name) return '';
  if (locale === 'zh') return name;
  const trimmed = name.trim();
  if (COURSE_NAME_EN[trimmed]) return COURSE_NAME_EN[trimmed];

  // 处理尾缀 I / II /（一）/（二）
  const suffixMatch = trimmed.match(/^(.+?)(?:\s*(I{1,3}|IV)|[（(]([一二三1-3])[）)])$/);
  if (suffixMatch) {
    const base = COURSE_NAME_EN[suffixMatch[1].trim()];
    if (base) {
      const romanMap: Record<string, string> = { 一: 'I', 二: 'II', 三: 'III', '1': 'I', '2': 'II', '3': 'III' };
      const tag = suffixMatch[2] ?? romanMap[suffixMatch[3]] ?? suffixMatch[3];
      return `${base} ${tag}`;
    }
  }

  // 处理「基础综合（科目A、科目B）」
  const parenMatch = trimmed.match(/^(.+?)[（(](.+?)[）)]$/);
  if (parenMatch) {
    const head = COURSE_NAME_EN[parenMatch[1].trim()];
    if (head) {
      const inner = parenMatch[2]
        .split(/[、，,+]/)
        .map((s) => COURSE_NAME_EN[s.trim()] ?? s.trim())
        .join(', ');
      return `${head} (${inner})`;
    }
  }

  return trimmed;
}

export function trAuthority(authority: string | null | undefined, locale: Locale): string {
  if (!authority) return '—';
  if (locale === 'zh') return authority;
  return AUTHORITY_EN[authority] ?? authority;
}

export function trTransitionEvent(event: string | null | undefined, locale: Locale): string {
  if (!event) return '';
  if (locale === 'zh') return event;
  return TRANSITION_EVENT_EN[event] ?? event;
}

export function trSourceType(sourceType: string | null | undefined, locale: Locale): string {
  if (!sourceType) return locale === 'en' ? 'Public charter' : '公开简章';
  if (locale === 'zh') return sourceType;
  const map: Record<string, string> = {
    公开简章: 'Public charter',
    官方简章: 'Official charter',
    省教育厅: 'Provincial notice',
    高校官网: 'University official site',
    第三方汇总: '3rd-party aggregation',
  };
  return map[sourceType] ?? sourceType;
}

/** 翻译卷面总分文本，如「200—300分」→「200–300 pts」。 */
export function trTotalScoreText(text: string | null | undefined, locale: Locale): string {
  if (!text) return '—';
  if (locale === 'zh') return text;
  return text
    .replace(/—/g, '–')
    .replace(/分/g, ' pts')
    .replace(/未公布|未标注/g, 'N/A');
}

/** 翻译 2026 单科最低控制线常见模板文本。 */
export function trSingleCourseLine(text: string | null | undefined, locale: Locale): string {
  if (!text) return '—';
  if (locale === 'zh') return text;
  return text
    .replace(/未标注|未公布/g, 'N/A')
    .replace(/（各专业详见明细）/g, ' (varies by major)')
    .replace(/（按卷面分值划定）/g, ' (30% of full score)')
    .replace(/（按各专业科目划定）/g, ' (by major subject)')
    .replace(/（[^）]*按[^）]*30%[^）]*）/g, ' (30% floor)')
    .replace(/[，,]\s*满分(?:为)?省控30%规则推导/g, ', inferred from 30% rule')
    .replace(/[，,]\s*普通\/专项同线/g, ', same for Regular & Special')
    .replace(/（各(\d+)分卷）/g, ' ($1 pts each)')
    .replace(/（(\d+)分卷([^）]*)）/g, ' ($1-pt paper$2)')
    .replace(/中医基础理论/g, 'Basic Theory of TCM ')
    .replace(/英语/g, 'English ')
    .replace(/专业课/g, 'Major ')
    .replace(/综合考查/g, 'Comprehensive test ')
    .replace(/单科/g, 'Single subject ')
    .replace(/卷面分值的?/g, '')
    .replace(/各\s*≥/g, 'each ≥ ')
    .replace(/不低于/g, '≥ ')
    .replace(/≥\s*/g, '≥ ')
    .replace(/—/g, '–')
    .replace(/，/g, ', ')
    .replace(/；/g, '; ')
    .replace(/（/g, ' (')
    .replace(/）/g, ')')
    .replace(/分/g, ' pts')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** 翻译院校学费说明通用模板。 */
export function trTuitionText(text: string | null | undefined, locale: Locale): string {
  if (!text) return '';
  if (locale === 'zh') return text;
  if (/公办普通专业|4000|5850/.test(text)) {
    return 'Same as full-time regular undergraduates (~¥4,000–5,850/yr for general majors; higher for Arts). See 2026 charter.';
  }
  if (/民办|1\.5|2\.8|15000|28000/.test(text)) {
    return 'Matches full-time undergraduate tuition at the college (typically ¥15,000–28,000/yr; see 2026 charter).';
  }
  if (/与本校同专业全日制/.test(text)) {
    return 'Same tuition standard as regular full-time undergraduates in the same major (see official 2026 charter).';
  }
  return text;
}

/** 翻译 scope.ts 返回的匹配原因文本。 */
export function trMatchReason(reason: string | null | undefined, locale: Locale): string | null {
  if (!reason) return null;
  if (locale === 'zh') return reason;
  if (reason === '不限专科专业') return 'Any associate major';
  const codeMatch = reason.match(/^代码\s*(.+)$/);
  if (codeMatch) return `Code ${codeMatch[1]}`;
  const aliasMatch = reason.match(/^对应旧称「(.+)」$/);
  if (aliasMatch) return `Alias: ${trJuniorMajorName(aliasMatch[1], locale)}`;
  const clsMatch = reason.match(/^(?:专业类|大类|类)覆盖[:：]\s*(.+)$/);
  if (clsMatch) return `Covered by ${trJuniorMajorName(clsMatch[1], locale)}`;
  const codePrefix = reason.match(/^(\d{2,6})\s+(.+)$/);
  if (codePrefix) return `${codePrefix[1]} ${trJuniorMajorName(codePrefix[2], locale)}`;
  return trJuniorMajorName(reason, locale);
}

export function trPolicyNode(
  node: { year: number; direction: string; title: string; detail: string },
  locale: Locale,
): { direction: string; title: string; detail: string } {
  if (locale === 'zh') return { direction: node.direction, title: node.title, detail: node.detail };
  return POLICY_NODES_EN[node.year] ?? { direction: node.direction, title: node.title, detail: node.detail };
}
