// 年度总表与 2027 备考洞察聚合模块。
import { cleanText, parseNum } from './helpers.mjs';

export function buildAnnualAndInsights({
  meta,
  annualRaw,
  policyByYear,
  allPlans,
  schools,
  majors,
  scoresBySchoolId,
}) {
  const publicRegularByYear = {};
  const privateRegularByYear = {};
  for (const p of allPlans) {
    const n = p.planRegularNum ?? p.planTotalNum ?? 0;
    if (p.type === '公办') publicRegularByYear[p.year] = (publicRegularByYear[p.year] ?? 0) + n;
    else privateRegularByYear[p.year] = (privateRegularByYear[p.year] ?? 0) + n;
  }

  const annual = annualRaw
    .map((r) => {
      const year = Number(r.year);
      const pol = policyByYear.get(year)?.policy ?? null;
      const planTotal = parseNum(r.planTotal);
      const applicantsTotal = parseNum(r.applicantsTotal);
      const pubReg = publicRegularByYear[year] ?? null;
      const priReg = privateRegularByYear[year] ?? null;
      const regSum = (pubReg ?? 0) + (priReg ?? 0);
      return {
        year,
        schoolsTotal: parseNum(r.schoolsTotal),
        publicSchools: parseNum(r.publicSchools),
        privateSchools: parseNum(r.privateSchools),
        planTotal,
        planRegular: parseNum(r.planRegular),
        planSpecial: parseNum(r.planSpecial),
        planVeteran: parseNum(r.planVeteran),
        planSkill: parseNum(r.planSkill),
        planRegularPublic: pubReg,
        planRegularPrivate: priReg,
        publicSharePct: regSum > 0 && pubReg != null ? Math.round((pubReg / regSum) * 1000) / 10 : null,
        applicantsTotal,
        applicantsRegular: parseNum(r.applicantsRegular),
        admittedTotal: parseNum(r.admittedTotal),
        admitRateOverall: parseNum(r.admitRateOverall),
        admitRatePublic: parseNum(r.admitRatePublic),
        admitRatePrivate: parseNum(r.admitRatePrivate),
        planApplicantRatio:
          planTotal != null && applicantsTotal != null && applicantsTotal > 0
            ? Math.round((planTotal / applicantsTotal) * 1000) / 10
            : null,
        suppPlan: parseNum(r.suppPlan),
        suppApplicants: parseNum(r.suppApplicants),
        suppRate: parseNum(r.suppRate),
        docTitle: cleanText(r.docTitle),
        docNumber: cleanText(r.docNumber),
        docDate: cleanText(r.docDate),
        docUrl: cleanText(r.docUrl),
        regTime: cleanText(r.regTime),
        examTime: cleanText(r.examTime),
        examSubjects: cleanText(r.examSubjects),
        volunteerRule: cleanText(r.volunteerRule),
        policy: pol
          ? {
              eligibility: cleanText(pol.eligibility),
              categories: cleanText(pol.categories),
              platform: cleanText(pol.registration?.platform),
              fee: cleanText(pol.registration?.fee),
              review: cleanText(pol.registration?.review),
              admission: cleanText(pol.admission),
              durationYears: cleanText(pol.duration_years),
              degree: cleanText(pol.degree),
              tuitionAid: cleanText(pol.tuition_aid),
            }
          : null,
      };
    })
    .sort((a, b) => a.year - b.year);

  const CS_RE = /(计算机|软件工程|网络工程|物联网|数据科学与大数据|人工智能|信息安全|数字媒体技术|大数据管理与应用)/;
  const csTrend = meta.majorYears.map((y) => {
    const rows = allPlans.filter((p) => p.year === y && CS_RE.test(p.major));
    const regAll = allPlans.filter((p) => p.year === y).reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0);
    const csReg = rows.reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0);
    return {
      year: y,
      rows: rows.length,
      schools: new Set(rows.map((r) => r.schoolId)).size,
      planRegular: csReg,
      sharePct: regAll > 0 ? Math.round((csReg / regAll) * 1000) / 10 : null,
    };
  });

  const topMajors2026 = majors
    .filter((m) => m.isActive2026 && (m.latestPlanRegular ?? 0) > 0)
    .sort((a, b) => (b.latestPlanRegular ?? 0) - (a.latestPlanRegular ?? 0))
    .slice(0, 10)
    .map((m) => ({
      id: m.id,
      name: m.name,
      majorCategory: m.majorCategory,
      planRegular: m.latestPlanRegular ?? 0,
      planTotal: m.latestPlan ?? 0,
      publicSchools: m.latestPublicSchools,
      privateSchools: m.latestPrivateSchools,
      publicPlan: m.latestPublicPlan ?? 0,
      privatePlan: m.latestPrivatePlan ?? 0,
    }));

  const publishedMinScores2026 = allPlans
    .filter((p) => p.year === 2026 && p.minScoreNum != null)
    .sort((a, b) => (b.minScoreNum ?? 0) - (a.minScoreNum ?? 0) || a.major.localeCompare(b.major, 'zh-CN'))
    .map((p) => ({
      schoolId: p.schoolId,
      school: p.school,
      schoolBadge: p.schoolBadge,
      majorId: p.majorId,
      major: p.major,
      majorCategory: p.majorCategory,
      totalScore: p.examTotalScoreNum,
      minScore: p.minScoreNum,
      minEnglish: p.minEnglishNum,
      minMajorCourse: p.minMajorCourseNum,
      specialMinScore: p.specialMinScoreNum,
      veteranMinScore: p.veteranMinScoreNum,
      planRegular: p.planRegularNum,
      applicants: p.applicantsNum,
      planRatePct: p.planRatePct,
      singleCourseLine: p.examLine,
      sourceUrl: p.scoreSourceUrl,
    }));

  const schoolLines2026 = schools
    .filter((s) => s.isActive2026)
    .map((s) => {
      const sRows = scoresBySchoolId.get(s.id) ?? [];
      const totals = [...new Set(sRows.map((x) => x.totalScore).filter((n) => typeof n === 'number'))].sort((a, b) => a - b);
      return {
        schoolId: s.id,
        school: s.name,
        badge: s.badge,
        type: s.type,
        schoolCategory: s.schoolCategory,
        location: s.location,
        totalScoreText: totals.length ? `${totals.join(' / ')} 分` : '未标注',
        singleCourseLine: s.latestLine ?? '英语≥30，专业课≥卷面30%',
        minScoreRange: s.scoreMinRange2026,
        sourceUrl: s.scoreSourceUrl2026,
      };
    })
    .sort((a, b) => {
      const aHas = a.minScoreRange ? 1 : 0;
      const bHas = b.minScoreRange ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      if ((a.type === '公办') !== (b.type === '公办')) return a.type === '公办' ? -1 : 1;
      return a.school.localeCompare(b.school, 'zh-CN');
    });

  const insights = {
    timeline2027: [
      { step: '01', window: '1月下旬', title: '省教育厅发布工作通知', detail: '公布招生高校名单、报考资格、4类计划框架与考试日期（参照 2026-01-23 发布）' },
      { step: '02', window: '2月底', title: '退役士兵预报名 / 技能免试申请', detail: '符合退役士兵或技能大赛免试条件的考生提前完成资格预审与材料提交' },
      { step: '03', window: '3月中旬', title: '全省统一网报与资格审核', detail: '登录 zsb.e21.cn 填报 1 所高校 1 个专业，平台每日公示报考人数，未过审可更正 1 次' },
      { step: '04', window: '4月中旬', title: '全省统一考试（预计 4月17日）', detail: '上午 9:00—11:00 统考大学英语（100分），下午各校自命题专业课，全科无选择/判断题' },
      { step: '05', window: '5月上中旬', title: '查分、划单科线与拟录取公示', detail: '各校公布单科最低控制线（2026 省控英语≥30分、专业课≥卷面30%），拟录取公示 7 天' },
      { step: '06', window: '6月中旬', title: '未完成计划统一补录', detail: '首轮未录取考生可报 1 个补录专业，按英语成绩从高到低择优录取（2026 补录 4,925 人）' },
    ],
    policyNodes: [
      { year: 2020, direction: '放宽', title: '首次英语全省统考与大幅扩招', detail: '计划跃升至 35,590 人（2019 年的 2.9 倍），首次实行英语统考、补录与专项计划。' },
      { year: 2021, direction: '放宽', title: '院校数达 53 所历史峰值', detail: '总计划增至 41,370 人，公办普通计划达 16,034 人阶段高点（占 42.0%）。' },
      { year: 2022, direction: '调整', title: '退役士兵免文化课改综合考查', detail: '武汉体育学院停招；网报人数飙升至 9.75 万，计划/报名比降至 45.2% 谷底。' },
      { year: 2023, direction: '收紧', title: '网报人数 9.82 万创历史峰值', detail: '武汉纺织大学、武汉轻工大学停招；专项计划扩至防返贫监测对象。' },
      { year: 2024, direction: '收紧', title: '全科取消选择题与判断题', detail: '新增技能大赛免试通道；增加学信网学籍校验；湖北汽车工业学院科技学院停招。' },
      { year: 2025, direction: '收紧', title: '公办持续缩招、技能计划单列', detail: '公办普通计划降至 10,043 人；技能大赛免试计划单列 550 人且不调剂。' },
      { year: 2026, direction: '收紧', title: '首次实行单科最低控制线', detail: '英语 30 分、专业课卷面 30%（各校可上浮）；湖北警官学院停招，院校降至 48 所；补录计划暴增至 4,925 人。' },
    ],
    guidance2027: [
      {
        tag: '公办格局',
        title: '公办竞争仍是核心矛盾',
        body: '公办普通计划已由 2021 年 16,034 人降至 2026 年 8,704 人（-45.7%），占比仅 19.3%；2026 年公办普通计划/报名比约 32.4%，远严于总量口径。',
      },
      {
        tag: '总量走势',
        title: '总计划/报名比回升，但增量在民办与独立学院',
        body: '网报人数由 2023 年 9.82 万连降三年至 2026 年 7.50 万（-23.6%），2026 全口径计划/报名比升至 69.4%；民办与独立学院承担 80.7% 普通计划，需提前核对学费与住宿综合预算。',
      },
      {
        tag: '单科门槛',
        title: '英语与专业课“双过线”成硬约束',
        body: '2026 年首次要求录取前公布单科最低控制线（英语 30 分、专业课卷面 30%，各校可上浮），且全科禁设选择题、判断题，英语薄弱考生不可只押总分。',
      },
      {
        tag: '志愿机制',
        title: '单志愿规则下精准择校最关键',
        body: '湖北专升本首轮每生仅限报 1 所高校 1 个专业；网报期间平台每日公布各专业实时报名人数，提前锁定 2—3 所同考科目备选院校更从容。',
      },
      {
        tag: '补录机会',
        title: '补录按英语单科成绩择优录取',
        body: '2026 年普通考生补录计划达 4,925 人（民办占九成），补录只看英语统考成绩排序；即使首轮冲刺公办失利，高分英语仍能保留民办补录兜底机会。',
      },
      {
        tag: '免试专项',
        title: '专项、退役与技能免试通道已定型',
        body: '专项计划先于普通考生录取（未录可转普通）；退役士兵免文化课改综合考查；符合技能大赛免试获奖条件者单列计划直接免试，应优先核验资格。',
      },
    ],
    csTrend,
    topMajors2026,
    scores2026: {
      publishedMinScores: publishedMinScores2026,
      schoolLines: schoolLines2026,
    },
  };

  return { annual, insights };
}
