// 数据集 / 指标 / 维度 / 关联注册中心。
// 所有页面只能通过这里声明的 id 发起查询，禁止在组件里写死字段口径。

import type {
  DatasetDef,
  DatasetId,
  DimensionDef,
  MetricDef,
  RelationDef,
} from './types';

export const MAJOR_YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;
export const EXAM_YEARS = [2022, 2023, 2024, 2025, 2026] as const;
export const SCHOOL_YEARS = MAJOR_YEARS;

const SUM_AGGS = ['sum', 'mean', 'median', 'min', 'max'] as const;
const MEAN_AGGS = ['mean', 'median', 'min', 'max'] as const;

const metric = (m: MetricDef): MetricDef => m;
const dim = (d: DimensionDef): DimensionDef => d;

export const DIMENSIONS: DimensionDef[] = [
  dim({ id: 'year', label: '年份', dataset: 'annual', field: 'year', type: 'year' }),
  dim({ id: 'year', label: '年份', dataset: 'schools', field: 'year', type: 'year' }),
  dim({ id: 'school', label: '院校', dataset: 'schools', field: 'school', type: 'string' }),
  dim({ id: 'schoolId', label: '院校 ID', dataset: 'schools', field: 'schoolId', type: 'string' }),
  dim({ id: 'type', label: '办学性质', dataset: 'schools', field: 'type', type: 'enum' }),
  dim({ id: 'location', label: '所在地', dataset: 'schools', field: 'location', type: 'string' }),
  dim({ id: 'authority', label: '主管部门', dataset: 'schools', field: 'authority', type: 'string' }),
  dim({ id: 'confidence', label: '置信度', dataset: 'schools', field: 'confidence', type: 'enum' }),

  dim({ id: 'year', label: '年份', dataset: 'plans', field: 'year', type: 'year' }),
  dim({ id: 'school', label: '院校', dataset: 'plans', field: 'school', type: 'string' }),
  dim({ id: 'schoolId', label: '院校 ID', dataset: 'plans', field: 'schoolId', type: 'string' }),
  dim({ id: 'major', label: '专业', dataset: 'plans', field: 'major', type: 'string' }),
  dim({ id: 'majorId', label: '专业 ID', dataset: 'plans', field: 'majorId', type: 'string' }),
  dim({ id: 'majorCategory', label: '学科门类', dataset: 'plans', field: 'majorCategory', type: 'enum', description: '按专业代码前两位推导，仅作分组' }),
  dim({ id: 'planCategory', label: '计划类别', dataset: 'plans', field: 'planCategory', type: 'enum' }),
  dim({ id: 'type', label: '办学性质', dataset: 'plans', field: 'type', type: 'enum' }),
  dim({ id: 'location', label: '所在地', dataset: 'plans', field: 'location', type: 'string' }),
  dim({ id: 'authority', label: '主管部门', dataset: 'plans', field: 'authority', type: 'string' }),
  dim({ id: 'sourceType', label: '来源类型', dataset: 'plans', field: 'sourceType', type: 'enum' }),
  dim({ id: 'confidence', label: '置信度', dataset: 'plans', field: 'confidence', type: 'enum' }),
  dim({ id: 'publicCourse', label: '已关联公共课', dataset: 'plans', field: 'examPublicCourse', type: 'string', description: '来自考试科目表，按年份+院校+专业关联' }),
  dim({ id: 'course1', label: '已关联专业课 1', dataset: 'plans', field: 'examCourse1', type: 'string', description: '来自考试科目表' }),
  dim({ id: 'course2', label: '已关联专业课 2', dataset: 'plans', field: 'examCourse2', type: 'string', description: '来自考试科目表' }),

  dim({ id: 'year', label: '年份', dataset: 'exams', field: 'year', type: 'year' }),
  dim({ id: 'school', label: '院校', dataset: 'exams', field: 'school', type: 'string' }),
  dim({ id: 'schoolId', label: '院校 ID', dataset: 'exams', field: 'schoolId', type: 'string' }),
  dim({ id: 'major', label: '专业', dataset: 'exams', field: 'major', type: 'string' }),
  dim({ id: 'majorId', label: '专业 ID', dataset: 'exams', field: 'majorId', type: 'string' }),
  dim({ id: 'majorCategory', label: '学科门类', dataset: 'exams', field: 'majorCategory', type: 'enum' }),
  dim({ id: 'type', label: '办学性质', dataset: 'exams', field: 'type', type: 'enum' }),
  dim({ id: 'location', label: '所在地', dataset: 'exams', field: 'location', type: 'string' }),
  dim({ id: 'confidence', label: '置信度', dataset: 'exams', field: 'confidence', type: 'enum' }),
  dim({ id: 'publicCourse', label: '公共课', dataset: 'exams', field: 'publicCourse', type: 'string' }),
  dim({ id: 'course1', label: '专业课 1', dataset: 'exams', field: 'course1', type: 'string' }),
  dim({ id: 'course2', label: '专业课 2', dataset: 'exams', field: 'course2', type: 'string' }),

  dim({ id: 'major', label: '专业', dataset: 'majors', field: 'name', type: 'string' }),
  dim({ id: 'majorId', label: '专业 ID', dataset: 'majors', field: 'id', type: 'string' }),
  dim({ id: 'code', label: '专业代码', dataset: 'majors', field: 'code', type: 'string' }),
  dim({ id: 'majorCategory', label: '学科门类', dataset: 'majors', field: 'majorCategory', type: 'enum' }),

  dim({ id: 'year', label: '年份', dataset: 'policy', field: 'year', type: 'year' }),
];

