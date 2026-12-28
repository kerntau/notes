import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AnnualRow, SchoolEntity, SearchIndexData } from '@/lib/zsb/data';
import { compareSchools } from '@/lib/zsb/school-comparison';
import { INITIAL_FILTERS, buildItems, parseSchoolType, runQuery, type PlanRow } from '@/lib/zsb/query';
import { fuzzyMatchFields, resolveSearchEntry, searchEntries, suggestJuniorMajors } from '@/lib/zsb/search';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');
const searchIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'search-index.json'), 'utf8')) as SearchIndexData;
const schools = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'schools.json'), 'utf8')) as SchoolEntity[];
const plans2026 = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'plans/2026.json'), 'utf8')) as PlanRow[];

const yearPlans = (year: number) =>
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, `plans/${year}.json`), 'utf8')) as PlanRow[];

describe('全站统一模糊搜索引擎', () => {
  it('支持高校常用简称与转设曾用名检索', () => {
    expect(searchEntries(searchIndex.schools, '湖师大', 3)[0]?.item.name).toBe('湖北师范大学');
    expect(searchEntries(searchIndex.schools, '江大', 3)[0]?.item.name).toBe('江汉大学');
    expect(searchEntries(searchIndex.schools, '武纺', 3)[0]?.item.name).toBe('武汉纺织大学');
    const oldHits = searchEntries(searchIndex.schools, '武科大城市', 5);
    expect(oldHits.some((h) => h.item.name === '武汉城市学院')).toBe(true);
  });

  it('支持拼音首字母、全拼与有序子序列跳字检索', () => {
    expect(searchEntries(searchIndex.schools, 'hbsd', 5).some((h) => h.item.name === '湖北师范大学')).toBe(true);
    expect(searchEntries(searchIndex.juniors, 'huli', 5).some((h) => h.item.name === '护理')).toBe(true);
    expect(searchEntries(searchIndex.schools, '湖理', 5).some((h) => h.item.name === '湖北理工学院')).toBe(true);
    expect(searchEntries(searchIndex.juniors, '大数会计', 5)[0]?.item.name).toBe('大数据与会计');
    expect(searchEntries(searchIndex.juniors, 'zhuchan', 5).some((h) => h.item.name === '助产')).toBe(true);
  });

  it('回车只提交唯一的完整专业名、拼音、代码或别名', () => {
    const { juniors } = searchIndex;
    expect(resolveSearchEntry(juniors, 'HuLi')?.name).toBe('护理');
    expect(resolveSearchEntry(juniors, '520201')?.name).toBe('护理');
    expect(resolveSearchEntry(juniors, '信息安全与管理')?.name).toBe('信息安全技术应用');
    expect(resolveSearchEntry(juniors, '计应')?.name).toBe('计算机应用技术');
    expect(resolveSearchEntry(juniors, '5202')).toBeNull();
    expect(resolveSearchEntry(juniors, '口腔医学技术')?.code).toBe('520504');
  });

  it('支持 1 字错别字容错与空格多词组合', () => {
    expect(searchEntries(searchIndex.schools, '湖北师范大雪', 5).some((h) => h.item.name === '湖北师范大学')).toBe(true);
    const multi = searchEntries(searchIndex.schools, '武汉 独立学院', 15);
    expect(multi.length).toBeGreaterThan(0);
    expect(multi.every((h) => h.item.city?.includes('武汉') && h.item.schoolCategory === '独立学院')).toBe(true);
  });

  it('支持查可报输入非标准词时的智能纠偏推荐', () => {
    const suggestions = suggestJuniorMajors(searchIndex.juniors, '大数据会计', 5);
    expect(suggestions[0]?.item.name).toBe('大数据与会计');
    expect(fuzzyMatchFields(['湖北师范大学', '武汉市', '高等数学'], '湖师 高数')).toBe(true);
  });
});

