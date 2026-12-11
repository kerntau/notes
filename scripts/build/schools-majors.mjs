// 院校、本科专业、分专业计划与变迁聚合模块（完整保留既有统计口径并融入 53 校档案热字段）。
import {
  cleanBookText,
  cleanCourseShort,
  cleanText,
  majorCategory,
  normMatchKey,
  normalizeMajorCode,
  parseNum,
} from './helpers.mjs';

/** 解析院校备注中的分项计划（如 "普通570+专项167+技能23+退役40=800人"）。 */
function parseSchoolNoteTracks(note) {
  if (!note) return {};
  const pick = (re) => {
    const m = String(note).match(re);
    return m ? Number(m[1]) : null;
  };
  return {
    regular: pick(/普通(?:考生)?\s*(\d+)/),
    special: pick(/专项(?:计划)?\s*(\d+)/),
    veteran: pick(/退役(?:士兵)?\s*(\d+)/),
    skill: pick(/技能(?:免试)?\s*(\d+)/),
    applicantsRegular: pick(/普通考生报名\s*(\d+)/),
    applicantsVeteran: pick(/退役士兵报名\s*(\d+)/),
  };
}

const addNum = (a, b) => {
  const ha = typeof a === 'number';
  const hb = typeof b === 'number';
  return !ha && !hb ? null : (ha ? a : 0) + (hb ? b : 0);
};

const extractBookTitles = (raw) => {
  if (!raw) return [];
  const hits = [...String(raw).matchAll(/《([^》]+)》/g)]
    .map((m) =>
      m[1]
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/第[一二三四五六七八九十\d]+版/g, '')
        .replace(/[\s\u3000·\-—]/g, '')
        .toLowerCase(),
    )
    .filter((t) => t.length >= 2);
  return [...new Set(hits)];
};

function generalizeLine(line) {
  const cleaned = String(line).replace(/大学英语/g, '英语').trim();
  const parts = cleaned.split(/[，,；;]/).map((p) => p.trim()).filter(Boolean);
  const engParts = [];
  const profThresholds = [];
  let volumeNote = '';
  for (const part of parts) {
    const volMatch = part.match(/[（(]([^）)]*分卷[^）)]*)[）)]/);
    if (volMatch && !volumeNote) volumeNote = volMatch[1];
    const core = part.replace(/[（(][^）)]*[）)]/g, '').trim();
    if (/^英语/.test(core)) {
      engParts.push(core);
    } else {
      const m = core.match(/≥\s*(\d+(?:\.\d+)?)/);
      if (m) profThresholds.push(Number(m[1]));
    }
  }
  if (engParts.length && profThresholds.length) {
    const minP = Math.min(...profThresholds);
    const maxP = Math.max(...profThresholds);
    const profText =
      profThresholds.length >= 2 && minP === maxP
        ? `专业课各≥${minP}`
        : minP === maxP
          ? `专业课≥${minP}`
          : `专业课≥${minP}—${maxP}`;
    return `${engParts[0]}，${profText}${volumeNote ? `（${volumeNote}）` : ''}`;
  }
  return cleaned;
}