export const METRICS: MetricDef[] = [
  // ---------- 年度总表 ----------
  metric({
    id: 'annual.planTotal', label: '招生计划总数', dataset: 'annual', kind: 'sum', field: 'planTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.planTotal', source: 'content/data/annual.json',
    caliber: '年度总表口径；2022—2026 年计划总数为第三方统计',
  }),
  metric({
    id: 'annual.planRegular', label: '普通考生计划', dataset: 'annual', kind: 'sum', field: 'planRegularNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.planRegular', source: 'content/data/annual.json',
    caliber: '年度总表口径；2016—2019 年官方未分项',
  }),
  metric({
    id: 'annual.planSpecial', label: '专项计划', dataset: 'annual', kind: 'sum', field: 'planSpecialNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.planSpecial', source: 'content/data/annual.json',
    caliber: '年度总表口径；2020 年起设立',
  }),
  metric({
    id: 'annual.planVeteran', label: '退役士兵计划', dataset: 'annual', kind: 'sum', field: 'planVeteranNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.planVeteran', source: 'content/data/annual.json',
    caliber: '年度总表口径；2016—2019 年未单列',
  }),
  metric({
    id: 'annual.planSkill', label: '技能大赛免试计划', dataset: 'annual', kind: 'sum', field: 'planSkillNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.planSkill', source: 'content/data/annual.json',
    caliber: '年度总表口径；2024 年新增类别，2025 年起有总量',
  }),
  metric({
    id: 'annual.schoolsTotal', label: '招生院校数', dataset: 'annual', kind: 'sum', field: 'schoolsTotalNum',
    unit: '所', aggOptions: [...SUM_AGGS], formula: 'Σ annual.schoolsTotal', source: 'content/data/annual.json',
    caliber: '年度总表口径', description: '一年一行，跨年求和仅用于单年查询',
  }),
  metric({
    id: 'annual.publicSchools', label: '公办院校数', dataset: 'annual', kind: 'sum', field: 'publicSchoolsNum',
    unit: '所', aggOptions: [...SUM_AGGS], formula: 'Σ annual.publicSchools', source: 'content/data/annual.json',
    caliber: '年度总表口径',
  }),
  metric({
    id: 'annual.privateSchools', label: '民办院校数', dataset: 'annual', kind: 'sum', field: 'privateSchoolsNum',
    unit: '所', aggOptions: [...SUM_AGGS], formula: 'Σ annual.privateSchools', source: 'content/data/annual.json',
    caliber: '年度总表口径',
  }),
  metric({
    id: 'annual.applicantsTotal', label: '报名人数', dataset: 'annual', kind: 'sum', field: 'applicantsTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.applicantsTotal', source: 'content/data/annual.json',
    caliber: '2020—2026 为第三方统计；报名人数 ≠ 审核通过人数',
  }),
  metric({
    id: 'annual.approvedTotal', label: '审核通过人数', dataset: 'annual', kind: 'sum', field: 'approvedTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.approvedTotal', source: 'content/data/annual.json',
    caliber: '官方未公布为主',
  }),
  metric({
    id: 'annual.admittedTotal', label: '录取总人数', dataset: 'annual', kind: 'sum', field: 'admittedTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.admittedTotal', source: 'content/data/annual.json',
    caliber: '2020—2022 为第三方；2023—2026 官方未公布；不得用计划数替代',
  }),
  metric({
    id: 'annual.suppPlan', label: '补录计划数', dataset: 'annual', kind: 'sum', field: 'suppPlanNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.suppPlan', source: 'content/data/annual.json',
    caliber: '2022—2026 多为第三方统计',
  }),
  metric({
    id: 'annual.suppAdmitted', label: '补录录取人数', dataset: 'annual', kind: 'sum', field: 'suppAdmittedNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ annual.suppAdmitted', source: 'content/data/annual.json',
    caliber: '全部年份未公布为主',
  }),
  metric({
    id: 'annual.planApplyRatio', label: '计划/报名比', dataset: 'annual', kind: 'ratio',
    numerator: 'planTotalNum', denominator: 'applicantsTotalNum', scale: 100,
    unit: '%', precision: 1, formula: 'Σ planTotal ÷ Σ applicantsTotal × 100', source: 'content/data/annual.json',
    caliber: '总量口径；分母为有值年份',
  }),
  metric({
    id: 'annual.admitRateCalc', label: '录取/报名比（重算）', dataset: 'annual', kind: 'ratio',
    numerator: 'admittedTotalNum', denominator: 'applicantsTotalNum', scale: 100,
    unit: '%', precision: 1, formula: 'Σ admittedTotal ÷ Σ applicantsTotal × 100', source: 'content/data/annual.json',
    caliber: '仅同时公布录取与报名的年份可计算',
  }),
  metric({
    id: 'annual.planYoY', label: '计划年度变化量', dataset: 'annual', kind: 'delta', baseMetric: 'annual.planTotal',
    unit: '人', formula: '本年计划总数 − 上年计划总数', source: 'content/data/annual.json',
    caliber: '需要年份维度；上年缺失时返回未公布',
  }),
  metric({
    id: 'annual.planGrowth', label: '计划年度增长率', dataset: 'annual', kind: 'growth', baseMetric: 'annual.planTotal',
    unit: '%', precision: 1, formula: '（本年 − 上年）÷ 上年 × 100', source: 'content/data/annual.json',
    caliber: '需要年份维度；上年缺失或为 0 时返回未公布',
  }),

  // ---------- 院校年度 ----------
  metric({
    id: 'schools.plan', label: '院校表计划数', dataset: 'schools', kind: 'sum', field: 'planNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ schools.plan', source: 'content/data/schools.json',
    caliber: '院校表口径逐年不同（全口径/普通），见质量页；不得与年度总表直接相加',
  }),
  metric({
    id: 'schools.applicants', label: '报名人数', dataset: 'schools', kind: 'sum', field: 'applicantsNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ schools.applicants', source: 'content/data/schools.json',
    caliber: '部分院校未公布；覆盖率随查询变化',
  }),
  metric({
    id: 'schools.admitted', label: '录取人数', dataset: 'schools', kind: 'sum', field: 'admittedNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ schools.admitted', source: 'content/data/schools.json',
    caliber: '多数年份仅公示名单，未公布总数',
  }),
  metric({
    id: 'schools.majorPoints', label: '专业点数', dataset: 'schools', kind: 'sum', field: 'majorsCountNum',
    unit: '个', aggOptions: [...SUM_AGGS], formula: 'Σ schools.majorsCount', source: 'content/data/schools.json',
    caliber: '专业点=院校×专业；不等同于专业种类数',
  }),
  metric({
    id: 'schools.schoolCount', label: '院校数量（去重）', dataset: 'schools', kind: 'countDistinct', fields: ['schoolId'],
    unit: '所', formula: '去重计数 schoolId', source: 'content/data/schools.json',
    caliber: '按规范院校 ID 去重；已合并转设别名',
  }),
  metric({
    id: 'schools.avgPlan', label: '校均计划', dataset: 'schools', kind: 'mean', field: 'planNum',
    unit: '人', aggOptions: [...MEAN_AGGS], formula: '有值院校计划合计 ÷ 有值院校数', source: 'content/data/schools.json',
    caliber: '仅统计公布计划的院校行',
  }),
  metric({
    id: 'schools.tuitionAvg', label: '平均学费', dataset: 'schools', kind: 'mean', field: 'tuitionNum',
    unit: '元/年', precision: 0, aggOptions: [...MEAN_AGGS], formula: '有值学费均值', source: 'content/data/schools.json',
    caliber: '仅单值学费可计算；多专业金额串不参与',
  }),
  metric({
    id: 'schools.publicPlan', label: '公办招生规模', dataset: 'schools', kind: 'sum', field: 'planNum',
    metricFilter: { field: 'type', values: ['公办'] }, unit: '人', aggOptions: [...SUM_AGGS],
    formula: 'Σ plan（type=公办）', source: 'content/data/schools.json', caliber: '院校表口径；仅公办行',
  }),
  metric({
    id: 'schools.privatePlan', label: '民办招生规模', dataset: 'schools', kind: 'sum', field: 'planNum',
    metricFilter: { field: 'type', values: ['民办'] }, unit: '人', aggOptions: [...SUM_AGGS],
    formula: 'Σ plan（type=民办）', source: 'content/data/schools.json', caliber: '院校表口径；仅民办行',
  }),
  metric({
    id: 'schools.publicSchoolCount', label: '公办院校数（去重）', dataset: 'schools', kind: 'countDistinct', fields: ['schoolId'],
    metricFilter: { field: 'type', values: ['公办'] }, unit: '所', formula: '去重计数 schoolId（type=公办）',
    source: 'content/data/schools.json', caliber: '按规范院校 ID 去重',
  }),
  metric({
    id: 'schools.privateSchoolCount', label: '民办院校数（去重）', dataset: 'schools', kind: 'countDistinct', fields: ['schoolId'],
    metricFilter: { field: 'type', values: ['民办'] }, unit: '所', formula: '去重计数 schoolId（type=民办）',
    source: 'content/data/schools.json', caliber: '按规范院校 ID 去重',
  }),
  metric({
    id: 'schools.admitRateCalc', label: '录取/报名比（重算）', dataset: 'schools', kind: 'ratio',
    numerator: 'admittedNum', denominator: 'applicantsNum', scale: 100, unit: '%', precision: 1,
    formula: 'Σ admitted ÷ Σ applicants × 100', source: 'content/data/schools.json',
    caliber: '仅同时公布录取与报名的行可计算',
  }),
  metric({
    id: 'schools.planYoY', label: '计划年度变化量', dataset: 'schools', kind: 'delta', baseMetric: 'schools.plan',
    unit: '人', formula: '本年院校表计划 − 上年', source: 'content/data/schools.json',
    caliber: '需要年份维度；上年缺失时返回未公布',
  }),

  // ---------- 招生计划（分专业） ----------
  metric({
    id: 'plans.planTotal', label: '招生计划数', dataset: 'plans', kind: 'sum', field: 'planTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.planTotal', source: 'content/data/majors/<year>.json',
    caliber: '分专业计划合计；2021 年按计划类别拆行，求和正确、计数需去重；2022—2026 与年度总数有差额',
  }),
  metric({
    id: 'plans.planRegular', label: '普通计划', dataset: 'plans', kind: 'sum', field: 'planRegularNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.planRegular', source: 'content/data/majors/<year>.json',
    caliber: '2021 年拆行后按计划类别可精确汇总',
  }),
  metric({
    id: 'plans.planSpecial', label: '专项计划', dataset: 'plans', kind: 'sum', field: 'planSpecialNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.planSpecial', source: 'content/data/majors/<year>.json',
    caliber: '部分年份未分专业',
  }),
  metric({
    id: 'plans.planVeteran', label: '退役士兵计划', dataset: 'plans', kind: 'sum', field: 'planVeteranNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.planVeteran', source: 'content/data/majors/<year>.json',
    caliber: '部分年份未分专业',
  }),
  metric({
    id: 'plans.planSkill', label: '技能大赛免试计划', dataset: 'plans', kind: 'sum', field: 'planSkillNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.planSkill', source: 'content/data/majors/<year>.json',
    caliber: '2024 年新增；2026 荆楚理工学院 planTotal 未含技能计划，差额 98 人',
  }),
  metric({
    id: 'plans.withExam', label: '有考试科目的计划行', dataset: 'plans', kind: 'countNonNull', field: 'examPublicCourse',
    unit: '条', formula: 'examPublicCourse 非空行数', source: 'content/data/exams/<year>.json（按 year+schoolId+major 关联）',
    caliber: '仅统计已关联到考试科目记录的 plan 行；2021 年无考试科目数据；不是院校数或专业数',
  }),
  metric({
    id: 'plans.applicants', label: '报名人数', dataset: 'plans', kind: 'sum', field: 'applicantsNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.applicants', source: 'content/data/majors/<year>.json',
    caliber: '分专业报名多为第三方统计；覆盖率低，不代表全省报名总数',
  }),
  metric({
    id: 'plans.admitted', label: '录取人数', dataset: 'plans', kind: 'sum', field: 'admittedNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ plans.admitted', source: 'content/data/majors/<year>.json',
    caliber: '多数院校只公示名单；计划数不等于录取人数',
  }),
  metric({
    id: 'plans.tuitionAvg', label: '平均学费', dataset: 'plans', kind: 'mean', field: 'tuitionNum',
    unit: '元/年', precision: 0, aggOptions: [...MEAN_AGGS], formula: '有值学费均值', source: 'content/data/majors/<year>.json',
    caliber: '仅单值学费可计算',
  }),
  metric({
    id: 'plans.schoolCount', label: '院校数量（去重）', dataset: 'plans', kind: 'countDistinct', fields: ['schoolId'],
    unit: '所', formula: '去重计数 schoolId', source: 'content/data/majors/<year>.json', caliber: '按规范院校 ID 去重',
  }),
  metric({
    id: 'plans.majorCount', label: '专业种类数（去重）', dataset: 'plans', kind: 'countDistinct', fields: ['majorId'],
    unit: '个', formula: '去重计数 majorId', source: 'content/data/majors/<year>.json', caliber: '按专业名称去重；方向班名称分别计数',
  }),
  metric({
    id: 'plans.programCount', label: '专业点数（去重）', dataset: 'plans', kind: 'countDistinct', fields: ['schoolId', 'major'],
    unit: '个', formula: '去重计数（schoolId, major）', source: 'content/data/majors/<year>.json',
    caliber: '2021 年同一专业拆成多行，按业务键去重后计数',
  }),
  metric({
    id: 'plans.avgPlanPerProgram', label: '专业点均计划', dataset: 'plans', kind: 'ratio',
    numerator: 'planTotalNum', denominatorDistinct: ['schoolId', 'major'], unit: '人', precision: 1,
    formula: 'Σ planTotal ÷ 去重专业点数', source: 'content/data/majors/<year>.json',
    caliber: '分母按（院校, 专业）去重，避免 2021 拆行放大',
  }),
  metric({
    id: 'plans.publicPlan', label: '公办招生规模', dataset: 'plans', kind: 'sum', field: 'planTotalNum',
    metricFilter: { field: 'type', values: ['公办'] }, unit: '人', aggOptions: [...SUM_AGGS],
    formula: 'Σ planTotal（type=公办）', source: 'content/data/majors/<year>.json', caliber: '仅公办行',
  }),
  metric({
    id: 'plans.privatePlan', label: '民办招生规模', dataset: 'plans', kind: 'sum', field: 'planTotalNum',
    metricFilter: { field: 'type', values: ['民办'] }, unit: '人', aggOptions: [...SUM_AGGS],
    formula: 'Σ planTotal（type=民办）', source: 'content/data/majors/<year>.json', caliber: '仅民办行',
  }),
  metric({
    id: 'plans.admitRateCalc', label: '录取/报名比（重算）', dataset: 'plans', kind: 'ratio',
    numerator: 'admittedNum', denominator: 'applicantsNum', scale: 100, unit: '%', precision: 1,
    formula: 'Σ admitted ÷ Σ applicants × 100', source: 'content/data/majors/<year>.json',
    caliber: '仅同时公布录取与报名的行可计算；不代表全省录取率',
  }),
  metric({
    id: 'plans.planYoY', label: '计划年度变化量', dataset: 'plans', kind: 'delta', baseMetric: 'plans.planTotal',
    unit: '人', formula: '本年分专业计划合计 − 上年', source: 'content/data/majors/<year>.json',
    caliber: '需要年份维度；上年缺失时返回未公布',
  }),
  metric({
    id: 'plans.planGrowth', label: '计划年度增长率', dataset: 'plans', kind: 'growth', baseMetric: 'plans.planTotal',
    unit: '%', precision: 1, formula: '（本年 − 上年）÷ 上年 × 100', source: 'content/data/majors/<year>.json',
    caliber: '需要年份维度；上年缺失或为 0 时返回未公布',
  }),

  // ---------- 考试科目 ----------
  metric({
    id: 'exams.examCount', label: '考试科目记录数', dataset: 'exams', kind: 'count',
    unit: '条', formula: '行数', source: 'content/data/exams/<year>.json',
    caliber: '一行=年份×院校×专业；2023 缺武汉城市学院、2026 缺湖北科技学院',
  }),
  metric({
    id: 'exams.totalScoreAvg', label: '平均总分', dataset: 'exams', kind: 'mean', field: 'totalScoreNum',
    unit: '分', precision: 1, aggOptions: [...MEAN_AGGS], formula: '有值总分均值', source: 'content/data/exams/<year>.json',
    caliber: '仅公布总分的行参与均值',
  }),
  metric({
    id: 'exams.schoolCount', label: '院校数量（去重）', dataset: 'exams', kind: 'countDistinct', fields: ['schoolId'],
    unit: '所', formula: '去重计数 schoolId', source: 'content/data/exams/<year>.json', caliber: '按规范院校 ID 去重',
  }),
  metric({
    id: 'exams.majorCount', label: '专业种类数（去重）', dataset: 'exams', kind: 'countDistinct', fields: ['majorId'],
    unit: '个', formula: '去重计数 majorId', source: 'content/data/exams/<year>.json', caliber: '按专业名称去重',
  }),
  metric({
    id: 'exams.withBooks', label: '有教材记录的科目数', dataset: 'exams', kind: 'countNonNull', field: 'books',
    unit: '条', formula: 'books 非空行数', source: 'content/data/exams/<year>.json', caliber: '仅统计已公布教材的行',
  }),
  metric({
    id: 'exams.withLine', label: '有单科线的科目数', dataset: 'exams', kind: 'countNonNull', field: 'line',
    unit: '条', formula: 'line 非空行数', source: 'content/data/exams/<year>.json', caliber: '仅统计已公布单科线的行',
  }),

  // ---------- 专业目录（实体） ----------
  metric({
    id: 'majors.majorCount', label: '专业数', dataset: 'majors', kind: 'count',
    unit: '个', formula: '专业实体行数', source: 'public/data/v1/majors.json',
    caliber: '按专业名称去重；方向班分别计数',
  }),
  metric({
    id: 'majors.planTotal', label: '历年计划合计', dataset: 'majors', kind: 'sum', field: 'planTotal',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ 专业历年计划', source: 'public/data/v1/majors.json',
    caliber: '跨 2016—2026 全部年份求和；与年度总表口径不同',
  }),
  metric({
    id: 'majors.avgSchools', label: '平均开设院校数', dataset: 'majors', kind: 'mean', field: 'schoolCount',
    unit: '所', precision: 1, aggOptions: [...MEAN_AGGS], formula: '有值开设院校数均值', source: 'public/data/v1/majors.json',
    caliber: '按专业实体统计',
  }),
  metric({
    id: 'majors.maxSchools', label: '最多开设院校数', dataset: 'majors', kind: 'max', field: 'schoolCount',
    unit: '所', aggOptions: [...MEAN_AGGS], formula: '开设院校数最大值', source: 'public/data/v1/majors.json',
    caliber: '按专业实体统计',
  }),
  metric({
    id: 'majors.avgYears', label: '平均在招年数', dataset: 'majors', kind: 'mean', field: 'yearCount',
    unit: '年', precision: 1, aggOptions: [...MEAN_AGGS], formula: '有值在招年数均值', source: 'public/data/v1/majors.json',
    caliber: '按专业实体统计，最多 11 年',
  }),

  // ---------- 年度政策 ----------
  metric({
    id: 'policy.docCount', label: '政策文件数', dataset: 'policy', kind: 'count',
    unit: '份', formula: '行数', source: 'public/data/v1/policy.json',
    caliber: '一年一份年度通知；不含专项补充文件',
  }),
  metric({
    id: 'policy.planTotal', label: '年度计划总数（参考）', dataset: 'policy', kind: 'sum', field: 'planTotalNum',
    unit: '人', aggOptions: [...SUM_AGGS], formula: 'Σ policy.planTotal', source: 'public/data/v1/policy.json',
    caliber: '与年度总表同源；2022—2026 为第三方统计',
  }),
  metric({
    id: 'policy.schoolsTotal', label: '招生院校数（参考）', dataset: 'policy', kind: 'sum', field: 'schoolsTotalNum',
    unit: '所', aggOptions: [...SUM_AGGS], formula: 'Σ policy.schoolsTotal', source: 'public/data/v1/policy.json',
    caliber: '与年度总表同源',
  }),
];

