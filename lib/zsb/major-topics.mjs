const computing = /计算机|软件工程|网络工程|物联网|数据科学与大数据|人工智能|信息安全|数字媒体技术|大数据管理与应用/;

/** 计算机相关专业专题与年度招生清单共用的名称范围。 */
export function isComputingMajor(name) {
  return computing.test(name);
}

/**
 * 招生目录和查询只清除格式、分值和时长。括号内可能是具体考查范围或考试形式，不能将不同的专业综合归为同一科目。
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
export function cleanCourse(raw) {
  if (!raw) return null;
  const s = String(raw)
    .replace(/[《》〈〉「」『』""'']/g, '')
    .replace(/\(/g, '（').replace(/\)/g, '）')
    .replace(/^(专业课[12一二]?|科目[12一二]?|考试科目)\s*[:：]?\s*/i, '')
    .replace(/\d+(?:\.\d+)?\s*分(?:\s*[/／]\s*\d+\s*分钟)?/g, '')
    .replace(/\d+\s*分钟/g, '')
    .replace(/（[\s/／]*）/g, '')
    .replace(/[/／\s\u3000]+$/g, '')
    .replace(/[\s\u3000]+/g, '')
    .trim();
  if (!s || /^(未公布|无|-|—|暂无|不考|免试)$/.test(s)) return null;
  return s;
}
