import { isComputingMajor } from '../../lib/zsb/major-topics.mjs';
// 年度总表与 2027 备考洞察聚合模块。
import { cleanText, parseNum } from './helpers.mjs';

const sumField = (rows, field) => rows.reduce((sum, row) => sum + (row[field] ?? 0), 0);

/** 核对年度、院校和专业三个层级，保留各自来源，标明未拆分的计划和缺失的网报数据。 */
function annualBreakdown(year, rows, schoolRows, annual) {
  const notes = [];
  const planRegular = parseNum(annual.planRegular);
  const applicantsRegular = parseNum(annual.applicantsRegular);
  const publicRows = rows.filter((p) => p.type === '公办');
  const privateRows = rows.filter((p) => p.type !== '公办');
  let pubReg = publicRows.length ? sumField(publicRows, 'planRegularNum') : null;
  const priReg = privateRows.length ? sumField(privateRows, 'planRegularNum') : null;
  if (year === 2020) {
    const special = schoolRows.filter((s) => s.type === '公办').reduce(
      (s, r) => s + Number(r.note?.match(/建档立卡专项(\d+)人/)?.[1] ?? 0), 0,
    );
    // 仅当校级专项合计和年度明细均吻合时，才能从混合计划中扣除专项。
    const regular = sumField(publicRows, 'planTotalNum') - special;
    pubReg = special === parseNum(annual.planSpecial) && regular + priReg === planRegular ? regular : null;
    notes.push(pubReg == null
      ? '公办专业未分列普通与建档立卡专项，无法单独统计普通计划。'
      : `公办专业未分列普通与建档立卡专项。公办普通计划按分专业合计扣除学校公布的 ${special} 个专项名额计算。`);
  }
  const regSum = pubReg != null && priReg != null ? pubReg + priReg : null;
  if (regSum != null && planRegular != null && regSum !== planRegular) {
    notes.push(`分专业普通计划合计 ${regSum} 人，与年度汇总 ${planRegular} 人不同。公民办占比按分专业数据计算。`);
  }
  const majorTotal = sumField(rows, 'planTotalNum');
  const annualTotal = parseNum(annual.planTotal);
  if (majorTotal && annualTotal != null && majorTotal !== annualTotal) {
    notes.push(`分专业计划合计 ${majorTotal} 人，与年度总计划 ${annualTotal} 人不同。`);
  }
  const schoolTotal = schoolRows.reduce((s, r) => s + (parseNum(r.plan) ?? 0), 0);
  if (schoolTotal && annualTotal != null && schoolTotal !== annualTotal) {
    const scope = schoolTotal === planRegular ? '（仅普通）'
      : schoolTotal + parseNum(annual.planSkill) === annualTotal ? '（不含技能免试）' : '';
    notes.push(`各校计划合计 ${schoolTotal} 人${scope}。`);
  }
  if (year === 2026) {
    notes.push('年度与学校汇总来源不同，退役和技能免试名额部分未分到专业。报名人数截至 3 月 13 日 12 时，未含技能免试。');
  }
  const applicants = sumField(rows, 'applicantsNum');
  if (applicants && applicantsRegular != null && applicants !== applicantsRegular) {
    notes.push(`有记录的专业普通报名合计 ${applicants} 人，年度汇总为 ${applicantsRegular} 人。`);
  }
  return {
    planRegularPublic: pubReg,
    planRegularPrivate: priReg,
    publicSharePct: regSum > 0 ? Math.round((pubReg / regSum) * 1000) / 10 : null,
    dataNote: notes.join(' ') || null,
  };
}