const dimsFor = (dataset: DatasetId) => DIMENSIONS.filter((d) => d.dataset === dataset);
const metricsFor = (dataset: DatasetId) => METRICS.filter((m) => m.dataset === dataset);

export const DATASETS: Record<DatasetId, DatasetDef> = {
  annual: {
    id: 'annual', label: '年度总表', grain: '年份', shard: 'annual.json',
    years: MAJOR_YEARS, defaultYearRange: [2016, 2026],
    fields: { year: 'year' },
    dimensions: ['year'],
    metrics: ['annual.planTotal', 'annual.planRegular', 'annual.planSpecial', 'annual.planVeteran', 'annual.planSkill', 'annual.schoolsTotal', 'annual.publicSchools', 'annual.privateSchools', 'annual.applicantsTotal', 'annual.approvedTotal', 'annual.admittedTotal', 'annual.suppPlan', 'annual.suppAdmitted', 'annual.planApplyRatio', 'annual.admitRateCalc', 'annual.planYoY', 'annual.planGrowth'],
    note: '一年一行。总量优先看这张表；2022—2026 计划与报名为第三方统计。',
  },
  schools: {
    id: 'schools', label: '院校年度', grain: '年份 × 院校', shard: 'schools.json',
    years: SCHOOL_YEARS, defaultYearRange: [2016, 2026],
    fields: { year: 'year', school: 'school', schoolId: 'schoolId', type: 'type', location: 'location', authority: 'authority', confidence: 'confidence' },
    dimensions: ['year', 'school', 'type', 'location', 'authority', 'confidence'],
    metrics: ['schools.plan', 'schools.publicPlan', 'schools.privatePlan', 'schools.schoolCount', 'schools.publicSchoolCount', 'schools.privateSchoolCount', 'schools.avgPlan', 'schools.majorPoints', 'schools.applicants', 'schools.admitted', 'schools.admitRateCalc', 'schools.tuitionAvg', 'schools.planYoY'],
    note: '一行=年份×院校。院校表计划口径逐年不同，跨年趋势请对照年度总表。',
  },
  plans: {
    id: 'plans', label: '招生计划', grain: '年份 × 院校 × 专业 × 计划类别', shard: 'plans/{year}.json',
    years: MAJOR_YEARS, defaultYearRange: [2016, 2026],
    fields: { year: 'year', school: 'school', schoolId: 'schoolId', major: 'major', majorId: 'majorId', majorCategory: 'majorCategory', planCategory: 'planCategory', type: 'type', location: 'location', authority: 'authority', sourceType: 'sourceType', confidence: 'confidence', publicCourse: 'examPublicCourse', course1: 'examCourse1', course2: 'examCourse2' },
    dimensions: ['year', 'school', 'major', 'type', 'location', 'majorCategory', 'planCategory', 'sourceType', 'confidence', 'publicCourse', 'course1', 'course2'],
    metrics: ['plans.planTotal', 'plans.planRegular', 'plans.planSpecial', 'plans.planVeteran', 'plans.planSkill', 'plans.publicPlan', 'plans.privatePlan', 'plans.schoolCount', 'plans.majorCount', 'plans.programCount', 'plans.avgPlanPerProgram', 'plans.applicants', 'plans.admitted', 'plans.admitRateCalc', 'plans.tuitionAvg', 'plans.withExam', 'plans.planYoY', 'plans.planGrowth'],
    note: '一行=年份×院校×专业×计划类别；2021 年同一专业可能 1—3 行。计划数≠录取人数。',
  },
  exams: {
    id: 'exams', label: '考试科目', grain: '年份 × 院校 × 专业', shard: 'exams/{year}.json',
    years: EXAM_YEARS, defaultYearRange: [2022, 2026],
    fields: { year: 'year', school: 'school', schoolId: 'schoolId', major: 'major', majorId: 'majorId', majorCategory: 'majorCategory', type: 'type', location: 'location', confidence: 'confidence', publicCourse: 'publicCourse', course1: 'course1', course2: 'course2' },
    dimensions: ['year', 'school', 'major', 'type', 'location', 'majorCategory', 'confidence', 'publicCourse', 'course1', 'course2'],
    metrics: ['exams.examCount', 'exams.totalScoreAvg', 'exams.schoolCount', 'exams.majorCount', 'exams.withBooks', 'exams.withLine'],
    note: '2022—2026 年考试科目记录；公共课 2020 年起为全省统考英语，专业课各校自定。',
  },
  majors: {
    id: 'majors', label: '专业目录', grain: '专业（实体）', shard: 'majors.json',
    years: undefined, defaultYearRange: null,
    fields: { major: 'name', majorId: 'id', code: 'code', majorCategory: 'majorCategory' },
    dimensions: ['major', 'code', 'majorCategory'],
    metrics: ['majors.majorCount', 'majors.planTotal', 'majors.avgSchools', 'majors.maxSchools', 'majors.avgYears'],
    note: '专业实体字典：跨年汇总，不提供年份筛选；逐年明细请用「招生计划」。',
  },
  policy: {
    id: 'policy', label: '年度政策', grain: '年份', shard: 'policy.json',
    years: MAJOR_YEARS, defaultYearRange: [2016, 2026],
    fields: { year: 'year' },
    dimensions: ['year'],
    metrics: ['policy.docCount', 'policy.planTotal', 'policy.schoolsTotal'],
    note: '年度政策文本与年度指标同源；政策原文请到 /policy 查看。',
  },
};

