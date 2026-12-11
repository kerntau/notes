import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SchoolEntity, SearchIndexData } from '@/lib/zsb/data';
import { INITIAL_FILTERS, buildItems, runQuery, type PlanRow } from '@/lib/zsb/query';
import { fuzzyMatchFields, searchEntries, suggestJuniorMajors } from '@/lib/zsb/search';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');
const searchIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'search-index.json'), 'utf8')) as SearchIndexData;
const schools = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'schools.json'), 'utf8')) as SchoolEntity[];
const plans2026 = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'plans/2026.json'), 'utf8')) as PlanRow[];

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

describe('53 校融合档案与三分类查询校验', () => {
  it('53 所院校均具备精确三分类与档案热字段', () => {
    expect(schools.length).toBe(53);
    const pub = schools.filter((s) => s.schoolCategory === '公办').length;
    const pri = schools.filter((s) => s.schoolCategory === '民办').length;
    const ind = schools.filter((s) => s.schoolCategory === '独立学院').length;
    expect({ pub, pri, ind }).toEqual({ pub: 21, pri: 19, ind: 13 });
    expect(schools.every((s) => Boolean(s.admissionsPhone && s.website && s.tagline && (s.sourcesCount ?? 0) > 0))).toBe(true);
  });

  it('查询引擎支持按独立学院精确筛选与三层诊断统计', () => {
    const items = buildItems(plans2026, 2026, 'regular', '', null);
    const allRes = runQuery(items, INITIAL_FILTERS);
    expect(allRes.typeCounts.独立学院).toBeGreaterThan(0);
    expect(allRes.diagnostics.independentRows + allRes.diagnostics.purePrivateRows).toBe(allRes.diagnostics.privateRows);

    const indRes = runQuery(items, { ...INITIAL_FILTERS, schoolType: '独立学院' });
    expect(indRes.list.length).toBeGreaterThan(0);
    expect(indRes.list.every((i) => i.row.schoolCategory === '独立学院')).toBe(true);
  });
});