export function buildAnnualAndInsights({
  meta,
  annualRaw,
  schoolsRaw,
  policyByYear,
  allPlans,
  schools,
  majors,
  scoresBySchoolId,
}) {
  const plansByYear = Object.groupBy(allPlans, (p) => p.year);
  const schoolsByYear = Object.groupBy(schoolsRaw, (s) => s.year);
  const annual = annualRaw
    .map((r) => {
      const year = Number(r.year);
      const pol = policyByYear.get(year)?.policy ?? null;
      const planTotal = parseNum(r.planTotal);
      const applicantsTotal = parseNum(r.applicantsTotal);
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
        ...annualBreakdown(year, plansByYear[year] ?? [], schoolsByYear[year] ?? [], r),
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

  const csTrend = meta.majorYears.map((y) => {
    const yearRows = plansByYear[y] ?? [];
    const rows = yearRows.filter((p) => isComputingMajor(p.major));
    const regAll = sumField(yearRows, 'planRegularNum');
    const csReg = rows.some((r) => r.planRegularNum == null) ? null : sumField(rows, 'planRegularNum');
    return {
      year: y,
      rows: rows.length,
      schools: new Set(rows.map((r) => r.schoolId)).size,
      planRegular: csReg,
      sharePct: csReg != null && regAll > 0 ? Math.round((csReg / regAll) * 1000) / 10 : null,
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
      const partial = plansByYear[2026].some((row) => row.schoolId === s.id && row.examTotalScoreNum == null);
      return {
        schoolId: s.id,
        school: s.name,
        badge: s.badge,
        type: s.type,
        schoolCategory: s.schoolCategory,
        location: s.location,
        totalScoreText: totals.length ? `${totals.join(' / ')} 分${partial ? '（部分）' : ''}` : '未列明',
        singleCourseLine: s.latestLine ?? '未公布',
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
      { step: '01', window: '1 月下旬', title: '留意省级通知与学校简章', detail: '2026 年省级通知于 1 月 23 日公布。先确认招生院校、报考资格、考生类别与考试日期。' },
      { step: '02', window: '2 月下旬', title: '退役预报名与技能免试申请', detail: '2026 年两类考生均在 2 月 25—28 日办理。提前准备退役证明或获奖材料，并核对资格要求。' },
      { step: '03', window: '3 月中旬', title: '填报志愿与资格审核', detail: '2026 年普通与专项考生于 3 月 10—13 日报名，限报一所院校的一个专业。提交后请及时查看审核结果。' },
      { step: '04', window: '4 月中旬', title: '参加考试或综合考查', detail: '2026 年 4 月 17 日上午统考英语，专业课与退役考生综合考查由学校安排在同一天。具体时间以当年准考证为准。' },
      { step: '05', window: '5 月', title: '查分、申请复核与查看公示', detail: '2026 年要求各校在正式录取前公布单科最低控制线。留意各校成绩复核时限和拟录取名单。' },
      { step: '06', window: '6 月中旬', title: '查看补录专业与报名资格', detail: '2026 年补录报名时间为 6 月 10—12 日。普通考生按简章规定和英语成绩排序，退役考生按学校综合评价择优录取。' },
    ],
    policyNodes: [
      { year: 2020, direction: '放宽', title: '英语实行全省统考', detail: '总计划由 12,290 人增至 35,590 人，开始实行补录与专项计划。' },
      { year: 2021, direction: '放宽', title: '招生院校增至 53 所', detail: '总计划为 41,370 人。公办普通计划为 16,034 人，占普通计划的 42.0%。' },
      { year: 2022, direction: '调整', title: '退役士兵免文化课，改为综合考查', detail: '普通计划 39,204 人，普通报名 89,607 人，计划报名比为 43.8%。' },
      { year: 2023, direction: '收紧', title: '专项计划扩大覆盖范围', detail: '防止返贫监测对象纳入专项计划。全省报名总人数为 98,155 人。' },
      { year: 2024, direction: '收紧', title: '各科取消选择题与判断题', detail: '新增技能大赛免试通道，报名时增加学信网学籍校验。' },
      { year: 2025, direction: '收紧', title: '技能大赛免试计划单列', detail: '技能大赛免试计划单列 550 人。公办普通计划降至 10,043 人。' },
      { year: 2026, direction: '收紧', title: '录取前须公布单科最低控制线', detail: '各校按科目公布分数要求。全省有 48 所招生院校，补录计划为 4,925 人。' },
    ],
    guidance2027: [
      {
        tag: '公办格局',
        title: '公办竞争仍是核心矛盾',
        body: '公办普通计划已由 2021 年 16,034 人降至 2026 年 8,704 人（-45.7%），占比仅 19.3%；2026 年公办普通计划/报名比约 32.4%，远严于总量口径。',
      },
      {
        tag: '总量走势',
        title: '总计划/报名比回升，但增量在民办',
        body: '网报人数由 2023 年 9.82 万连降三年至 2026 年 7.50 万（-23.6%），2026 全口径计划/报名比升至 69.4%；民办承担 80.7% 普通计划，需提前核对学费与住宿综合预算。',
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
      majorChoices: majors.filter((m) => m.isActive2026).map((m) => ({ label: m.name, value: m.id }))
        .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN')),
      publishedMinScores: publishedMinScores2026,
      schoolLines: schoolLines2026,
    },
  };

  return { annual, insights };
}
