import { describe, expect, it } from 'vitest';
import { classifyUnmatchedScope, classifyUnrestrictedScope, matchScope, matchScopeDetail, normalizeName, parseScope } from '../lib/zsb/scope';
import { buildVocationalIndex, resolveJuniorMajor } from '../lib/zsb/vocational';
import { buildSearchIndex } from '../scripts/build/search-index.mjs';
import catalog from '../content/data/vocational-catalog.json';

const VOC_INDEX = buildVocationalIndex([
  { code: '510207', name: '信息安全技术应用', categoryCode: '51', category: '电子与信息大类', classCode: '5102', majorClass: '计算机类' },
  { code: '520201', name: '护理', categoryCode: '52', category: '医药卫生大类', classCode: '5202', majorClass: '护理类' },
  { code: '530302', name: '大数据与会计', categoryCode: '53', category: '财经商贸大类', classCode: '5303', majorClass: '财务会计类' },
]);

describe('确定性报考范围解析与教育部标准目录匹配', () => {
  it('专业代码须完整且与所带名称相符，不允许截取前六位或改用冲突的名称', () => {
    expect(resolveJuniorMajor('520201 护理', VOC_INDEX).name).toBe('护理');
    for (const value of ['52020199', '520201大数据与会计', '000000护理']) {
      const resolved = resolveJuniorMajor(value, VOC_INDEX);
      expect(resolved.isStandard).toBe(false);
      expect(matchScope(parseScope('护理、大数据与会计'), resolved)).toBe('no');
    }
  });

  it('正确区分全大类、限定子项和列名后附带的相近专业', () => {
    const index = buildVocationalIndex(catalog.items);
    const matches = (scope: string, name: string) => matchScope(parseScope(scope), resolveJuniorMajor(name, index));
    const scope = '《职业教育专业目录（2021版）》装备制造大类（专业代码46开头）全部专业，以及交通运输大类（50开头）中的汽车检测与维修技术（500211）、铁道机车应用与维护（500105）';
    expect(matches(scope, '机电一体化技术')).toBe('category');
    expect(matches(scope, '500211')).toBe('yes');
    expect(matches(scope, '铁道机车应用与维护')).toBe('yes');
    expect(matches(scope, '空中乘务')).toBe('no');
    expect(matches('计算机网络技术、计算机应用技术及其它相近专业', '计算机应用技术')).toBe('yes');
    expect(matches('5102计算机类相关专业（含软件技术、计算机网络技术）', '软件技术')).toBe('yes');
    const direction = '语文教育专业、小学教育（语文）';
    expect(matches(direction, '小学教育')).toBe('no');
    expect(matches(direction, '小学教育（语文）')).toBe('yes');
    expect(classifyUnmatchedScope(parseScope(direction))).toBe('vague');
  });

  it('历史目录的前缀、专业数不吞掉明列大类，相近方向仍待核实', () => {
    const index = buildVocationalIndex(catalog.items);
    const old = parseScope('高职(专科)专业目录(2015版)电子信息大类下所有专业');
    expect(matchScope(old, resolveJuniorMajor('软件技术', index))).toBe('category');
    const counted = parseScope('电子信息大类44个专业、财经商贸大类50个专业');
    expect(matchScope(counted, resolveJuniorMajor('大数据与会计', index))).toBe('category');
    const limited = parseScope('教育类、语言类及其他相近专业（非艺术）');
    expect(matchScope(limited, resolveJuniorMajor('早期教育', index))).toBe('category');
    expect(classifyUnmatchedScope(limited, resolveJuniorMajor('艺术设计', index))).toBe('other');
    expect(classifyUnmatchedScope(limited, resolveJuniorMajor('社会工作', index))).toBe('vague');
  });

  it('“不限”与“不受专科阶段所学专业限制”归为不限专业', () => {
    expect(parseScope('不限').kind).toBe('unrestricted');
    expect(parseScope('专业不限').kind).toBe('unrestricted');
    expect(parseScope('报考专业可以不受专科阶段所学专业限制').kind).toBe('unrestricted');
    expect(matchScope(parseScope('不限'), '护理')).toBe('unrestricted');
  });

  it('带前置附加条件的“不限”不误判为普通不限专业，且能归入附条件类别', () => {
    const cond = '1.注册公司3个月（含）以上；2.省级创新创业获奖者；以上两个条件满足其中一个，专业不限';
    expect(parseScope(cond).kind).not.toBe('unrestricted');
    expect(matchScope(parseScope(cond), '护理')).toBe('no');
    expect(classifyUnrestrictedScope('不限专业')).toBe('strict');
    expect(classifyUnrestrictedScope('除文化艺术大类外，不限专业')).toBe('conditional');
    expect(classifyUnrestrictedScope(cond)).toBe('conditional');
    expect(classifyUnrestrictedScope('计算机类')).toBe('none');
  });

  it('空白、未公布或纯模糊“相同或相近专业”一律不匹配', () => {
    expect(parseScope('').kind).toBe('unavailable');
    expect(parseScope('未公布').kind).toBe('unavailable');
    expect(parseScope(null).kind).toBe('unavailable');
    expect(matchScope(parseScope('相同或相近专业'), resolveJuniorMajor('信息安全技术应用', VOC_INDEX))).toBe('no');
    expect(matchScope(parseScope('可接受相近、相关的专科专业考生报名'), resolveJuniorMajor('护理', VOC_INDEX))).toBe('no');
  });

  it('信息安全技术应用（510207）能精准命中旧称、计算机类与电子信息大类，且不跨大类误匹配', () => {
    const target = resolveJuniorMajor('信息安全技术应用', VOC_INDEX);
    expect(target.isStandard).toBe(true);
    expect(target.code).toBe('510207');
    expect(target.majorClass).toBe('计算机类');

    // 湖北师范大学简章写旧称「信息安全与管理」
    const hbnu = matchScopeDetail(parseScope('计算机应用技术、软件技术、信息安全与管理等计算机类或计算机相近类专科专业'), target);
    expect(hbnu.level).toBe('yes');
    expect(hbnu.reason).toContain('信息安全与管理');

    // 荆楚理工学院写「计算机类」
    const jcut = matchScopeDetail(parseScope('计算机类'), target);
    expect(jcut.level).toBe('category');
    expect(jcut.reason).toContain('计算机类');

    // 黄冈师范学院写「51电子与信息大类所有专业」
    const hgnu = matchScopeDetail(parseScope('51电子与信息大类所有专业；430105电力系统自动化技术'), target);
    expect(hgnu.level).toBe('category');
    expect(hgnu.reason).toContain('电子与信息大类');

    // 跨大类绝不误匹配
    expect(matchScope(parseScope('5202护理类、5303财务会计类、财经商贸大类'), target)).toBe('no');
  });

  it('能正确剥离前导 6 位专科代码并精准命中', () => {
    const parsed = parseScope('570102K学前教育、570112K舞蹈教育、550201音乐表演');
    expect(parsed.kind).toBe('listed');
    expect(parsed.items).toContain('学前教育');
    expect(matchScope(parsed, '学前教育')).toBe('yes');
    expect(matchScope(parsed, '护理')).toBe('no');
  });

  it('方向班括号与代码前缀不影响归一化', () => {
    expect(normalizeName('护理学（涉外）')).toBe('护理学');
    expect(normalizeName('520201护理')).toBe('护理');
  });

  it('排除大类优先，非标准排除范围和附加资质留待核实', () => {
    const parsed = parseScope('除文化艺术大类外，不限专业');
    const index = buildVocationalIndex(catalog.items);
    const art = resolveJuniorMajor('音乐表演', index);
    expect(matchScope(parsed, art)).toBe('no');
    expect(classifyUnmatchedScope(parsed, art)).toBe('other');
    expect(matchScope(parsed, resolveJuniorMajor('护理', index))).toBe('category');
    expect(matchScope(parsed, '未识别的专业')).toBe('no');
    expect(classifyUnrestrictedScope('不限专业（非艺术）')).toBe('conditional');
    expect(classifyUnmatchedScope(parseScope('不限专业（非艺术）'))).toBe('vague');
    const limited = parseScope('护理类（不含助产）');
    expect(matchScope(limited, resolveJuniorMajor('助产', index))).toBe('no');
    expect(matchScope(limited, resolveJuniorMajor('护理', index))).toBe('category');
  });

  it('共享简章仅对指定本科专业应用附加条件', () => {
    const scope = '报考专业应与专科毕业专业相同或相近；报考护理学专业的考生其专科阶段所学专业须为护理或助产专业';
    expect(matchScope(parseScope(scope, '金融学'), '助产')).toBe('no');
    expect(classifyUnmatchedScope(parseScope(scope, '金融学'))).toBe('vague');
    expect(matchScope(parseScope(scope, '护理学'), '护理')).toBe('yes');
    expect(matchScope(parseScope(scope, '护理学'), '助产')).toBe('yes');
    const direct = parseScope('医学类专业只接受专科阶段所学专业与报考专业名称相同的考生', '口腔医学');
    expect(matchScope(direct, '口腔医学')).toBe('yes');
    expect(matchScope(direct, '口腔医学技术')).toBe('no');
  });

  it('仅豁免专业可直接报考，带获奖要求的专业即使列出代码也需核实', () => {
    const parsed = parseScope('550201音乐表演、570102K学前教育。除音乐表演以外，其他专业需获省级三等奖以上奖项。');
    expect(matchScope(parsed, '音乐表演')).toBe('yes');
    expect(matchScope(parsed, resolveJuniorMajor('学前教育', buildVocationalIndex(catalog.items)))).toBe('no');
    expect(classifyUnmatchedScope(parsed)).toBe('vague');
  });

  it('同名优先，冲突旧称和名称子串均不扩大报考范围', () => {
    const index = buildVocationalIndex(catalog.items.map((item) => item.code === '520507'
      ? { ...item, aliases: ['口腔医学技术'] } : item));
    const tech = resolveJuniorMajor('口腔医学技术', index);
    expect(tech.code).toBe('520504');
    expect(matchScope(parseScope('口腔医学专业'), tech)).toBe('no');
    expect(matchScope(parseScope('口腔医学技术'), resolveJuniorMajor('医学美容技术', index))).toBe('no');
    expect(matchScope(parseScope('美术教育'), resolveJuniorMajor('小学道德与法治教育', index))).toBe('no');
    expect(matchScope(parseScope('装备制造大类：自动化类'), resolveJuniorMajor('机械设计与制造', index))).toBe('no');
    expect(matchScope(parseScope('520201护理（涉外）'), resolveJuniorMajor('助产', index))).toBe('no');
  });

  it('目录中的所有完整专业名都能直接命中，避免误删“应用”“材料”等前缀', () => {
    const index = buildVocationalIndex(catalog.items);
    const missed = catalog.items.filter(({ name, code }) =>
      matchScope(parseScope(name), resolveJuniorMajor(code, index)) !== 'yes');
    expect(missed).toEqual([]);
  });

  it('搜索索引和匹配引擎共用高职旧称，简称仅作搜索建议', () => {
    const { juniors } = buildSearchIndex({ schools: [], majors: [], vocationalCatalog: catalog });
    const index = buildVocationalIndex(catalog.items);
    expect(juniors.find((item) => item.code === '510207')?.oldAliases).toContain('信息安全与管理');
    expect(resolveJuniorMajor('计算机信息管理', index).code).toBe('510205');
    expect(resolveJuniorMajor('会计信息管理', index).code).toBe('530304');
    expect(matchScope(parseScope('工业机器人'), resolveJuniorMajor('工业机器人技术', index))).toBe('no');
  });
});
