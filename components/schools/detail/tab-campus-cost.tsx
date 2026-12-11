'use client';

import { Card, Tag } from 'antd';
import { Banknote, BedDouble, MapPin, Receipt } from 'lucide-react';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { RichLine } from '@/components/ui/rich-text';

export function TabCampusCost({
  entity,
  profile,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
}) {
  const costLines = profile?.sections.cost ?? [];
  const campusLines = profile?.sections.campus ?? [];

  const tuitionDisplay = entity.tuitionRange
    ? entity.tuitionRange[0] === entity.tuitionRange[1]
      ? `${entity.tuitionRange[0].toLocaleString('zh-CN')} 元/年`
      : `${entity.tuitionRange[0].toLocaleString('zh-CN')}–${entity.tuitionRange[1].toLocaleString('zh-CN')} 元/年`
    : entity.latestTuitionText || '按本校同专业普通本科标准执行';

  const totalCostDisplay = entity.estimatedAnnualCostRange
    ? entity.estimatedAnnualCostRange[0] === entity.estimatedAnnualCostRange[1]
      ? `约 ${entity.estimatedAnnualCostRange[0].toLocaleString('zh-CN')} 元/年`
      : `约 ${entity.estimatedAnnualCostRange[0].toLocaleString('zh-CN')}–${entity.estimatedAnnualCostRange[1].toLocaleString('zh-CN')} 元/年`
    : '按专业学费与当年住宿标准核实';

  return (
    <div className="space-y-5">
      {/* 统一 4 列成本概览带 */}
      <Card styles={{ body: { padding: 0 } }}>
        <div className="tnum grid divide-y divide-[var(--c-border)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
              <Banknote size={13} className="text-[var(--c-accent)]" aria-hidden />
              学费参考区间
            </p>
            <p className="mt-1.5 text-sm font-bold text-[var(--c-fg)]">{tuitionDisplay}</p>
          </div>
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
              <BedDouble size={13} className="text-[var(--c-emerald)]" aria-hidden />
              住宿费与规格
            </p>
            <p className="mt-1.5 text-sm font-bold text-[var(--c-fg)]">
              {profile?.dormSummary || '简章未单列具体金额'}
            </p>
          </div>
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
              <Receipt size={13} className="text-[var(--c-amber)]" aria-hidden />
              年均学宿总支出估算
            </p>
            <p className="mt-1.5 text-sm font-bold text-[var(--c-fg)]">{totalCostDisplay}</p>
            {entity.tuitionRange && !entity.dormFeeRange && (
              <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">暂不含未公布住宿费</p>
            )}
          </div>
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
              <MapPin size={13} className="text-[var(--c-violet)]" aria-hidden />
              报名考试费
            </p>
            <p className="mt-1.5 text-xs font-semibold leading-5 text-[var(--c-fg)]">
              {profile?.applicationFee || '按省教育厅当年统一标准执行'}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card
          title="学费标准、学分制与代收费用"
          extra={<Tag className="m-0 text-xs">{entity.schoolCategory ?? entity.type ?? '本科'}收费口径</Tag>}
        >
          {costLines.length > 0 ? (
            <div className="space-y-3 text-sm leading-7 text-[var(--c-fg-sub)]">
              {costLines.map((line, idx) => (
                <p key={idx}><RichLine text={line} /></p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--c-muted-fg)]">暂无独立采集的学费文字记录，请以该校最新招生简章与新生报到须知为准。</p>
          )}
        </Card>

        <Card
          title="校区分布、报到与校园生活"
          extra={entity.location && <Tag className="m-0 text-xs">{entity.location}</Tag>}
        >
          <div className="space-y-3.5 text-sm leading-7 text-[var(--c-fg-sub)]">
            {(profile?.address || entity.address || profile?.complaintContact) && (
              <div className="space-y-1.5 border-b border-[var(--c-border)] pb-3 text-xs leading-5">
                {(profile?.address || entity.address) && (
                  <p className="text-[var(--c-fg)]">
                    <span className="text-[var(--c-muted-fg)]">主校区地址：</span>
                    {profile?.address || entity.address}
                  </p>
                )}
                {profile?.complaintContact && (
                  <p className="text-[var(--c-fg-sub)]">
                    <span className="text-[var(--c-muted-fg)]">监督与联系：</span>
                    {profile.complaintContact}
                  </p>
                )}
              </div>
            )}
            {campusLines.length > 0 ? (
              <div className="space-y-3">
                {campusLines.map((line, idx) => (
                  <p key={idx}><RichLine text={line} /></p>
                ))}
              </div>
            ) : (
              <p className="text-[var(--c-muted-fg)]">暂无官方专项说明，不作推测。</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
