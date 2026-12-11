'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Collapse, Tag } from 'antd';
import { Check, Copy, ExternalLink, Phone } from 'lucide-react';
import type { SchoolEntity } from '@/lib/zsb/data';
import { schoolCategoryOf, type QueryItem } from '@/lib/zsb/query';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

export function UnmatchedVerifyPanel({
  vague,
  unavailable,
  schoolById,
}: {
  vague: QueryItem[];
  unavailable: QueryItem[];
  schoolById: Map<string, SchoolEntity>;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (vague.length === 0 && unavailable.length === 0) return null;

  const copyPhone = (key: string, phone: string) => {
    navigator.clipboard?.writeText(phone).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }).catch(() => {});
  };

  const list = [
    ...vague.map((item) => ({ item, tag: '模糊/前置条件' as const })),
    ...unavailable.map((item) => ({ item, tag: '范围未公布' as const })),
  ];

  return (
    <Collapse
      items={[
        {
          key: 'unmatched-verify',
          label: (
            <span className="tnum text-xs font-semibold text-[var(--c-amber)]">
              待致电招办核实清单：模糊「相同或相近专业」({vague.length} 条) · 报考范围未公布 ({unavailable.length} 条)
            </span>
          ),
          children: (
            <div className="space-y-3 text-xs">
              <p className="text-[var(--c-fg-sub)]">
                为避免误导报考，以下简章使用「相同或相近专业」、附带前置条件或暂未公布范围的计划未计入上方确定可报列表；下方已直接附带各校招生办电话与官网入口，可直接联系核实资格。
              </p>
              <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                {list.map(({ item, tag }) => {
                  const school = schoolById.get(item.row.schoolId);
                  const cat = schoolCategoryOf(item.row);
                  const phone = school?.admissionsPhone ?? null;
                  const key = `${tag}-${item.id}`;
                  return (
                    <li key={key} className="space-y-1.5 px-3.5 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {item.row.school}
                          </Link>
                          <span className="text-[var(--c-muted-fg)]">/</span>
                          <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                            {item.row.major}
                          </Link>
                          <Tag color={cat === '公办' ? 'green' : cat === '独立学院' ? 'purple' : 'default'} className="m-0 text-xs">
                            {cat}
                          </Tag>
                          <Tag color={tag === '模糊/前置条件' ? 'orange' : 'default'} className="m-0 text-xs">
                            {tag}
                          </Tag>
                        </div>
                        <span className="tnum font-mono font-semibold text-[var(--c-fg)]">
                          {fmt(item.plan)} 人
                        </span>
                      </div>

                      {item.row.scope && (
                        <p className="text-[var(--c-muted-fg)]">简章原文：{item.row.scope}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {phone && (
                          <button
                            type="button"
                            onClick={() => copyPhone(key, phone)}
                            className="tnum inline-flex cursor-pointer items-center gap-1 rounded-sm border border-[var(--c-border)] bg-[var(--c-bg)] px-2 py-0.5 font-medium text-[var(--c-fg)] transition-colors hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
                          >
                            <Phone size={11} aria-hidden />
                            <span>招办：{phone}</span>
                            {school?.phoneHours && <span className="text-[var(--c-muted-fg)]">({school.phoneHours})</span>}
                            {copiedKey === key ? (
                              <Check size={11} className="text-[var(--c-emerald)]" aria-hidden />
                            ) : (
                              <Copy size={10} className="text-[var(--c-muted-fg)]" aria-hidden />
                            )}
                          </button>
                        )}
                        {(school?.zsbWebsite || school?.website) && (
                          <a
                            href={school.zsbWebsite || school.website || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                          >
                            {school.zsbWebsite ? '专升本工作网' : '学校官网'}
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
                        <Link
                          href={`/schools/${item.row.schoolId}?tab=overview`}
                          className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]"
                        >
                          查看报考提示 →
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ),
        },
      ]}
    />
  );
}