export const RELATIONS: RelationDef[] = [
  { from: 'plans', to: 'schools', via: 'year + schoolId', cardinality: 'n:1', note: '院校属性可下放到计划行；反向加总会放大计划数' },
  { from: 'plans', to: 'majors', via: 'majorId', cardinality: 'n:1', note: '专业实体字典' },
  { from: 'plans', to: 'exams', via: 'year + schoolId + major', cardinality: 'n:1', note: '发布层预关联考试科目文本；2021 年同一考试行对应多计划行，只作文本维度' },
  { from: 'exams', to: 'plans', via: 'year + schoolId + major', cardinality: '1:0..n', note: '2021 年同一专业最多 3 行计划；禁止 join 后求和' },
  { from: 'schools', to: 'checks', via: 'year + schoolId', cardinality: '1:1', note: '校年计划校验' },
  { from: 'transitions', to: 'schools', via: '校名别名', cardinality: 'n:1', note: '来源为 transitions 的「（原…）」' },
  { from: 'sources', to: 'plans', via: 'sourceUrl', cardinality: '1:n', note: '文本链接，非稳定外键；院校行无 sourceUrl' },
];

const metricIndex = new Map(METRICS.map((m) => [m.id, m]));
const dimensionIndex = new Map<string, DimensionDef>();
for (const d of DIMENSIONS) dimensionIndex.set(`${d.dataset}:${d.id}`, d);

