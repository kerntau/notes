// 分专业表、网报汇总和考试表的口径校对。
import { cleanText, parseNum } from './helpers.mjs';

/** 部分英语类专业的专业课与统考英语被合并到了公共课一栏。 */
export function splitCourses(exam) {
  const parts = (cleanText(exam.publicCourse) ?? '').split(/[；;]/).map(cleanText).filter(Boolean);
  const publicCourse = parts.find((s) => /^(?:大学)?英语(?:\s|$)/.test(s)) ?? null;
  const professional = parts.filter((s) => s !== publicCourse);
  professional.push(cleanText(exam.course1), cleanText(exam.course2));
  const [course1 = null, course2 = null] = [...new Set(professional.filter(Boolean))];
  return { publicCourse, course1, course2 };
}

/** 按当年简章或单科线公告校对专业例外，不将其他专业的满分和单科线套用到整校。 */
function verifiedExamFields(exam, plan) {
  const year = Number(plan.year);
  if (year === 2025 && plan.school === '武汉文理学院') {
    return {
      examCourse1: exam?.course1?.replace('100分', '200分') ?? null,
      examTotalScoreNum: 300,
      scoreNote: '按学校当年考试大纲，普通考生大学英语满分 100 分，专业课满分 200 分。',
      scoreSourceUrl: 'https://jwc.whwl.edu.cn/info/1092/2780.htm',
    };
  }
  if (year === 2026 && plan.school === '湖北大学知行学院') {
    // 招生简章第四条第（二）款，100 分的综合考查仅适用于退役大学生士兵。
    return {
      examCourse1: exam?.course1?.replace('100分', '150分') ?? null,
      examTotalScoreNum: 250,
      scoreNote: '按学校招生简章，普通考生大学英语满分 100 分，专业课满分 150 分，总分 250 分。退役大学生士兵综合考查满分 100 分。',
      scoreSourceUrl: 'https://zsb.hudazx.edu.cn/info/1002/3226.htm',
    };
  }
  if ([2025, 2026].includes(year) && plan.school === '荆楚理工学院' && ['音乐表演', '视觉传达设计'].includes(plan.major)) {
    return {
      examCourse1: plan.major === '音乐表演' ? '音乐表演专业技能 300分' : '海报设计 300分/180分钟',
      examTotalScoreNum: 400,
      scoreNote: '专业技能测试满分 300 分，加上大学英语 100 分后总分 400 分。',
      scoreSourceUrl: year === 2026 ? 'https://jwc.jcut.edu.cn/info/1336/2904.htm' : 'https://jwc.jcut.edu.cn/info/1336/2592.htm',
    };
  }
  if (plan.school === '武汉传媒学院' && ['播音与主持艺术', '表演', '舞蹈学'].includes(plan.major)) {
    const source = {
      2022: 'https://xwcb.whmc.edu.cn/info/1031/1278.htm',
      2023: 'https://zsb.xdf.cn/202304/13121278.html',
      2024: 'https://rmtxwzx.whmc.edu.cn/info/1034/2221.htm',
      2025: 'https://zsw.whmc.edu.cn/info/1022/4081.htm',
      2026: 'https://zsw.whmc.edu.cn/info/1022/5291.htm',
    }[year];
    if (source && exam?.course2) {
      return {
        examTotalScoreNum: 300,
        ...(year === 2026 && { examLine: '英语≥30，专业课合计≥60' }),
        scoreNote: year < 2024
          ? '英语与两门专业课的分科分值合计 300 分，与分年考试科目汇总一致。'
          : '招生简章规定大学英语和两门专业课各 100 分，总分 300 分。',
        scoreSourceUrl: source,
      };
    }
  }
  if (year === 2026 && plan.school === '湖北第二师范学院' && plan.major === '休闲体育') {
    return {
      examCourse1: '运动技能 100分',
      examCourse2: '运动生理学 100分',
      examTotalScoreNum: 300,
      examLine: '英语≥30，专业课合计≥60（分科要求请核对学校公告）',
      scoreNote: '大学英语、运动技能、运动生理学各 100 分。转载的控制线公告将两门专业课合并列示为 60 分，是否另设分科最低分请向学校核实。',
      scoreSourceUrl: 'https://zsb.xdf.cn/202607/15259697.html',
    };
  }
  return null;
}