describe('分专业计划、考试与年度口径核对', () => {
  const findPlan = (school: string, major: string, rows = plans2026) =>
    rows.find((p) => p.school === school && p.major === major);

  it('普通网报与每所学校汇总一致，终审人数另列', () => {
    expect(findPlan('文华学院', '数据科学与大数据技术')).toMatchObject({
      applicantsNum: 19, finalReviewNum: 50, applicantsSource: 'third_party', planRatePct: 184.2,
    });
    for (const school of schools.filter((s) => s.isActive2026)) {
      const rows = plans2026.filter((p) => p.schoolId === school.id);
      expect(rows.reduce((n, p) => n + (p.applicantsNum ?? 0), 0), school.name).toBe(school.latestApplicantsRegular);
    }
  });

  it('还原专业课，校对考试总分，隔年恢复招生不算连续开课', () => {
    expect(findPlan('荆楚理工学院', '英语')?.examCourse2).toContain('英汉翻译与英语写作');
    expect(findPlan('江汉大学', '音乐表演')?.examTotalScoreNum).toBe(250);
    expect(findPlan('武汉华夏理工学院', '体育教育')?.examTotalScoreNum).toBe(300);
    expect(findPlan('荆楚理工学院', '视觉传达设计')?.examCourse1).toContain('300分');
    expect(findPlan('武汉传媒学院', '舞蹈学')?.examTotalScoreNum).toBe(300);
    expect(findPlan('武汉传媒学院', '表演', yearPlans(2022))?.examTotalScoreNum).toBe(300);
    expect(findPlan('武汉文理学院', '商务英语', yearPlans(2025))?.examCourse1).toContain('200分');
    expect(findPlan('湖北第二师范学院', '休闲体育')).toMatchObject({
      examCourse1: '运动技能 100分', examCourse2: '运动生理学 100分', examTotalScoreNum: 300,
    });
    expect(findPlan('湖北大学知行学院', '商务英语')?.examCourse1).toContain('150分/90分钟');
    expect(findPlan('湖北文理学院理工学院', '跨境电子商务')?.examStability).toBeNull();
    expect(findPlan('湖北文理学院', '社会工作', yearPlans(2023))?.examStability).toBe('new');
  });

  it('历史各类计划独立汇总，总计划保留技能免试，普通不含专项或技能免试', () => {
    const history = findPlan('荆楚理工学院', '电气工程及其自动化')?.history;
    expect(history?.find((h) => h.year === 2026)).toMatchObject({
      regular: 65, special: 15, skill: 11, veteran: null, total: 91,
    });
    expect(findPlan('湖北科技学院', '电气工程及其自动化', yearPlans(2024)))
      .toMatchObject({ planRegularNum: 0, planSkillNum: 13, planTotalNum: 13 });
    const annual = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'annual.json'), 'utf8')) as AnnualRow[];
    expect(annual.find((y) => y.year === 2020)).toMatchObject({ planRegularPublic: 14119, planRegularPrivate: 18605 });
    expect(annual.find((y) => y.year === 2024)?.planRegularPublic).toBe(10729);
  });
});

describe('院校档案与办学性质筛选', () => {
  it('仅公布普通计划的年份不显示全校总计划，也不混入分专业汇总或其他年份的报名人数', () => {
    const school = schools.find((item) => item.name === '湖北师范大学')!;
    const plans = buildItems(yearPlans(2024), 2024, 'all', '');
    expect(school.planByYear[2024]).toBe(492);
    expect(compareSchools(plans, [school], 2024, '')[0]).toMatchObject({
      total: null, regular: 492, applicants: 1695, ratePct: 29, regularOnly: true,
    });
    expect(school.admissionsByYear[2022]).toMatchObject({ regular: 948, total: null, listed: 1132 });
    expect(school.admissionsByYear[2026]).toMatchObject({ regular: 683, total: 1000, applicants: 2029 });
  });

  it('按专业课可查到非常考科目，保留同名综合课中的实质区别', () => {
    const hits = searchEntries(searchIndex.majors, '高等数学', 30);
    expect(hits.some((hit) => hit.item.name === '计算机科学与技术' && hit.matchedTerm === '高等数学')).toBe(true);
    expect(searchEntries(searchIndex.majors, '金融学概论', 5)[0]).toMatchObject({
      item: { name: '经济与金融' }, matchKind: 'course', matchedTerm: expect.stringContaining('金融学概论'),
    });
  });

  it('保留 53 所学校原始档案类别和联系信息', () => {
    expect(schools.length).toBe(53);
    const pub = schools.filter((s) => s.schoolCategory === '公办').length;
    const pri = schools.filter((s) => s.schoolCategory === '民办').length;
    const ind = schools.filter((s) => s.schoolCategory === '独立学院').length;
    expect({ pub, pri, ind }).toEqual({ pub: 21, pri: 19, ind: 13 });
    expect(schools.every((s) => Boolean(s.admissionsPhone && s.website && s.tagline && (s.sourcesCount ?? 0) > 0))).toBe(true);
  });

  it('独立学院随民办一起筛选，旧链接与计划统计采用同一口径', () => {
    const items = buildItems(plans2026, 2026, 'regular', '', null);
    const all = runQuery(items, INITIAL_FILTERS);
    const type = parseSchoolType('独立学院');
    expect(type).toBe('民办');
    const privateResult = runQuery(items, { ...INITIAL_FILTERS, schoolType: type });
    expect(new Set(privateResult.list.map(({ row }) => row.schoolCategory))).toEqual(new Set(['民办', '独立学院']));
    expect(privateResult.list.length).toBe(all.typeCounts.民办);
    expect(privateResult.schools).toBe(all.diagnostics.privateSchools);
    expect(privateResult.seats + all.diagnostics.publicSeats).toBe(all.seats);
  });
});
