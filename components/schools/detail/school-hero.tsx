'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Tooltip } from 'antd';
import { Check, Copy, ExternalLink, Globe, MapPin, Phone } from 'lucide-react';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { withBase } from '@/lib/zsb/base-path';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { cn } from '@/components/ui/cn';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

/** 提取主招办电话（单号防移动端按钮折行爆框，多号与值班时段放 Tooltip 展示）。 */
function formatShortPhone(raw: string): string {
  const clean = raw
    .replace(/[（(][^）)]*[）)]/g, '')
    .split(/[；;]/)[0]
    .replace(/\s+/g, ' ')
    .trim();
  const parts = clean.split(/[、/,，]/).map((s) => s.trim()).filter(Boolean);
  return parts[0] || raw;
}

export function SchoolHero({
  entity,
  profile,
  latestYear,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  latestYear: number;
}) {
  const [copied, setCopied] = useState(false);
  const category = entity.schoolCategory ?? (entity.type === '公办' ? '公办' : '民办');
  const phone = profile?.admissionsPhone ?? entity.admissionsPhone ?? null;
  const shortPhone = phone ? formatShortPhone(phone) : null;
  const phoneHours = profile?.phoneHours ?? entity.phoneHours ?? null;
  const website = profile?.website ?? entity.website ?? null;
  const zsbWebsite = profile?.zsbWebsite ?? entity.zsbWebsite ?? null;
  const address = profile?.address ?? entity.address ?? null;
  const founded = profile?.founded ?? entity.founded ?? null;
  const confidence = profile?.confidence ?? entity.profileConfidence ?? null;
  const sourcesCount = profile?.sourcesCount ?? entity.sourcesCount ?? 0;

  const handleCopyPhone = () => {
    if (!phone) return;
    navigator.clipboard?.writeText(shortPhone || phone).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  return (
    <section
      className="school-banner text-white"
      style={{ backgroundImage: `url(${withBase('/images/school-header-bg.jpg')})` }}
    >
      <div className="w-wide relative z-10 px-4 py-5 sm:px-6 sm:py-8">
        <nav aria-label="面包屑" className="mb-3.5 flex flex-wrap items-center gap-1.5 text-xs text-white/65 sm:mb-4">
          <Link href="/" className="!text-white/70 transition-colors hover:!text-white">首页</Link>
          <span aria-hidden className="text-white/40">/</span>
          <Link href="/schools" className="!text-white/70 transition-colors hover:!text-white">院校库</Link>
          <span aria-hidden className="text-white/40">/</span>
          <span aria-current="page" className="font-medium text-white">{entity.name}</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          {/* 移动端：校徽+校名横排顶行，下方简介/地址/操作按钮全宽展开，彻底消除窄缝折行与电话爆框 */}
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center gap-3 sm:items-start sm:gap-4">
              <div className="flex aspect-square shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-md ring-2 ring-white/25">
                <SchoolEmblem schoolId={entity.id} badge={entity.badge} name={entity.name} type={entity.type} size="lg" className="border-0 sm:h-16 sm:w-16" />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl">{entity.name}</h1>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      'rounded-sm px-2 py-0.5 text-xs font-semibold leading-5',
                      category === '公办'
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : category === '独立学院'
                          ? 'bg-purple-400/25 text-purple-100'
                          : 'bg-black/30 text-white/90',
                    )}
                  >
                    {category === '独立学院' ? '独立学院' : `${category}本科`}
                  </span>
                  <span
                    className={cn(
                      'rounded-sm px-2 py-0.5 text-xs font-semibold leading-5',
                      entity.isActive2026 ? 'bg-amber-400/20 text-[var(--c-banner-gold)]' : 'bg-red-500/25 text-red-200',
                    )}
                  >
                    {entity.status}
                  </span>
                  {confidence && (
                    <Tooltip title={`本档案共核验 ${sourcesCount} 条来源，可信度：${confidence}`}>
                      <span className="cursor-help rounded-sm bg-black/25 px-2 py-0.5 text-xs leading-5 text-white/80">
                        可信度·{confidence}
                      </span>
                    </Tooltip>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-xs leading-5 text-white/75 sm:pl-[80px]">
              <p className="text-pretty">
                {entity.location ?? '湖北'}
                {founded ? ` · ${founded} 年建校` : ''}
                {` · 主管：${entity.authority ?? '湖北省教育厅'}`}
                {` · 在招 ${entity.years.length} 年（${entity.firstYear ?? '—'}—${entity.lastYear ?? '—'}）`}
                {entity.aliases.length > 0 && ` · 曾用名：${entity.aliases.join('、')}`}
              </p>
              {address && (
                <p className="flex items-start gap-1.5 text-white/70">
                  <MapPin size={12} className="mt-1 shrink-0 text-white/55" aria-hidden />
                  <span className="min-w-0 break-words sm:truncate">{address}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                {shortPhone && (
                  <Tooltip title={phoneHours ? `${phone}（${phoneHours}）` : phone}>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="tnum inline-flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-semibold text-[var(--c-fg)] shadow-xs transition-colors hover:bg-white/90"
                    >
                      <Phone size={12} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                      <span className="truncate whitespace-nowrap">招办 {shortPhone}</span>
                      {copied ? <Check size={12} className="shrink-0 text-[var(--c-emerald)]" aria-hidden /> : <Copy size={11} className="shrink-0 text-[var(--c-muted-fg)]" aria-hidden />}
                    </button>
                  </Tooltip>
                )}
                {zsbWebsite && (
                  <a
                    href={zsbWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-black/30 px-2.5 font-medium !text-white/95 transition-colors hover:bg-black/45"
                  >
                    <ExternalLink size={12} aria-hidden />
                    <span>专升本工作网</span>
                  </a>
                )}
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-black/30 px-2.5 font-medium !text-white/90 transition-colors hover:bg-black/45"
                  >
                    <Globe size={12} aria-hidden />
                    <span>学校官网</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 右侧：无白边深墨压暗 KPI 数据带（移动端收紧高度不霸占首屏） */}
          <div className="tnum grid grid-cols-2 divide-x divide-y divide-white/10 overflow-hidden rounded-lg bg-black/30 sm:grid-cols-4 sm:divide-y-0 lg:shrink-0">
            <div className="px-3.5 py-2.5 sm:px-5 sm:py-3">
              <p className="text-xs text-white/65">{latestYear} 总计划</p>
              <p className="mt-0.5 text-base font-bold text-white sm:mt-1 sm:text-lg">{fmt(entity.latestPlan)} 人</p>
            </div>
            <div className="px-3.5 py-2.5 sm:px-5 sm:py-3">
              <p className="text-xs text-white/65">{latestYear} 报名人数</p>
              <p className="mt-0.5 text-base font-bold text-white sm:mt-1 sm:text-lg">
                {entity.latestApplicants != null ? `${fmt(entity.latestApplicants)} 人` : '未公布'}
              </p>
            </div>
            <div className="px-3.5 py-2.5 sm:px-5 sm:py-3">
              <p className="text-xs text-white/65">计划 / 报名比</p>
              <p className="mt-0.5 text-base font-bold text-[var(--c-banner-gold)] sm:mt-1 sm:text-lg">
                {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
              </p>
            </div>
            <div className="px-3.5 py-2.5 sm:px-5 sm:py-3">
              <p className="text-xs text-white/65">{latestYear} 招生专业</p>
              <p className="mt-0.5 text-base font-bold text-white sm:mt-1 sm:text-lg">{entity.latestMajorCount} 个</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