export function buildEntitiesAndPlans({
  schoolsRaw,
  plansRaw,
  examsRaw,
  transitionsRaw,
  majorApplicantsMap,
  scores2026Raw,
  badgeManifest,
  schoolNames,
  schoolIdByName,
  majorIdByName,
  canonicalSchool,
  profileHotById,
}) {
  const schoolYearInfo = new Map();
  for (const r of schoolsRaw) {
    const canonical = canonicalSchool(r.school);
    const id = schoolIdByName.get(canonical);
    schoolYearInfo.set(`${r.year}|${id}`, {
      type: cleanText(r.type),
      location: cleanText(r.location),
      authority: cleanText(r.authority),
      majorsCount: parseNum(r.majorsCount),
      planNum: parseNum(r.plan),
      applicantsNum: parseNum(r.applicants),
      admittedNum: parseNum(r.admitted),
      admitRateNum: parseNum(r.admitRate),
      line: cleanText(r.line),
      tuition: cleanText(r.tuition),
      note: cleanText(r.note),
      rawName: String(r.school ?? '').trim(),
    });
  }

  const examByKey = new Map();
  for (const e of examsRaw) {
    const sid = schoolIdByName.get(canonicalSchool(e.school));
    const major = String(e.major ?? '').trim();
    if (!sid || !major) continue;
    examByKey.set(`${Number(e.year)}|${sid}|${major}`, {
      publicCourse: cleanText(e.publicCourse),
      course1: cleanText(e.course1),
      course2: cleanText(e.course2),
      books: cleanText(e.books),
      totalScoreNum: parseNum(e.totalScore),
      questionLimit: cleanText(e.questionLimit),
      line: cleanText(e.line),
    });
  }

  const scoreByKey = new Map();
  const scoresBySchoolId = new Map();
  for (const s of scores2026Raw) {
    const year = Number(s.year) || 2026;
    const school = canonicalSchool(s.school);
    const schoolId = schoolIdByName.get(school) ?? null;
    const major = String(s.major ?? '').trim();
    if (!school || !major) continue;
    const rec = {
      year,
      school,
      schoolId,
      major,
      totalScore: typeof s.totalScore === 'number' && Number.isFinite(s.totalScore) ? s.totalScore : null,
      regularMinScore: typeof s.regularMinScore === 'number' && Number.isFinite(s.regularMinScore) ? s.regularMinScore : null,
      regularMinEnglish: typeof s.regularMinEnglish === 'number' && Number.isFinite(s.regularMinEnglish) ? s.regularMinEnglish : null,
      regularMinMajorCourse: typeof s.regularMinMajorCourse === 'number' && Number.isFinite(s.regularMinMajorCourse) ? s.regularMinMajorCourse : null,
      regularAdmitted: typeof s.regularAdmitted === 'number' && Number.isFinite(s.regularAdmitted) ? s.regularAdmitted : null,
      specialMinScore: typeof s.specialMinScore === 'number' && Number.isFinite(s.specialMinScore) ? s.specialMinScore : null,
      specialAdmitted: typeof s.specialAdmitted === 'number' && Number.isFinite(s.specialAdmitted) ? s.specialAdmitted : null,
      veteranMinScore: typeof s.veteranMinScore === 'number' && Number.isFinite(s.veteranMinScore) ? s.veteranMinScore : null,
      suppMinScore: typeof s.suppMinScore === 'number' && Number.isFinite(s.suppMinScore) ? s.suppMinScore : null,
      singleCourseLine: cleanText(s.singleCourseLine),
      sourceUrl: cleanText(s.sourceUrl),
      note: cleanText(s.note),
    };
    scoreByKey.set(`${year}|${normMatchKey(school)}|${normMatchKey(major)}`, rec);
    if (schoolId) {
      if (!scoresBySchoolId.has(schoolId)) scoresBySchoolId.set(schoolId, []);
      scoresBySchoolId.get(schoolId).push(rec);
    }
  }

  const mergedPlanMap = new Map();
  for (const r of plansRaw) {
    const year = Number(r.year);
    const school = canonicalSchool(r.school);
    const schoolId = schoolIdByName.get(school);
    const major = String(r.major ?? '').trim();
    const majorId = majorIdByName.get(major);
    if (!schoolId || !majorId) continue;

    const sy = schoolYearInfo.get(`${year}|${schoolId}`);
    const prof = profileHotById.get(schoolId) ?? null;
    const key = `${year}|${schoolId}|${majorId}`;
    const prev = mergedPlanMap.get(key);
    const total = parseNum(r.planTotal);
    const reg = parseNum(r.planRegular);
    const spec = parseNum(r.planSpecial);
    const vet = parseNum(r.planVeteran);
    const skill = parseNum(r.planSkill);
    const tuitionNum = parseNum(r.tuition);
    const rawApplicants = parseNum(r.applicants);
    const lookupApplicants = majorApplicantsMap[`${year}|${normMatchKey(school)}|${normMatchKey(major)}`] ?? null;
    const applicantsNum = rawApplicants ?? lookupApplicants;
    const applicantsSource = rawApplicants != null
      ? (/官方|简章|省厅|教育厅|院校/.test(String(r.sourceType ?? '')) ? 'official' : 'third_party')
      : lookupApplicants != null
        ? 'third_party'
        : null;
    const sc = scoreByKey.get(`${year}|${normMatchKey(school)}|${normMatchKey(major)}`) ?? null;
    const admittedNum = parseNum(r.admitted) ?? sc?.regularAdmitted ?? null;
    const minScoreNum = parseNum(r.minScore) ?? sc?.regularMinScore ?? null;
    const rawType = cleanText(r.type) ?? sy?.type ?? (prof?.schoolCategory === '公办' ? '公办' : '民办');
    const schoolCategory = prof?.schoolCategory ?? (rawType === '公办' ? '公办' : '民办');

    if (!prev) {
      const ex = examByKey.get(`${year}|${schoolId}|${major}`);
      const badgeFile = badgeManifest[schoolId] ?? null;
      const normCode = normalizeMajorCode(r.code, major);
      mergedPlanMap.set(key, {
        year,
        school,
        schoolId,
        schoolBadge: badgeFile ? `/badges/${badgeFile}` : null,
        type: rawType,
        schoolCategory,
        schoolDormFeeRange: prof?.dormFeeRange ?? null,
        location: sy?.location ?? null,
        major,
        majorId,
        code: normCode,
        majorCategory: majorCategory(normCode),
        planTotalNum: total,
        planRegularNum: reg,
        planSpecialNum: spec,
        planVeteranNum: vet,
        planSkillNum: skill,
        applicantsNum,
        applicantsSource,
        admittedNum,
        specialAdmittedNum: sc?.specialAdmitted ?? null,
        minScoreNum,
        minEnglishNum: sc?.regularMinEnglish ?? null,
        minMajorCourseNum: sc?.regularMinMajorCourse ?? null,
        specialMinScoreNum: sc?.specialMinScore ?? null,
        veteranMinScoreNum: sc?.veteranMinScore ?? null,
        suppMinScoreNum: sc?.suppMinScore ?? null,
        tuition: cleanText(r.tuition),
        tuitionNum,
        scope: cleanText(r.scope),
        sourceType: cleanText(r.sourceType),
        sourceUrl: cleanText(r.sourceUrl),
        note: cleanText(r.note),
        examPublicCourse: ex?.publicCourse ?? null,
        examCourse1: cleanBookText(ex?.course1),
        examCourse2: cleanBookText(ex?.course2),
        examBooks: cleanBookText(ex?.books) ?? cleanBookText(r.books),
        examTotalScoreNum: ex?.totalScoreNum ?? sc?.totalScore ?? null,
        examQuestionLimit: ex?.questionLimit ?? null,
        examLine: sc?.singleCourseLine ?? ex?.line ?? null,
        scoreNote: sc?.note ?? null,
        scoreSourceUrl: sc?.sourceUrl ?? null,
      });
    } else {
      prev.planTotalNum = addNum(prev.planTotalNum, total);
      prev.planRegularNum = addNum(prev.planRegularNum, reg);
      prev.planSpecialNum = addNum(prev.planSpecialNum, spec);
      prev.planVeteranNum = addNum(prev.planVeteranNum, vet);
      prev.planSkillNum = addNum(prev.planSkillNum, skill);
      if (prev.applicantsNum == null && applicantsNum != null) {
        prev.applicantsNum = applicantsNum;
        prev.applicantsSource = applicantsSource;
      }
      if (prev.admittedNum == null && admittedNum != null) prev.admittedNum = admittedNum;
      if (prev.minScoreNum == null && minScoreNum != null) prev.minScoreNum = minScoreNum;
      if (prev.specialAdmittedNum == null && sc?.specialAdmitted != null) prev.specialAdmittedNum = sc.specialAdmitted;
      if (prev.minEnglishNum == null && sc?.regularMinEnglish != null) prev.minEnglishNum = sc.regularMinEnglish;
      if (prev.minMajorCourseNum == null && sc?.regularMinMajorCourse != null) prev.minMajorCourseNum = sc.regularMinMajorCourse;
      if (prev.specialMinScoreNum == null && sc?.specialMinScore != null) prev.specialMinScoreNum = sc.specialMinScore;
      if (prev.veteranMinScoreNum == null && sc?.veteranMinScore != null) prev.veteranMinScoreNum = sc.veteranMinScore;
      if (prev.suppMinScoreNum == null && sc?.suppMinScore != null) prev.suppMinScoreNum = sc.suppMinScore;
      if (prev.examTotalScoreNum == null && sc?.totalScore != null) prev.examTotalScoreNum = sc.totalScore;
      if (!prev.examLine && sc?.singleCourseLine) prev.examLine = sc.singleCourseLine;
      if (!prev.scoreNote && sc?.note) prev.scoreNote = sc.note;
      if (!prev.scoreSourceUrl && sc?.sourceUrl) prev.scoreSourceUrl = sc.sourceUrl;
      if (!prev.scope) prev.scope = cleanText(r.scope);
      if (!prev.sourceUrl) prev.sourceUrl = cleanText(r.sourceUrl);
      if (!prev.note) prev.note = cleanText(r.note);
      if (prev.tuitionNum == null && tuitionNum != null) {
        prev.tuitionNum = tuitionNum;
        prev.tuition = cleanText(r.tuition);
      }
    }
  }
  const allPlans = [...mergedPlanMap.values()];

  const pairHistoryMap = new Map();
  const pairExamHistoryMap = new Map();
  for (const p of allPlans) {
    const k = `${p.schoolId}::${p.majorId}`;
    if (!pairHistoryMap.has(k)) pairHistoryMap.set(k, []);
    const entry = { year: p.year, total: p.planTotalNum, regular: p.planRegularNum };
    if (p.applicantsNum != null) entry.applicants = p.applicantsNum;
    if (p.admittedNum != null) entry.admitted = p.admittedNum;
    if (p.minScoreNum != null) entry.minScore = p.minScoreNum;
    pairHistoryMap.get(k).push(entry);

    const courses = [cleanCourseShort(p.examCourse1), cleanCourseShort(p.examCourse2)].filter(Boolean);
    if (courses.length > 0) {
      if (!pairExamHistoryMap.has(k)) pairExamHistoryMap.set(k, []);
      pairExamHistoryMap.get(k).push({
        year: p.year,
        courses,
        courseKey: [...courses].sort((a, b) => a.localeCompare(b, 'zh-CN')).join('|'),
        bookTitles: extractBookTitles(p.examBooks),
      });
    }
  }
  for (const arr of pairHistoryMap.values()) arr.sort((a, b) => a.year - b.year);
  for (const arr of pairExamHistoryMap.values()) arr.sort((a, b) => a.year - b.year);

  for (const p of allPlans) {
    const sy = schoolYearInfo.get(`${p.year}|${p.schoolId}`);
    const noteTracks = parseSchoolNoteTracks(sy?.note);
    const pairKey = `${p.schoolId}::${p.majorId}`;
    p.history = pairHistoryMap.get(pairKey) ?? [];

    const examHist = (pairExamHistoryMap.get(pairKey) ?? []).filter((e) => e.year <= p.year);
    const curExam = examHist.find((e) => e.year === p.year) ?? null;
    const prevExams = examHist.filter((e) => e.year < p.year);
    if (curExam && prevExams.length > 0) {
      const prev = prevExams[prevExams.length - 1];
      if (curExam.courseKey !== prev.courseKey) {
        p.examStability = 'course_changed';
        p.examStabilityNote = `较 ${prev.year} 年更换专业课（原：${prev.courses.join(' + ')}）`;
      } else {
        let streak = 1;
        for (let i = prevExams.length - 1; i >= 0; i -= 1) {
          if (prevExams[i].courseKey === curExam.courseKey) streak += 1;
          else break;
        }
        const hasBookOverlap =
          curExam.bookTitles.length === 0 ||
          prev.bookTitles.length === 0 ||
          curExam.bookTitles.some((t) => prev.bookTitles.some((pt) => pt === t || pt.includes(t) || t.includes(pt)));
        if (!hasBookOverlap) {
          p.examStability = 'book_changed';
          p.examStabilityNote = `专业课连续 ${streak} 年一致，但 ${p.year} 年更换参考教材`;
        } else {
          p.examStability = 'stable';
          p.examStabilityNote = streak >= 3 ? `近 ${streak} 年专业课稳定` : `连续 ${streak} 年专业课一致`;
        }
      }
    } else if (curExam && p.history.length === 1 && p.year >= 2023) {
      p.examStability = 'new';
      p.examStabilityNote = `${p.year} 年新增招生，暂无往年科目对照`;
    } else {
      p.examStability = null;
      p.examStabilityNote = null;
    }

    const basePlan = p.planRegularNum ?? p.planTotalNum;
    if (basePlan != null && basePlan > 0 && p.applicantsNum != null && p.applicantsNum > 0) {
      p.planRatePct = Math.round((basePlan / p.applicantsNum) * 1000) / 10;
      p.applyRatio = Math.round((p.applicantsNum / basePlan) * 100) / 100;
    } else {
      p.planRatePct = null;
      p.applyRatio = null;
    }
    if (noteTracks.regular != null && noteTracks.applicantsRegular != null && noteTracks.applicantsRegular > 0) {
      p.schoolPlanRate = Math.round((noteTracks.regular / noteTracks.applicantsRegular) * 1000) / 10;
    } else if (sy?.planNum != null && sy?.applicantsNum != null && sy.applicantsNum > 0) {
      p.schoolPlanRate = Math.round((sy.planNum / sy.applicantsNum) * 1000) / 10;
    } else {
      p.schoolPlanRate = null;
    }
  }

  // 院校变迁
  const transitions = transitionsRaw
    .map((t, idx) => {
      const canon = canonicalSchool(t.school);
      const schoolId = schoolIdByName.get(canon) ?? null;
      const badgeFile = schoolId ? (badgeManifest[schoolId] ?? null) : null;
      return {
        id: `tr_${idx + 1}`,
        school: canon,
        rawSchool: String(t.school ?? '').trim(),
        schoolId,
        schoolBadge: badgeFile ? `/badges/${badgeFile}` : null,
        year: Number(t.year) || null,
        event: cleanText(t.event) ?? '其他',
        detail: cleanText(t.detail) ?? '',
      };
    })
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.school.localeCompare(b.school, 'zh-CN'));

  const transitionsBySchool = new Map();
  for (const tr of transitions) {
    if (!tr.schoolId) continue;
    if (!transitionsBySchool.has(tr.schoolId)) transitionsBySchool.set(tr.schoolId, []);
    transitionsBySchool.get(tr.schoolId).push({ year: tr.year, event: tr.event, detail: tr.detail });
  }

  // 聚合院校实体
  const schoolAgg = new Map();
  for (const name of schoolNames) {
    const id = schoolIdByName.get(name);
    const badgeFile = badgeManifest[id] ?? null;
    schoolAgg.set(id, {
      id,
      name,
      badge: badgeFile ? `/badges/${badgeFile}` : null,
      aliases: new Set(),
      years: new Set(),
      majors: new Set(),
      type: null,
      location: null,
      authority: null,
      planByYear: {},
      applicantsByYear: {},
      admitRateByYear: {},
      planTotal: 0,
    });
  }

  for (const r of schoolsRaw) {
    const canonical = canonicalSchool(r.school);
    const id = schoolIdByName.get(canonical);
    const e = schoolAgg.get(id);
    if (!e) continue;
    const raw = String(r.school ?? '').trim();
    if (raw && raw !== canonical) e.aliases.add(raw);
    const y = Number(r.year);
    e.years.add(y);
    if (cleanText(r.type)) e.type = cleanText(r.type);
    if (cleanText(r.location)) e.location = cleanText(r.location);
    if (cleanText(r.authority)) e.authority = cleanText(r.authority);
    const p = parseNum(r.plan);
    if (p !== null) {
      e.planTotal += p;
      e.planByYear[y] = (e.planByYear[y] ?? 0) + p;
    }
    const app = parseNum(r.applicants);
    if (app !== null) e.applicantsByYear[y] = app;
    const rate = parseNum(r.admitRate);
    if (rate !== null) e.admitRateByYear[y] = rate;
  }

  for (const p of allPlans) {
    const e = schoolAgg.get(p.schoolId);
    if (!e) continue;
    e.years.add(p.year);
    e.majors.add(p.major);
    if (!e.type && p.type) e.type = p.type;
    if (!e.location && p.location) e.location = p.location;
    if (e.planByYear[p.year] == null && p.planTotalNum != null) {
      e.planByYear[p.year] = (e.planByYear[p.year] ?? 0) + p.planTotalNum;
    }
  }

  const schools = [...schoolAgg.values()].map((e) => {
    const years = [...e.years].sort((a, b) => a - b);
    const lastYear = years[years.length - 1] ?? null;
    const isActive2026 = lastYear === 2026;
    const syLatest = lastYear ? schoolYearInfo.get(`${lastYear}|${e.id}`) : null;
    const latestPlans = lastYear ? allPlans.filter((p) => p.schoolId === e.id && p.year === lastYear) : [];
    const prof = profileHotById.get(e.id) ?? null;

    const tuitions = latestPlans.map((p) => p.tuitionNum).filter((n) => typeof n === 'number' && n > 0);
    const tuitionRange = tuitions.length ? [Math.min(...tuitions), Math.max(...tuitions)] : null;

    const dormFeeRange = prof?.dormFeeRange ?? null;
    let estimatedAnnualCostRange = null;
    if (tuitionRange && dormFeeRange) {
      estimatedAnnualCostRange = [tuitionRange[0] + dormFeeRange[0], tuitionRange[1] + dormFeeRange[1]];
    } else if (tuitionRange) {
      estimatedAnnualCostRange = [tuitionRange[0], tuitionRange[1]];
    }

    const noteTracks = parseSchoolNoteTracks(syLatest?.note);
    const sumField = (k) => {
      const vals = latestPlans.map((p) => p[k]).filter((n) => typeof n === 'number');
      return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
    };

    const latestPlan = lastYear ? (e.planByYear[lastYear] ?? null) : null;
    const latestApplicants = lastYear ? (e.applicantsByYear[lastYear] ?? null) : null;
    const latestPlanRegular = noteTracks.regular ?? sumField('planRegularNum');
    const latestPlanSpecial = noteTracks.special ?? sumField('planSpecialNum');
    const latestPlanVeteran = noteTracks.veteran ?? sumField('planVeteranNum');
    const latestPlanSkill = noteTracks.skill ?? sumField('planSkillNum');

    let latestPlanRate = null;
    let latestApplyRatio = null;
    if (noteTracks.regular != null && noteTracks.applicantsRegular != null && noteTracks.applicantsRegular > 0) {
      latestPlanRate = Math.round((noteTracks.regular / noteTracks.applicantsRegular) * 1000) / 10;
      latestApplyRatio = Math.round((noteTracks.applicantsRegular / Math.max(1, noteTracks.regular)) * 100) / 100;
    } else if (latestPlan != null && latestApplicants != null && latestApplicants > 0) {
      latestPlanRate = Math.round((latestPlan / latestApplicants) * 1000) / 10;
      latestApplyRatio = Math.round((latestApplicants / Math.max(1, latestPlan)) * 100) / 100;
    }

    const schoolScoreList = scoresBySchoolId.get(e.id) ?? [];
    const schoolMinScores = schoolScoreList.map((s) => s.regularMinScore).filter((n) => typeof n === 'number');
    const scoreMinRange2026 = schoolMinScores.length ? [Math.min(...schoolMinScores), Math.max(...schoolMinScores)] : null;
    const uniqueScoreLines = [...new Set(schoolScoreList.map((s) => s.singleCourseLine).filter(Boolean))];

    let scoreLine2026 = null;
    if (uniqueScoreLines.length === 1) {
      scoreLine2026 = uniqueScoreLines[0];
    } else if (uniqueScoreLines.length > 1) {
      const genSet = [...new Set(uniqueScoreLines.map(generalizeLine))];
      if (genSet.length === 1) {
        scoreLine2026 = `${genSet[0]}（按各专业科目划定）`;
      } else {
        const engNums = uniqueScoreLines
          .map((l) => l.match(/英语\s*≥\s*(\d+(?:\.\d+)?)/)?.[1])
          .filter(Boolean)
          .map(Number);
        const profNums = uniqueScoreLines.flatMap((l) =>
          l
            .split(/[，,；;]/)
            .filter((seg) => !/英语/.test(seg))
            .map((seg) => seg.match(/≥\s*(\d+(?:\.\d+)?)/)?.[1])
            .filter(Boolean)
            .map(Number),
        );
        const engLabel = engNums.length
          ? (Math.min(...engNums) === Math.max(...engNums) ? `英语≥${Math.min(...engNums)}` : `英语≥${Math.min(...engNums)}—${Math.max(...engNums)}`)
          : '英语≥30';
        const profLabel = profNums.length
          ? (Math.min(...profNums) === Math.max(...profNums)
              ? `专业课≥${Math.min(...profNums)}`
              : `专业课≥${Math.min(...profNums)}—${Math.max(...profNums)}（按卷面分值划定）`)
          : '专业课按卷面30%划定';
        scoreLine2026 = `${engLabel}，${profLabel}（各专业详见明细）`;
      }
    }
    const scoreSourceUrl2026 = schoolScoreList.find((s) => s.sourceUrl)?.sourceUrl ?? null;
    const scoreNote2026 = schoolScoreList.find((s) => s.note)?.note ?? null;

    const prevYear = years.length >= 2 ? years[years.length - 2] : null;
    const prevYearPlans = prevYear ? allPlans.filter((p) => p.schoolId === e.id && p.year === prevYear) : [];
    let latestChanges = null;
    if (lastYear && prevYear && prevYear === lastYear - 1) {
      const prevPlanTotal = e.planByYear[prevYear] ?? null;
      const planDelta = latestPlan != null && prevPlanTotal != null ? latestPlan - prevPlanTotal : null;
      const planDeltaPct =
        planDelta != null && prevPlanTotal && prevPlanTotal > 0
          ? Math.round((planDelta / prevPlanTotal) * 1000) / 10
          : null;
      const prevByMajor = new Map(prevYearPlans.map((p) => [p.majorId, p]));
      const curByMajor = new Map(latestPlans.map((p) => [p.majorId, p]));
      let expandedMajors = 0;
      let shrunkMajors = 0;
      const addedMajors = [];
      const removedMajors = [];
      for (const cur of latestPlans) {
        const prev = prevByMajor.get(cur.majorId);
        if (!prev) {
          addedMajors.push(cur.major);
        } else {
          const curN = cur.planRegularNum ?? cur.planTotalNum;
          const prevN = prev.planRegularNum ?? prev.planTotalNum;
          if (curN != null && prevN != null) {
            if (curN > prevN) expandedMajors += 1;
            else if (curN < prevN) shrunkMajors += 1;
          }
        }
      }
      for (const prev of prevYearPlans) {
        if (!curByMajor.has(prev.majorId)) removedMajors.push(prev.major);
      }
      const examChangedMajors = latestPlans.filter(
        (p) => p.examStability === 'course_changed' || p.examStability === 'book_changed',
      ).length;
      latestChanges = {
        prevYear,
        planDelta,
        planDeltaPct,
        expandedMajors,
        shrunkMajors,
        addedMajors,
        removedMajors,
        examChangedMajors,
      };
    }

    return {
      id: e.id,
      name: e.name,
      badge: e.badge,
      aliases: [...e.aliases].sort(),
      shortAliases: prof?.shortAliases ?? [],
      years,
      firstYear: years[0] ?? null,
      lastYear,
      isActive2026,
      type: e.type,
      schoolCategory: prof?.schoolCategory ?? (e.type === '公办' ? '公办' : '民办'),
      location: e.location,
      authority: e.authority,
      founded: prof?.founded ?? null,
      tagline: prof?.tagline ?? null,
      website: prof?.website ?? null,
      zsbWebsite: prof?.zsbWebsite ?? null,
      admissionsPhone: prof?.admissionsPhone ?? null,
      phoneHours: prof?.phoneHours ?? null,
      address: prof?.address ?? null,
      dormFeeRange,
      dormSummary: prof?.dormSummary ?? null,
      estimatedAnnualCostRange,
      applicationFee: prof?.applicationFee ?? null,
      highlights: prof?.highlights ?? [],
      topWarnings: prof?.topWarnings ?? [],
      profileConfidence: prof?.profileConfidence ?? null,
      sourcesCount: prof?.sourcesCount ?? 0,
      majorCount: e.majors.size,
      latestMajorCount: syLatest?.majorsCount ?? latestPlans.length,
      planTotal: Math.round(e.planTotal),
      latestPlan,
      latestPlanRegular,
      latestPlanSpecial,
      latestPlanVeteran,
      latestPlanSkill,
      latestApplicants,
      latestApplicantsRegular: noteTracks.applicantsRegular ?? null,
      latestPlanRate,
      latestApplyRatio,
      admitRate2025: e.admitRateByYear[2025] ?? null,
      tuitionRange,
      latestTuitionText: syLatest?.tuition ?? null,
      latestLine: scoreLine2026 ?? syLatest?.line ?? null,
      scoreMinRange2026,
      scoreSourceUrl2026,
      scoreNote2026,
      latestChanges,
      latestNote: syLatest?.note ?? null,
      planByYear: e.planByYear,
      applicantsByYear: e.applicantsByYear,
      admitRateByYear: e.admitRateByYear,
      transitions: transitionsBySchool.get(e.id) ?? [],
      status: isActive2026 ? '2026在招' : (lastYear ? `已停招（最近${lastYear}年）` : '已停招'),
    };
  });

  // 聚合专业实体
  const majorAgg = new Map();
  for (const p of allPlans) {
    let e = majorAgg.get(p.majorId);
    if (!e) {
      e = {
        id: p.majorId,
        name: p.major,
        code: p.code,
        majorCategory: p.majorCategory,
        years: new Set(),
        schools: new Set(),
        planByYear: {},
        publicPlanByYear: {},
        privatePlanByYear: {},
        applicantsByYear: {},
        planTotal: 0,
      };
      majorAgg.set(p.majorId, e);
    }
    e.years.add(p.year);
    e.schools.add(p.schoolId);
    if (!e.code && p.code) e.code = p.code;
    if (!e.majorCategory && p.majorCategory) e.majorCategory = p.majorCategory;
    if (p.planTotalNum != null) {
      e.planTotal += p.planTotalNum;
      e.planByYear[p.year] = (e.planByYear[p.year] ?? 0) + p.planTotalNum;
      if (p.type === '公办') e.publicPlanByYear[p.year] = (e.publicPlanByYear[p.year] ?? 0) + p.planTotalNum;
      else e.privatePlanByYear[p.year] = (e.privatePlanByYear[p.year] ?? 0) + p.planTotalNum;
    }
    if (p.applicantsNum != null) {
      e.applicantsByYear[p.year] = (e.applicantsByYear[p.year] ?? 0) + p.applicantsNum;
    }
  }

  const majors = [...majorAgg.values()].map((e) => {
    const years = [...e.years].sort((a, b) => a - b);
    const lastYear = years[years.length - 1] ?? null;
    const isActive2026 = lastYear === 2026;
    const latestRows = lastYear ? allPlans.filter((p) => p.majorId === e.id && p.year === lastYear) : [];
    const pubRows = latestRows.filter((p) => p.type === '公办');
    const priRows = latestRows.filter((p) => p.type !== '公办');
    const sumPlan = (rows, k) => rows.reduce((s, r) => s + (typeof r[k] === 'number' ? r[k] : 0), 0);
    const tuitions = latestRows.map((p) => p.tuitionNum).filter((n) => typeof n === 'number' && n > 0);
    const tuitionRange = tuitions.length ? [Math.min(...tuitions), Math.max(...tuitions)] : null;
    const latestAppRows = latestRows.filter((p) => typeof p.applicantsNum === 'number' && p.applicantsNum > 0);
    const latestApplicants = latestAppRows.length ? sumPlan(latestAppRows, 'applicantsNum') : null;
    const latestAppBasePlan = latestAppRows.length
      ? latestAppRows.reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0)
      : null;
    const latestPlanRate =
      latestApplicants && latestAppBasePlan && latestAppBasePlan > 0
        ? Math.round((latestAppBasePlan / latestApplicants) * 1000) / 10
        : null;

    const courseFreq = new Map();
    for (const r of latestRows) {
      for (const raw of [r.examCourse1, r.examCourse2]) {
        const c = cleanCourseShort(raw);
        if (c) courseFreq.set(c, (courseFreq.get(c) ?? 0) + 1);
      }
    }
    const topCourses = [...courseFreq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .slice(0, 3)
      .map(([name]) => name);

    return {
      id: e.id,
      name: e.name,
      code: e.code,
      majorCategory: e.majorCategory,
      years,
      firstYear: years[0] ?? null,
      lastYear,
      isActive2026,
      yearCount: years.length,
      schoolCount: e.schools.size,
      latestSchoolCount: latestRows.length,
      latestPublicSchools: pubRows.length,
      latestPrivateSchools: priRows.length,
      planTotal: Math.round(e.planTotal),
      latestPlan: lastYear ? (e.planByYear[lastYear] ?? null) : null,
      latestPlanRegular: latestRows.length ? sumPlan(latestRows, 'planRegularNum') : null,
      latestPublicPlan: latestRows.length ? sumPlan(pubRows, 'planTotalNum') : null,
      latestPrivatePlan: latestRows.length ? sumPlan(priRows, 'planTotalNum') : null,
      latestApplicants,
      latestPlanRate,
      tuitionRange,
      topCourses,
      planByYear: e.planByYear,
      publicPlanByYear: e.publicPlanByYear,
      privatePlanByYear: e.privatePlanByYear,
      applicantsByYear: e.applicantsByYear,
    };
  });

  return { allPlans, schools, majors, transitions, scoresBySchoolId };
}