/** 将分数表中记录空值原因的字段名和整理说明转换成读者可用的文字。 */
export function cleanScoreNote(raw) {
  return cleanText(raw)
    ?.replace(/故总分\/均分\/最高分\/分专业录取人数均为null/g, '未公布录取总分、均分、最高分及分专业录取人数')
    .replace(/故?totalScore为null不推算/g, '无法据此推算满分')
    .replace(/，按规则不予采信，填null/g, '，未采用')
    .replace(/regularMinEnglish/g, '普通考生英语成绩')
    .replace(/（secondary转引口径）|本环境无法直连官网，/g, '')
    .replace(/，填null|故置null/g, '') ?? null;
}

/** 仅在每科的卷面分数唯一且有第二项依据时修正总分，其余差异随原值展示。 */
export function resolveExamScore(exam, score, plan) {
  const verified = verifiedExamFields(exam, plan);
  if (verified) return verified;
  const original = exam?.totalScoreNum ?? score?.totalScore ?? null;
  const courses = [exam?.publicCourse, exam?.course1, exam?.course2].filter(Boolean);
  const points = courses.map((s) => [...s.matchAll(/(\d+)\s*分(?!钟)/g)]);
  const sum = exam?.publicCourse && exam.course1 && points.every((m) => m.length === 1)
    ? points.reduce((n, m) => n + Number(m[0][1]), 0)
    : null;
  const stated = plan.sourceType === '官方' ? parseNum(plan.note?.match(/总分\s*(\d+)/)?.[1]) : null;
  const differs = sum != null && original != null && sum !== original;
  if (differs && (sum === score?.totalScore || sum === stated)) {
    return {
      examTotalScoreNum: sum,
      scoreNote: `考试表原列总分 ${original} 分，按招生简章各科分值合计为 ${sum} 分。`,
    };
  }
  const notes = [];
  if (differs) notes.push(`科目所列分值合计 ${sum} 分，与原表总分 ${original} 分不一致，请以学校简章为准。`);
  if (score?.totalScore != null && score.totalScore !== original) {
    notes.push(`分数线资料所列总分 ${score.totalScore} 分与考试表不一致，请以学校简章为准。`);
  }
  return { examTotalScoreNum: original, scoreNote: [...notes, score?.note].filter(Boolean).join(' ') || null };
}

/** 报名按普通考生网报人数统计。保留终审人数和不同统计阶段的原值，来源独立于计划。 */
export function resolveApplicants(plan, lookup) {
  const raw = parseNum(plan.applicants);
  const online = parseNum(lookup);
  const finalReview = /终审人数/.test(plan.note);
  const mixed = /报名人数含.*合计/.test(plan.note);
  const applicantsNum = online ?? (finalReview || mixed ? null : raw);
  const fromSummary = online != null || /报名人数.*第三方/.test(plan.note);
  const hasOfficialSource = plan.sourceType === '官方' && /^https?:\/\//.test(plan.sourceUrl);
  const applicantsSource = applicantsNum == null ? null : fromSummary ? 'third_party' : hasOfficialSource ? 'official' : null;
  let note = null;
  if (raw != null && (finalReview || mixed || (online != null && raw !== online))) {
    const label = finalReview ? '终审' : mixed ? '原表多类考生合计' : '原表报名';
    note = `${label} ${raw} 人。` + (online != null ? `计划与报名之比按普通考生网报 ${online} 人计算。` : '');
  } else if (raw != null && online == null) {
    note = '该专业未在网报汇总中单列，报名人数沿用分专业原表记录。';
  }
  return { applicantsNum, applicantsSource, finalReviewNum: finalReview ? raw : null, note };
}
