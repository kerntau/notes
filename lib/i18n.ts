'use client';

// 全站中英双语工具与领域词汇表：统一导出导航、领域词典（53 校、203 本科专业、19 高职大类、高频科目）与结构化文本翻译器。

import { useCallback } from 'react';
import { useUiSettings, type Locale } from './ui-settings';
import {
  POLICY_2026_EN,
  trAuthority,
  trCourseName,
  trJuniorMajorName,
  trMajorName,
  trMatchReason,
  trPolicyNode,
  trRawSchoolName,
  trSchoolName,
  trSingleCourseLine,
  trSourceType,
  trTotalScoreText,
  trTransitionEvent,
  trTuitionText,
  trVocCategory,
} from './i18n-data';

export {
  POLICY_2026_EN,
  trAuthority,
  trCourseName,
  trJuniorMajorName,
  trMajorName,
  trMatchReason,
  trPolicyNode,
  trRawSchoolName,
  trSchoolName,
  trSingleCourseLine,
  trSourceType,
  trTotalScoreText,
  trTransitionEvent,
  trTuitionText,
  trVocCategory,
};

const SCHOOL_TYPE_EN: Record<string, string> = {
  公办: 'Public',
  民办: 'Private',
  本科: 'Undergraduate',
};

const TRACK_EN: Record<string, string> = {
  regular: 'Regular',
  special: 'Special',
  veteran: 'Veterans',
  skill: 'Skills',
  all: 'All Tracks',
};

const TRACK_ZH: Record<string, string> = {
  regular: '普通考生',
  special: '专项计划',
  veteran: '退役士兵',
  skill: '技能大赛',
  all: '全部赛道',
};

const CATEGORY_EN: Record<string, string> = {
  工学: 'Engineering',
  医学: 'Medicine',
  管理学: 'Management',
  文学: 'Literature',
  教育学: 'Education',
  艺术学: 'Arts',
  经济学: 'Economics',
  法学: 'Law',
  理学: 'Science',
  农学: 'Agriculture',
  历史学: 'History',
  哲学: 'Philosophy',
  军事学: 'Military Science',
  交叉学科: 'Interdisciplinary',
};

const CITY_EN: Record<string, string> = {
  武汉: 'Wuhan',
  武汉市: 'Wuhan',
  襄阳: 'Xiangyang',
  襄阳市: 'Xiangyang',
  宜昌: 'Yichang',
  宜昌市: 'Yichang',
  荆州: 'Jingzhou',
  荆州市: 'Jingzhou',
  黄石: 'Huangshi',
  黄石市: 'Huangshi',
  黄冈: 'Huanggang',
  黄冈市: 'Huanggang',
  十堰: 'Shiyan',
  十堰市: 'Shiyan',
  孝感: 'Xiaogan',
  孝感市: 'Xiaogan',
  荆门: 'Jingmen',
  荆门市: 'Jingmen',
  咸宁: 'Xianning',
  咸宁市: 'Xianning',
  恩施: 'Enshi',
  恩施州: 'Enshi',
  随州: 'Suizhou',
  随州市: 'Suizhou',
  鄂州: 'Ezhou',
  鄂州市: 'Ezhou',
  仙桃: 'Xiantao',
  潜江: 'Qianjiang',
  天门: 'Tianmen',
  湖北: 'Hubei',
};

const TIMELINE_2027_EN: Record<number, { window: string; title: string; detail: string }> = {
  1: {
    window: 'Late Feb – Early Mar 2027',
    title: 'Provincial Policy & Charters',
    detail: 'Hubei Dept. of Education releases the 2027 transfer exam notice; universities publish enrollment quotas, eligibility, and subjects.',
  },
  2: {
    window: 'Mid – Late Mar 2027',
    title: 'Online Registration (1 School × 1 Major)',
    detail: 'Each candidate may apply to only one university and one major; live applicant counts are published daily during the window.',
  },
  3: {
    window: 'Early Apr 2027',
    title: 'Qualification Review & Fee Payment',
    detail: 'Universities verify eligibility and issue exam admission tickets; special & veteran tracks complete supplemental verification.',
  },
  4: {
    window: 'Mid-Apr 2027 (Est. Apr 17)',
    title: 'Unified Written Examination',
    detail: 'Public English (provincial unified) + 1–2 major courses (university-set). Note the 2024+ non-MCQ format trend and 30% single-subject floor.',
  },
  5: {
    window: 'May 2027',
    title: 'Score Release & Admission',
    detail: 'Universities publish score cutoffs and initial admission lists; candidates failing either 30% floor are ineligible.',
  },
  6: {
    window: 'Late May – Jun 2027',
    title: 'Supplemental Round (Clearing)',
    detail: 'Unfilled regular seats open for supplemental applications, primarily in private universities where applicants fell short of quota.',
  },
};

