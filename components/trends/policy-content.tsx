import { RichLine } from '@/components/ui/rich-text';
import type { AnnualRow } from '@/lib/zsb/data';

/** 2026 年补录的起止时间另行公布，独立于年初的招生工作通知。 */
export const supplementaryNotice = 'https://jyt.hubei.gov.cn/zfxxgk/zc_GK2020/qtzdgkwj_GK2020/202606/t20260605_5952610.shtml';

/** 区分教育厅发布件和院校网站留存的早期材料。 */
export function policySource(url: string) {
  return url.includes('jyt.hubei.gov.cn/') ? '省教育厅原文' : '院校存档';
}

/** 依据站内收录的政策摘要分段，保留原文中的时间、适用范围和例外情况。 */
export function PolicyParagraphs({ paragraphs }: { paragraphs: (string | null | undefined)[] }) {
  return paragraphs.filter(Boolean).flatMap((paragraph) =>
    paragraph!.split(/(?<=。)(?=\d+\.|考生只能|专项计划考生|退役大学生士兵|技能大赛免试|第一轮录取|拟录取名单|应届毕业生|省文件)/)
  ).map((paragraph, i) => {
    const heading = paragraph.match(/^(?:(\d+)\.)?(普通考生|专项计划考生|退役大学生士兵|技能大赛免试考生)：/);
    if (!heading) return <p key={i}><RichLine text={paragraph} /></p>;
    return (
      <p key={i}>
        <strong className="font-semibold text-foreground">{heading[1] && heading[1] + '. '}{heading[2]}：</strong>
        <RichLine text={paragraph.slice(heading[0].length)} />
      </p>
    );
  });
}

/** 各年度只展示有材料支持的章节。 */
export function policySections(selected: AnnualRow) {
  const policy = selected.policy;
  const current = selected.year === 2026;
  // 省厅文件只规定公布时间，单科控制线取各校公告，避免把第三方汇总写成全省标准。
  const admission = current
    ? policy?.admission?.replace(/^2026年首次要求[^。]+。/, '2026 年起，招生高校须在正式录取前公布单科最低录取控制线。省教育厅年度通知未给出具体分值，各科要求以招生高校公告为准。')
    : policy?.admission;
  return [
    { id: 'eligibility', title: '报考资格', summary: current ? '普通、专项、退役士兵与技能免试' : '学历、毕业时间与身份要求', text: [policy?.eligibility] },
    { id: 'plan', title: '招生计划', summary: current ? '四类计划与剩余名额调剂' : '招生对象与计划分类', text: [policy?.categories] },
    { id: 'registration', title: '报名与志愿', summary: current ? '每人限报一所高校的一个专业' : '填报要求与资格审核', text: [selected.regTime, selected.volunteerRule, policy?.platform, policy?.review] },
    { id: 'exam', title: '考试科目', summary: current ? '英语统考，专业课由院校命题' : '考试日期、科目与命题方式', text: [selected.examTime, selected.examSubjects] },
    { id: 'admission', title: current ? '录取与补录' : '录取办法', summary: current ? '单科控制线、录取顺序和公示' : '录取规则及名额安排', text: [admission] },
    { id: 'fees', title: '学制与费用', summary: '学制、毕业证书、报名费和学费', text: [policy?.durationYears, policy?.degree, policy?.fee, policy?.tuitionAid] },
  ].filter((entry) => entry.text.some(Boolean));
}
