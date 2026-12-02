import { describe, expect, it } from 'vitest';
import { matchScope, matchScopeDetail, normalizeName, parseScope } from '../lib/zsb/scope';
import { buildVocationalIndex, resolveJuniorMajor } from '../lib/zsb/vocational';

const VOC_INDEX = buildVocationalIndex([
  { code: '510207', name: '信息安全技术应用', categoryCode: '51', category: '电子与信息大类', classCode: '5102', majorClass: '计算机类' },
  { code: '520201', name: '护理', categoryCode: '52', category: '医药卫生大类', classCode: '5202', majorClass: '护理类' },
  { code: '530302', name: '大数据与会计', categoryCode: '53', category: '财经商贸大类', classCode: '5303', majorClass: '财务会计类' },
]);

describe('确定性报考范围解析与教育部标准目录匹配', () => {
  it('“不限”与“不受专科阶段所学专业限制”归为不限专业', () => {
    expect(parseScope('不限').kind).toBe('unrestricted');
    expect(parseScope('专业不限').kind).toBe('unrestricted');
    expect(parseScope('报考专业可以不受专科阶段所学专业限制').kind).toBe('unrestricted');
    expect(matchScope(parseScope('不限'), '护理')).toBe('unrestricted');
  });

  it('带前置附加条件的“不限”不误判为普通不限专业', () => {
    const cond = '1.注册公司3个月（含）以上；2.省级创新创业获奖者；以上两个条件满足其中一个，专业不限';
    expect(parseScope(cond).kind).not.toBe('unrestricted');
    expect(matchScope(parseScope(cond), '护理')).toBe('no');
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

  it('兼容同专业“技术/学”后缀差异，但杜绝跨专业子串误匹配（如动物药学≠药学、电子商务≠跨境电子商务）', () => {
    expect(matchScope(parseScope('护理学、助产学'), '护理')).toBe('yes');
    expect(matchScope(parseScope('中药制药技术'), '中药制药')).toBe('yes');
    expect(matchScope(parseScope('药学'), '动物药学')).toBe('no');
    expect(matchScope(parseScope('药学'), '中药学')).toBe('no');
    expect(matchScope(parseScope('跨境电子商务'), '电子商务')).toBe('no');
    expect(matchScope(parseScope('广告艺术设计'), '艺术设计')).toBe('no');
    expect(matchScope(parseScope('大数据技术'), '生态环境大数据技术')).toBe('no');
  });
});
