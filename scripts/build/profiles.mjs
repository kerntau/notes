// 读取仓库内已融合的 53 校档案（content/profiles/），绑定 schoolId 并拆分热索引扩展与冷档案正文。
import fs from 'node:fs';
import path from 'node:path';
import { PROFILES_DIR, SCHOOL_SHORT_ALIASES } from './helpers.mjs';

export function loadSchoolProfiles(schoolIdByName, canonicalSchool) {
  const schoolsDir = path.join(PROFILES_DIR, 'schools');
  const hotById = new Map();
  const detailById = new Map();
  const unmatched = [];

  if (!fs.existsSync(schoolsDir)) {
    throw new Error(`缺少 53 校档案目录：${schoolsDir}，请先运行 node scripts/import-school-profiles.mjs`);
  }

  const files = fs.readdirSync(schoolsDir).filter((f) => f.endsWith('.json')).sort();
  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(schoolsDir, file), 'utf8'));
    const canon = canonicalSchool(raw.name);
    const schoolId = schoolIdByName.get(canon);
    if (!schoolId) {
      unmatched.push(raw.name);
      continue;
    }

    const shortAliases = SCHOOL_SHORT_ALIASES[canon] ?? [];
    // 详情面板按需展开完整提醒，避免在资格限制中间截断。
    const topWarnings = (raw.sections?.tips ?? [])
      .slice(0, 2)
      .map((t) => String(t).replace(/\*\*/g, '').trim())
      .filter(Boolean);

    hotById.set(schoolId, {
      schoolCategory: raw.schoolCategory ?? '民办',
      tagline: raw.tagline ?? null,
      founded: raw.founded ?? null,
      website: raw.website ?? null,
      zsbWebsite: raw.zsbWebsite ?? null,
      admissionsPhone: raw.admissionsPhone ?? null,
      phoneHours: raw.phoneHours ?? null,
      complaintContact: raw.complaintContact ?? null,
      address: raw.address ?? null,
      dormFeeRange: raw.dormFeeRange ?? null,
      dormSummary: raw.dormSummary ?? null,
      applicationFee: raw.applicationFee ?? null,
      highlights: raw.highlights ?? [],
      topWarnings,
      profileConfidence: raw.confidence ?? null,
      sourcesCount: raw.sourcesCount ?? (raw.sources?.length ?? 0),
      shortAliases,
    });

    detailById.set(schoolId, {
      schoolId,
      name: canon,
      schoolCategory: raw.schoolCategory ?? '民办',
      city: raw.city ?? null,
      founded: raw.founded ?? null,
      website: raw.website ?? null,
      zsbWebsite: raw.zsbWebsite ?? null,
      admissionsPhone: raw.admissionsPhone ?? null,
      phoneHours: raw.phoneHours ?? null,
      complaintContact: raw.complaintContact ?? null,
      address: raw.address ?? null,
      status: raw.status ?? null,
      confidence: raw.confidence ?? null,
      sourcesCount: raw.sourcesCount ?? (raw.sources?.length ?? 0),
      tagline: raw.tagline ?? null,
      highlights: raw.highlights ?? [],
      dormFeeRange: raw.dormFeeRange ?? null,
      dormSummary: raw.dormSummary ?? null,
      applicationFee: raw.applicationFee ?? null,
      sections: raw.sections ?? {
        overview: [],
        history: [],
        disciplines: [],
        cost: [],
        campus: [],
        admissionNotes: [],
        extraRestrictions: [],
        tips: [],
        discrepancyNotes: [],
      },
      sources: raw.sources ?? [],
      updatedAt: raw.updatedAt ?? '2026-12-11',
    });
  }

  if (unmatched.length > 0) {
    throw new Error(`以下档案院校未匹配到主数据 schoolId：${unmatched.join('、')}`);
  }

  const missingSchools = [...schoolIdByName.entries()]
    .filter(([, id]) => !hotById.has(id))
    .map(([name]) => name);
  if (missingSchools.length > 0) {
    throw new Error(`以下主数据院校缺少对应档案：${missingSchools.join('、')}`);
  }

  const methodologyPath = path.join(PROFILES_DIR, 'methodology.json');
  const methodology = fs.existsSync(methodologyPath)
    ? JSON.parse(fs.readFileSync(methodologyPath, 'utf8'))
    : null;

  return { hotById, detailById, methodology };
}
