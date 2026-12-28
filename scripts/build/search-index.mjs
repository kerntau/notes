// 构建全站轻量模糊搜索索引（public/data/search-index.json），预计算拼音、首字母、简称与别名。
import { MAJOR_SHORT_ALIASES, buildPinyinFields } from './helpers.mjs';
import { VOCATIONAL_SEARCH_NAMES, withVocationalAliases } from '../../lib/zsb/vocational-aliases.mjs';

function buildAliasPinyins(list) {
  const pyList = [];
  const initList = [];
  for (const text of list) {
    const { py, pyInit } = buildPinyinFields(text);
    if (py) pyList.push(py);
    if (pyInit) initList.push(pyInit);
  }
  return {
    aliasPy: [...new Set(pyList)],
    aliasPyInit: [...new Set(initList)],
  };
}

export function buildSearchIndex({ schools, majors, vocationalCatalog }) {
  const schoolItems = schools.map((s) => {
    const { py, pyInit } = buildPinyinFields(s.name);
    const shortAliases = s.shortAliases ?? [];
    const oldAliases = s.aliases ?? [];
    const { aliasPy, aliasPyInit } = buildAliasPinyins([...shortAliases, ...oldAliases]);
    const cityPy = s.location ? buildPinyinFields(s.location) : { py: '', pyInit: '' };
    return {
      id: s.id,
      kind: 'school',
      name: s.name,
      sub: [s.type === '公办' ? '公办' : '民办', s.location, s.latestPlan != null ? `${s.lastYear}年 ${s.latestPlan.toLocaleString('zh-CN')}人` : null]
        .filter(Boolean)
        .join(' · '),
      badge: s.badge,
      type: s.type,
      schoolCategory: s.schoolCategory,
      city: s.location,
      isActive: s.isActive2026,
      shortAliases,
      oldAliases,
      py,
      pyInit,
      aliasPy,
      aliasPyInit,
      extraTokens: [s.schoolCategory, s.type, s.location, cityPy.py, cityPy.pyInit, ...(s.highlights ?? [])].filter(Boolean),
    };
  });

  const majorItems = majors.map((m) => {
    const { py, pyInit } = buildPinyinFields(m.name);
    const shortAliases = MAJOR_SHORT_ALIASES[m.name] ?? [];
    const { aliasPy, aliasPyInit } = buildAliasPinyins(shortAliases);
    return {
      id: m.id,
      kind: 'major',
      name: m.name,
      code: m.code,
      codes: m.codes,
      courses: m.examCourses,
      category: m.majorCategory,
      sub:
        m.latestSchoolCount > 0
          ? `${m.lastYear}年 ${m.latestSchoolCount} 校 · ${m.latestPlan?.toLocaleString('zh-CN') ?? '—'} 人`
          : `${m.schoolCount} 所院校`,
      isActive: m.isActive2026,
      shortAliases,
      oldAliases: [],
      py,
      pyInit,
      aliasPy,
      aliasPyInit,
      extraTokens: [m.majorCategory].filter(Boolean),
    };
  });

  const juniorItems = withVocationalAliases(vocationalCatalog?.items ?? []).map((it) => {
    const { py, pyInit } = buildPinyinFields(it.name);
    const shortAliases = [...new Set([...(MAJOR_SHORT_ALIASES[it.name] ?? []), ...(VOCATIONAL_SEARCH_NAMES[it.code] ?? [])])];
    const oldAliases = it.aliases;
    const { aliasPy, aliasPyInit } = buildAliasPinyins([...shortAliases, ...oldAliases]);
    return {
      id: it.code,
      kind: 'junior',
      name: it.name,
      code: it.code,
      category: it.category,
      majorClass: it.majorClass,
      sub: `${it.code} · ${it.majorClass}${oldAliases.length ? ` · 原「${oldAliases[0]}」` : ''}`,
      shortAliases,
      oldAliases,
      py,
      pyInit,
      aliasPy,
      aliasPyInit,
      extraTokens: [it.code, it.category, it.majorClass].filter(Boolean),
    };
  });

  return {
    schools: schoolItems,
    majors: majorItems,
    juniors: juniorItems,
  };
}