const GUIDANCE_EN: Record<string, { title: string; body: string }> = {
  公办格局: {
    title: 'Public Seats Stay Tight (~19%)',
    body: 'Public regular quotas fell from their 2021 peak and now account for under 20% of seats; targeting public universities requires strong English and major-course margins.',
  },
  总量走势: {
    title: 'Total Quotas & Applicants Stabilizing',
    body: 'Overall enrollment scale and applicant volume have entered a plateau phase; competition varies sharply by major rather than province-wide averages.',
  },
  单科门槛: {
    title: 'Dual 30% Single-Subject Cutoff Floor',
    body: 'Starting in 2026, candidates must score ≥30% on both Public English and each major exam to qualify for admission—avoid severe subject imbalance.',
  },
  志愿机制: {
    title: 'Single Choice (1 School × 1 Major)',
    body: 'With only one choice allowed, cluster backup schools sharing the same major exam subject so you can pivot cleanly during live registration.',
  },
  补录机会: {
    title: 'Supplemental Seats Concentrate in Private Schools',
    body: 'Over 4,000+ unfilled seats entered supplemental admission in recent cycles, mostly in private colleges—passing the dual 30% floor preserves a safety net.',
  },
  免试专项: {
    title: 'Three Dedicated Admission Channels',
    body: 'Low-income Special Plan, Retired Military Veterans, and Skills Competition winners follow separate quotas or exemption tracks—verify eligibility early.',
  },
};

export function trSchoolType(type: string | null | undefined, locale: Locale): string {
  if (!type) return '';
  if (locale === 'zh') return type;
  return SCHOOL_TYPE_EN[type] ?? type;
}

export function trTrack(track: string, locale: Locale): string {
  if (locale === 'en') return TRACK_EN[track] ?? track;
  return TRACK_ZH[track] ?? track;
}

export function trCategory(category: string | null | undefined, locale: Locale): string {
  if (!category) return '';
  if (locale === 'zh') return category;
  return CATEGORY_EN[category] ?? category;
}

export function trCity(city: string | null | undefined, locale: Locale): string {
  if (!city) return locale === 'en' ? 'Hubei' : '湖北';
  if (locale === 'zh') return city;
  return CITY_EN[city] ?? city;
}

export function trTimelineNode(
  node: { step: number | string; window: string; title: string; detail: string },
  locale: Locale,
): { window: string; title: string; detail: string } {
  if (locale === 'zh') return { window: node.window, title: node.title, detail: node.detail };
  const mapped = TIMELINE_2027_EN[Number(node.step)];
  return mapped ?? { window: node.window, title: node.title, detail: node.detail };
}

export function trGuidanceItem(
  item: { tag: string; title: string; body: string },
  locale: Locale,
): { title: string; body: string } {
  if (locale === 'zh') return { title: item.title, body: item.body };
  const mapped = GUIDANCE_EN[item.tag];
  return mapped ?? { title: item.title, body: item.body };
}

export function formatNum(n: number | null | undefined, locale: Locale, empty = '—'): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return empty;
  return n.toLocaleString(locale === 'en' ? 'en-US' : 'zh-CN');
}

export function useI18n() {
  const { locale, isEn, setLocale, toggleLocale } = useUiSettings();

  const t = useCallback(
    (zh: string, en: string) => (locale === 'en' ? en : zh),
    [locale],
  );

  const fmt = useCallback(
    (n: number | null | undefined, empty = '—') => formatNum(n, locale, empty),
    [locale],
  );

  return {
    locale,
    isEn,
    setLocale,
    toggleLocale,
    t,
    fmt,
    trSchoolType: (type?: string | null) => trSchoolType(type, locale),
    trTrack: (track: string) => trTrack(track, locale),
    trCategory: (cat?: string | null) => trCategory(cat, locale),
    trCity: (city?: string | null) => trCity(city, locale),
    trSchool: (name?: string | null) => trSchoolName(name, locale),
    trRawSchool: (raw?: string | null) => trRawSchoolName(raw, locale),
    trMajor: (name?: string | null) => trMajorName(name, locale),
    trJuniorMajor: (name?: string | null) => trJuniorMajorName(name, locale),
    trVocCategory: (name?: string | null) => trVocCategory(name, locale),
    trCourse: (name?: string | null) => trCourseName(name, locale),
    trAuthority: (auth?: string | null) => trAuthority(auth, locale),
    trEvent: (ev?: string | null) => trTransitionEvent(ev, locale),
    trSourceType: (src?: string | null) => trSourceType(src, locale),
    trTotalScore: (txt?: string | null) => trTotalScoreText(txt, locale),
    trSingleCourseLine: (txt?: string | null) => trSingleCourseLine(txt, locale),
    trTuition: (txt?: string | null) => trTuitionText(txt, locale),
    trMatchReason: (reason?: string | null) => trMatchReason(reason, locale),
    trPolicyNode: (node: { year: number; direction: string; title: string; detail: string }) =>
      trPolicyNode(node, locale),
    trTimelineNode: (node: { step: number | string; window: string; title: string; detail: string }) =>
      trTimelineNode(node, locale),
    trGuidanceItem: (item: { tag: string; title: string; body: string }) =>
      trGuidanceItem(item, locale),
  };
}
