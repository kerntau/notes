'use client';

import type { compareSchools } from '@/lib/zsb/school-comparison';
import { CompareButton } from '@/components/schools/compare/provider';

import { schoolCategoryOf, type PlanRow, type Track } from '@/lib/zsb/query';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AdmissionsPhone } from '@/components/zsb/admissions-phone';
import { AdaptiveDialog } from '@/components/ui/adaptive-dialog';

import { ChevronRight, ExternalLink, Globe, MapPin, Phone, ZoomIn } from '@/components/ui/icons';
import type { SchoolEntity, SchoolProfileDetail } from '@/lib/zsb/data';
import { AdmissionYear, AdmissionFigures, AdmissionNavigation } from '@/components/ui/admission-details';
import { formatNumber } from '@/lib/zsb/metrics';
import { CampusImage } from './campus-image';
import { campusSources } from '../campus-sources';
import { SchoolEmblem } from '@/components/ui/domain-badges';

/** 提取主招办电话（单号防移动端按钮折行爆框，完整号码与值班时段保留在联系面板）。 */
function formatShortPhone(raw: string): string {
  const clean = raw
    .replace(/[（(][^）)]*[）)]/g, '')
    .split(/[；;]/)[0]
    .replace(/\s+/g, ' ')
    .trim();
  const parts = clean.split(/[、/,，]/).map((s) => s.trim()).filter(Boolean);
  return parts[0] || raw;
}

/** 把查询入口与院校身份放在同一屏，窄屏使用底部面板查看完整联系方式。 */
export function SchoolHero({
  entity,
  profile,
  year,
  chooseYear,
  track,
  rows,
  summary,
  showHistory,
}: {
  entity: SchoolEntity;
  profile: SchoolProfileDetail | null;
  year: number;
  track: Track;
  rows: PlanRow[];
  chooseYear: (year: number) => void;
  summary: ReturnType<typeof compareSchools>[number];
  showHistory: () => void;
}) {
  const [showContact, setShowContact] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const category = schoolCategoryOf(entity);
  const schoolParts = entity.name.match(/^(.+?(?:大学|学院))(.+学院)$/);
  const phone = profile?.admissionsPhone ?? entity.admissionsPhone ?? null;
  const shortPhone = phone ? formatShortPhone(phone) : null;
  const phoneHours = profile?.phoneHours ?? entity.phoneHours ?? null;
  const website = profile?.website ?? entity.website ?? null;
  const zsbWebsite = profile?.zsbWebsite ?? entity.zsbWebsite ?? null;
  const founded = profile?.founded ?? entity.founded ?? null;

  const previous = year - 1;
  const prior = entity.admissionsByYear[previous]?.total;
  const change = prior == null || summary.total == null ? null : summary.total - prior;
  const features = entity.highlights?.filter((text) => text !== '独立学院' && !text.includes('转设')).slice(0, 2) ?? [];
  const dial = shortPhone?.replace(/[^0-9+]/g, '');
  const contacts = (
    <>
      {phone && shortPhone && <AdmissionsPhone phone={phone} display={shortPhone} hours={phoneHours} />}
      {zsbWebsite && (
        <Button variant="secondary" size="sm" asChild>
          <a href={zsbWebsite} target="_blank" rel="noreferrer"><ExternalLink size={15} aria-hidden />专升本工作网</a>
        </Button>
      )}
      {website && (
        <Button variant="secondary" size="sm" asChild>
          <a href={website} target="_blank" rel="noreferrer"><Globe size={15} aria-hidden />学校官网</a>
        </Button>
      )}
    </>
  );

  const source = campusSources[entity.id];
  return (
    <header className="min-w-0">
      <AdmissionNavigation directory="schools" title={entity.name}>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <CompareButton schoolId={entity.id} year={year} label="对比" />
        {(phone || website || zsbWebsite) && (
          <>
            <div className="hidden flex-wrap justify-end gap-2 lg:flex">{contacts}</div>
            <Button aria-haspopup="dialog" variant="ghost" className="text-primary lg:hidden" onClick={() => setShowContact(true)}>
              <Phone size={16} />联系学校
            </Button>
            <AdaptiveDialog title={`联系${entity.name}`} open={showContact} close={() => setShowContact(false)} fitContent>
              <div className="space-y-3 break-words text-base">
                {phone && <p><strong>招生电话</strong>　{phone}</p>}
                {phoneHours && <p><strong>接听时间</strong>　{phoneHours}</p>}
                <div className="flex flex-wrap gap-2">
                  {dial && /^\+?\d{7,14}$/.test(dial) && (
                    <Button asChild><a href={'tel:' + dial}><Phone size={16} />拨打 {shortPhone}</a></Button>
                  )}
                  {contacts}
                </div>
              </div>
            </AdaptiveDialog>
          </>
        )}
        </div>
      </AdmissionNavigation>
      <div className="school-intro">
        <div className="school-identity">
          <SchoolEmblem schoolId={entity.id} badge={entity.badge} name={entity.name} type={entity.type} size="xl" className="school-seal" />
          <div className="min-w-0">
            <h1 className="page-title">
              {schoolParts ? (
                <><span className="inline-block">{schoolParts[1]}</span><span className="inline-block">{schoolParts[2]}</span></>
              ) : entity.name}
            </h1>
            <div className="school-subline">
              <span><MapPin size={15} />{entity.location ?? '湖北'}</span>
              <span>{category}</span>
              {founded && <span>{founded} 年建校</span>}
              {features.length > 0 && <span className="school-distinction">{features[0]}{features[1] && <span className="hidden lg:inline"> · {features[1]}</span>}</span>}
            </div>
          </div>
        </div>
        <div className="school-recruitment tnum">
          <AdmissionYear year={year} years={[...entity.years].reverse()} onChange={chooseYear} />
          <span>{!entity.isActive2026 && entity.lastYear === year ? '最近招生 · ' : ''}{summary.count} 个专业</span>
          {change != null && previous && (
            <span className="school-delta">较 {previous} 年{change === 0 ? '持平' : (change > 0 ? '增招 ' : '减招 ') + formatNumber(Math.abs(change)) + ' 人'}</span>
          )}
          <button type="button" onClick={showHistory}>历年招生<ChevronRight size={15} /></button>
        </div>
        <AdmissionFigures track={track} rows={rows} school={entity.admissionsByYear[year]} year={year} plan={summary.total} regular={summary.regular} applicants={summary.applicants} rate={summary.ratePct} />
        {source && (
          <button type="button" className="campus-view" onClick={() => setShowImage(true)} aria-label="放大校园实景" aria-haspopup="dialog">
            <CampusImage id={entity.id} name={entity.name} />
            <span><ZoomIn size={17} /></span>
          </button>
        )}
      </div>
      <AdaptiveDialog title={entity.name + ' · 校园实景'} open={showImage} close={() => setShowImage(false)} width={960} fitContent>
        <div className="campus-zoom">
          <CampusImage id={entity.id} name={entity.name} original />
          <a href={source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary">
            图片来源 · {source?.includes('gaokao.cn') ? '掌上高考' : entity.name}<ExternalLink size={14} />
          </a>
        </div>
      </AdaptiveDialog>
    </header>
  );
}
