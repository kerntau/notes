// 同一学校的简章、考试说明会在许多招生行中重复。按列共享原文，人数和分数保留原值。
const HISTORY_KEYS = ['year', 'total', 'regular', 'special', 'veteran', 'skill', 'applicants', 'admitted', 'minScore'];

/**
 * 对年度查询数据和静态档案使用相同的传输格式。普通 JSON 原表仍单独保留。
 * @param {import('./query').PlanRow[]} rows
 */
export function packPlans(rows) {
  const columns = {};
  const keys = new Set();
  for (const row of rows) for (const key of Object.keys(row)) keys.add(key);
  keys.delete('history');
  for (const key of keys) {
    const values = rows.map((row) => row[key]);
    const first = values[0];
    if (values.every((value) => value === first)) {
      columns[key] = { constant: first };
      continue;
    }
    if (values.includes(undefined)) {
      // 只有少数行包含终审人数等补充字段，缺列与原表明确写出的空值分别保留。
      columns[key] = { sparse: values.flatMap((value, i) => value === undefined ? [] : [[i, value]]) };
      continue;
    }
    const entries = [...new Set(values)];
    if (entries.length * 2 < rows.length && entries.some((value) => typeof value === 'string')) {
      const index = new Map(entries.map((value, i) => [value, i]));
      columns[key] = { entries, values: values.map((value) => index.get(value)) };
    } else {
      columns[key] = { values };
    }
  }

  // 首位按字段顺序记录该年实际出现的键，缺列、空值和零可分别还原。
  const history = rows.some((row) => row.history)
    ? rows.map((row) => row.history?.map((point) => {
        const packed = [0];
        for (let k = 0; k < HISTORY_KEYS.length; k++) {
          const key = HISTORY_KEYS[k];
          if (!Object.hasOwn(point, key)) continue;
          packed[0] |= 1 << k;
          packed.push(point[key]);
        }
        return packed;
      }) ?? null)
    : null;
  return { count: rows.length, columns, history };
}

/**
 * 仅解开可信构建产物。保留空值和实际的零计划，列数错位时停止显示并交给页面重试。
 * @param {ReturnType<typeof packPlans>} archive
 * @returns {import('./query').PlanRow[]}
 */
export function unpackPlans(archive) {
  const { count, columns, history } = archive;
  if (count === 0 && columns && !Object.keys(columns).length) return [];
  if (!Number.isSafeInteger(count) || count < 0 || !columns?.year || !columns.schoolId || !columns.majorId) {
    throw new Error('招生索引缺少年份、院校或专业标识');
  }
  const rows = Array.from({ length: count }, () => ({}));
  for (const [key, column] of Object.entries(columns)) {
    if ('constant' in column) {
      for (const row of rows) row[key] = column.constant;
      continue;
    }
    if (column.sparse) {
      for (const [i, value] of column.sparse) rows[i][key] = value;
      continue;
    }
    const { values, entries } = column;
    if (values.length !== count) throw new Error('招生索引列长不一致：' + key);
    for (let i = 0; i < count; i++) {
      rows[i][key] = entries ? entries[values[i]] : values[i];
    }
  }
  if (history) {
    if (history.length !== count) throw new Error('招生索引的历史记录数量不一致');
    for (let i = 0; i < count; i++) {
      if (history[i] === null) continue;
      rows[i].history = history[i].map((values) => {
        const point = {};
        let index = 1;
        for (let k = 0; k < HISTORY_KEYS.length; k++) {
          if (values[0] & (1 << k)) point[HISTORY_KEYS[k]] = values[index++];
        }
        if (index !== values.length || !point.year) throw new Error('招生索引的历史记录不完整');
        return point;
      });
    }
  }
  return rows;
}

/** @param {ReturnType<typeof packPlans>} archive 详情页按原始招生年份归组。 */
export function unpackYears(archive) {
  const years = {};
  for (const row of unpackPlans(archive)) (years[row.year] ??= []).push(row);
  return years;
}