/** 注册中心自检：任何页面引用不存在的指标/维度都会在开发期直接报错。 */
export function validateRegistry(): string[] {
  const errors: string[] = [];
  for (const ds of Object.values(DATASETS)) {
    for (const mid of ds.metrics) {
      const m = metricIndex.get(mid);
      if (!m) errors.push(`数据集 ${ds.id} 引用了不存在的指标 ${mid}`);
      else if (m.dataset !== ds.id) errors.push(`指标 ${mid} 的 dataset 与所在数据集 ${ds.id} 不一致`);
    }
    for (const did of ds.dimensions) {
      if (!dimensionIndex.has(`${ds.id}:${did}`)) errors.push(`数据集 ${ds.id} 引用了不存在的维度 ${did}`);
    }
  }
  return errors;
}

export function getDataset(id: DatasetId): DatasetDef {
  return DATASETS[id];
}

export function getMetric(id: string): MetricDef | undefined {
  return metricIndex.get(id);
}

export function getDimension(dataset: DatasetId, id: string): DimensionDef | undefined {
  return dimensionIndex.get(`${dataset}:${id}`);
}

export function listMetrics(dataset: DatasetId): MetricDef[] {
  return DATASETS[dataset].metrics.map((id) => metricIndex.get(id)).filter((m): m is MetricDef => Boolean(m));
}

export function listDimensions(dataset: DatasetId): DimensionDef[] {
  return dimsFor(dataset);
}

/** 维度取值字段；查询引擎只认这里返回的字段。 */
export function dimensionField(dataset: DatasetId, dimensionId: string): string {
  return DATASETS[dataset].fields[dimensionId] ?? dimensionId;
}
