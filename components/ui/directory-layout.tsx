'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { formatNumber, formatPercent, getRateTextClass } from '@/lib/zsb/metrics';
import { Button } from './button';
import { Checkbox } from './checkbox';
import { SelectField } from './select';
import { SearchField } from './search-field';
import { AdaptiveDialog } from './adaptive-dialog';
import { cn } from './cn';
import { CategoryGlyph } from './domain-badges';
import { FilterOptions } from './filter-options';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, GraduationCap, Info, Layers, MapPin, RotateCcw, Search, SlidersHorizontal, X } from './icons';
import { PageHeader } from './page-header';
import { RateLegend } from './rate-legend';
import './directory.css';

type Option = { value: string; label: string; count?: number };
type Criterion = 'type' | 'city' | 'trait' | 'category' | 'course';
type Field = { key: Criterion; label: string; placeholder: string; options: Option[] };
type Conditions = { status: string; eligible: string; sort: string; q: string } & Partial<Record<Criterion, string>>;
type Match = { label: string; ready: boolean };
type Change = (patch: Partial<Conditions>) => void;

const sharedSorts: Option[] = [
  { value: 'latestPlan', label: '总计划最多' },
  { value: 'latestPlanAsc', label: '总计划最少' },
  { value: 'regular', label: '普通计划最多' },
  { value: 'regularAsc', label: '普通计划最少' },
  { value: 'applicants', label: '普通报名最多' },
  { value: 'applicantsAsc', label: '普通报名最少' },
  { value: 'rateAsc', label: '计划报名比从低到高' },
  { value: 'rateDesc', label: '计划报名比从高到低' },
];

/** 搜索时默认按命中程度排列，用户指定的排序优先。 */
export function directorySort({ q, sort }: Conditions) {
  if (sort && sort !== 'relevance') return sort;
  return q.trim() ? 'relevance' : 'latestPlan';
}

const columns = [
  { label: '总计划', descending: 'latestPlan', ascending: 'latestPlanAsc' },
  { label: '普通计划', descending: 'regular', ascending: 'regularAsc' },
  { label: '普通报名', descending: 'applicants', ascending: 'applicantsAsc' },
  { label: '计划报名比', descending: 'rateDesc', ascending: 'rateAsc' },
];

/** 有效金额或名额排在缺项之前，升降序均保留数值为零的记录。 */
export function orderMetric(a: number | null | undefined, b: number | null | undefined, sort: string) {
  if (a == null || b == null) return Number(a == null) - Number(b == null);
  return sort.endsWith('Asc') ? a - b : b - a;
}

function MatchOption({ match, values, update }: { match?: Match; values: Conditions; update: Change }) {
  return match ? (
    <Checkbox label="仅看可报" value={values.eligible === '1'} isDisabled={!match.ready || values.status === 'stopped'}
      onChange={(checked) => update({ eligible: checked ? '1' : '' })} />
  ) : (
    <Link prefetch={false} href="/eligible/#major-search" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary">
      <GraduationCap size={18} />选择专科
    </Link>
  );
}

/** 门类名称与人数始终同时出现，避免考生仅凭图标猜测。 */
function Categories({ options, active, choose, drawer = false }: {
  options: Option[];
  active?: string;
  choose: Change;
  drawer?: boolean;
}) {
  return (
    <div className={drawer ? 'category-options' : 'category-rail scroll-x-thin'} aria-label="学科门类" role="group">
      {options.map(({ value, label, count }) => (
        <button type="button" key={value} aria-pressed={value === (active || '')}
          onClick={() => choose({ category: value })}>
          {value ? <CategoryGlyph category={value} size={19} /> : <Layers size={18} />}
          {label}<span className="tnum">{count}</span>
        </button>
      ))}
    </div>
  );
}

/** 窄屏只放下完整的门类名，其他门类在底部面板里一次展示。 */
function CategoryPicker({ options, active, choose }: { options: Option[]; active?: string; choose: Change }) {
  const [open, setOpen] = useState(false);
  const shortcuts = options.slice(0, 3);
  const selected = options.find((item) => item.value === active);
  if (selected && !shortcuts.includes(selected)) shortcuts[2] = selected;

  return (
    <>
      <Categories options={options} active={active} choose={choose} />
      <div className="category-picker" role="group" aria-label="学科门类">
        {shortcuts.map(({ value, label, count }) => (
          <button key={value} type="button" aria-pressed={value === (active || '')} onClick={() => choose({ category: value })}>
            {value ? label : '全部'}<span className="tnum">{count}</span>
          </button>
        ))}
        {options.length > shortcuts.length && <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} aria-label="更多学科门类">
          更多<ChevronDown size={14} />
        </button>}
      </div>
      <AdaptiveDialog open={open} close={() => setOpen(false)} title="学科门类" width={480} fitContent>
        <Categories drawer options={options} active={active} choose={(patch) => { choose(patch); setOpen(false); }} />
      </AdaptiveDialog>
    </>
  );
}

function DirectoryFilters({ fields, values, update, match, compact = false }: {
  fields: Field[]; values: Conditions; update: Change; match?: Match; compact?: boolean;
}) {
  return (
    <>
      {fields.map(({ key, label, placeholder, options }) => {
        const current = values[key];
        if (key === 'type') {
          return (
            <div key={key} className="min-w-0 shrink-0">
              {compact && <p className="mb-2 font-semibold">{label}</p>}
              <FilterOptions label={label} value={current || 'all'} options={options} onChange={(type) => update({ type })} />
            </div>
          );
        }
        if (key === 'category') {
          return compact && (
            <div key={key}>
              <p className="mb-2 font-semibold">{label}</p>
              <Categories drawer options={options} active={current} choose={update} />
            </div>
          );
        }
        return (
          <SelectField key={key} label={label} isLabelHidden={!compact} hasClear placeholder={placeholder}
            hasSearch={key === 'course'} searchPlaceholder="搜索专业课名称" emptySearchText="未找到该专业课"
            value={current || null} options={options} onChange={(value) => update({ [key]: value ?? '' })}
            containerClassName={cn('min-w-0', !compact && (key === 'city' ? 'w-34' : 'w-46'))} />
        );
      })}
      <div className={cn('flex shrink-0 flex-wrap items-center gap-2', compact && 'border-t border-border pt-3')}>
        <MatchOption match={match} values={values} update={update} />
        {compact && match && <Button variant="ghost" asChild><Link prefetch={false} href="/eligible/#major-search">切换专科</Link></Button>}
        {compact && <p className="w-full text-sm text-muted-foreground">{match?.label || '选择专科专业后，可筛选有对应名额的招生计划。'}</p>}
      </div>
    </>
  );
}

/** 目录搜索、状态与排序共享一套规则。移动端筛选使用草稿，应用后再更新结果。 */
export function DirectoryTools({
  title, placeholder, params, update, total, activeCount, sorts, fields, draftFields, match, count, onReset, action,
}: {
  title: string;
  placeholder: string;
  params: Conditions;
  update: Change;
  total: number;
  activeCount: number;
  sorts: Option[];
  fields: Field[];
  draftFields?: (values: Conditions) => Field[];
  match?: Match;
  count: string;
  action?: ReactNode;
  onReset?: () => void;
}) {
  const [draft, setDraft] = useState<Conditions | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const changeDraft = (patch: Partial<Conditions>) => setDraft((previous) => previous && ({ ...previous, ...patch }));
  const category = fields.find((item) => item.key === 'category');
  const city = fields.find((item) => item.key === 'city');
  const nature = fields.find((item) => item.key === 'type');
  const selected = fields.filter(({ key }) => params[key] && params[key] !== 'all');
  const onlyEligible = !!match && params.eligible === '1';
  const filterCount = selected.length + Number(onlyEligible);
  const status = [
    { value: 'active', label: '2026 在招 ' + activeCount },
    { value: 'all', label: '全部 ' + total },
    { value: 'stopped', label: '2026 未招 ' + (total - activeCount) },
  ];
  const setStatus = (status: string) => update({ status, eligible: status === 'stopped' ? '' : params.eligible });
  const sortOptions = [...sharedSorts, ...sorts];
  if (params.q.trim()) sortOptions.unshift({ value: 'relevance', label: '按匹配度' });
  useEffect(() => { setDraft(null); }, [params]);

  return (
    <>
      <PageHeader className="directory-heading" title={title} actions={
        <>
          {action}
          <div className="lg:hidden">
            <SelectField label="招生状态" isLabelHidden variant="ghost" value={params.status}
              options={status} onChange={setStatus}
              renderValue={(option) => option.value === 'all' ? '历年全部' : option.value === 'stopped' ? '2026 未招' : '2026 在招'} />
          </div>
          <div className="hidden lg:block">
            <FilterOptions label="招生状态" value={params.status} onChange={setStatus} options={status} />
          </div>
        </>
      } />
      <div className="directory-query">
        <SearchField label={placeholder} placeholder={placeholder} isLabelHidden value={params.q}
          onChange={(q) => update({ q })} hasClear startIcon={<Search size={18} />} containerClassName="min-w-0 flex-1" />
        <Button aria-haspopup="dialog" onClick={() => setDraft(params)} className="lg:hidden"
          variant={filterCount ? 'default' : 'secondary'} size="lg">
          <SlidersHorizontal size={18} />{filterCount ? '筛选 ' + filterCount : '筛选'}
        </Button>
        <div className="hidden items-center gap-3 lg:flex">
          <DirectoryFilters fields={fields} values={params} update={update} match={match} />
        </div>
      </div>

      {category && <CategoryPicker options={category.options} active={params.category} choose={update} />}
      <div className="directory-status">
        {match && (
          <div className="hidden flex-wrap items-center gap-2 text-caption text-muted-foreground lg:flex">
            <span>{match.label}</span>
            <Link prefetch={false} href="/eligible/#major-search" className="font-medium text-primary">切换专科</Link>
          </div>
        )}
        {!match && params.eligible === '1' && (
          <p className="text-muted-foreground">
            暂未筛选可报范围，请先<Link prefetch={false} href="/eligible/#major-search" className="text-primary">选择专科专业</Link>。
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 empty:hidden lg:hidden">
          {selected.filter(({ key }) => key === 'trait' || key === 'course').map(({ key, options }) => (
            <Button key={key} onClick={() => update({ [key]: '' })} variant="secondary" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-left">
              {options.find((option) => option.value === params[key])?.label ?? params[key]}<X size={14} />
            </Button>
          ))}
          {onlyEligible && <Button onClick={() => update({ eligible: '' })} variant="secondary" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-left">
            {match.label}<X size={14} /></Button>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-1">
          {nature && (
            <div role="group" aria-label={nature.label} className="nature-filter lg:hidden">
              {nature.options.map((item) => (
                <button key={item.value} type="button" aria-pressed={params.type === item.value}
                  onClick={() => update({ type: item.value })}>{item.label}</button>
              ))}
            </div>
          )}
          <div className={cn('flex min-w-0 items-center', nature && 'max-lg:hidden')}>
            <p role="status" className="tnum text-sm font-semibold">{count}</p>
            <Button onClick={() => setShowInfo(true)} variant="ghost" size="icon" aria-label="数据说明"><Info size={16} /></Button>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            {onReset && <Button onClick={onReset} variant="ghost" size="sm" className="hidden text-primary sm:inline-flex">重置</Button>}
            <SelectField label="排序方式" isLabelHidden variant="ghost" startIcon={<ArrowUpDown size={16} />}
              value={directorySort(params)} options={sortOptions}
              onChange={(value) => update({ sort: value === 'relevance' ? '' : value })}
              renderValue={(option) => option.value === 'rateAsc' ? '比值升序' : option.value === 'rateDesc' ? '比值降序' : option.label}
              containerClassName="directory-sort" />
          </div>
        </div>
        {nature && (
          <div className="directory-count flex items-center lg:hidden">
            <span role="status">{count}</span>
            <Button variant="ghost" size="icon" aria-label="数据说明" onClick={() => setShowInfo(true)}><Info size={15} /></Button>
            {city && (
              <SelectField label="快速切换城市" isLabelHidden value={params.city || ''} hasClear placeholder={city.placeholder}
                options={city.options} variant="ghost" startIcon={<MapPin size={15} />} containerClassName="ml-auto"
                onChange={(value) => update({ city: value })} />
            )}
            {onReset && <Button onClick={onReset} variant="ghost" size="sm" className="text-primary sm:hidden">重置</Button>}
          </div>
        )}
      </div>
      <AdaptiveDialog title={category ? '筛选本科专业' : '筛选院校'} open={!!draft} close={() => setDraft(null)} fitContent
        footer={
          <div className="flex gap-3">
            <Button onClick={() => {
              const clean: Partial<Conditions> = { eligible: '' };
              for (const { key } of fields) clean[key] = key === 'type' ? 'all' : '';
              changeDraft(clean);
            }} variant="outline" size="lg"><RotateCcw size={16} />重置</Button>
            <Button className="flex-1" onClick={() => {
              if (draft) update(draft);
              setDraft(null);
            }} size="lg">应用筛选</Button>
          </div>
        }>
        {draft && <div className="flex min-w-0 flex-col gap-5">
          <DirectoryFilters fields={draftFields?.(draft) ?? fields} values={draft} update={changeDraft} match={match} compact />
        </div>}
      </AdaptiveDialog>
      <AdaptiveDialog title="数据说明" open={showInfo} close={() => setShowInfo(false)} width={480} fitContent>
        <div className="space-y-3 text-base text-secondary-foreground">
          <p>在招条目展示 2026 年数据，其他条目标明最近招生年份。总计划包含各类考生，普通计划和普通报名只统计普通考生。</p>
          <p>{category ? '按专业课或可报范围筛选时，人数列仍为整个本科专业的统计。点进专业可查看符合条件的具体院校。' : '年学宿费取该校最低学费与最低住宿费之和，缺少任一项均不估算。独立学院按民办统计。'}</p>
          <p>计划报名比为有报名数据的普通计划数除以普通报名人数。比值越低，竞争通常越激烈。实际录取率须用录取人数计算。</p>
          <RateLegend />
          <p>“—”表示数据未公布或无法计算。</p>
        </div>
      </AdaptiveDialog>
    </>
  );
}

/** 列头与各行沿用相同网格，窄屏将辅助信息排在名称下方。 */
export function DirectoryResults({ entity, detail, sort, onOrder, children }: {
  entity: string;
  detail: string;
  sort: string;
  onOrder: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="directory-results">
      <div role="group" aria-label="按指标排序" className="directory-line directory-columns">
        <span>{entity}</span><span>{detail}</span>
        {columns.map(({ label, descending, ascending }) => {
          const asc = sort === ascending;
          const active = asc || sort === descending;
          const next = sort === descending ? ascending : descending;
          const Icon = active ? asc ? ArrowUp : ArrowDown : ArrowUpDown;
          return (
            <button type="button" key={label} aria-pressed={active}
              aria-label={`${label}${active ? asc ? '，当前升序' : '，当前降序' : ''}，点击按${next === ascending ? '升序' : '降序'}排列`}
              onClick={() => { onOrder(next); window.scrollTo({ top: 0 }); }}>
              {label}<Icon size={13} aria-hidden />
            </button>
          );
        })}
        {entity === '招生院校' && <span className="text-center">对比</span>}
      </div>
      <ul>{children}</ul>
    </div>
  );
}

/** 桌面展示同口径的计划、报名和比值，小屏优先显示所选排序指标。 */
export function DirectoryRow({
  href, emblem, name, meta, note, year, plan, regular, applicants, rate, eligible, mobileNote, sort, maximum, mobileMetric, action,
}: {
  href: string; emblem: ReactNode; name: ReactNode; meta: ReactNode; note: ReactNode; year: number | null;
  plan: number | null; regular: number | null; applicants: number | null; rate: number | null;
  eligible?: string; mobileNote?: ReactNode; sort: string; maximum: number;
  mobileMetric?: { label: string; value: number | null };
  action?: ReactNode;
}) {
  const byRate = sort.startsWith('rate');
  const byApplicants = sort.startsWith('applicants');
  const byRegular = sort.startsWith('regular');
  const metric = mobileMetric ?? (byApplicants ? { label: '普通报名', value: applicants }
    : byRegular ? { label: '普通计划', value: regular } : { label: '总计划', value: plan });
  return (
    <li>
      <Link prefetch={false} href={href} className="directory-line directory-item tnum">
        <div className="directory-identity">
          {emblem}
          <div className="min-w-0">
            <h2>{name}</h2>
            <div className="directory-meta">{meta}</div>
            {(eligible || year !== 2026) && (
              <div className="directory-meta">
                {year !== 2026 && <span className="text-[var(--c-warn-fg)]">最近 {year ?? '—'} 年</span>}
                {eligible && <span className="font-medium text-primary">{eligible}</span>}
              </div>
            )}
            {mobileNote && <div className="directory-hint lg:hidden">{mobileNote}</div>}
          </div>
        </div>
        <div className="directory-description">{note}</div>
        <div className="directory-volume">
          <strong><span className="sr-only">总计划 </span>{formatNumber(plan)}</strong>
          {plan != null && maximum > 0 && <i aria-hidden><span style={{ width: plan / maximum * 100 + '%' }} /></i>}
        </div>
        <span className="directory-number"><span className="sr-only">普通计划 </span>{formatNumber(regular)}</span>
        <span className="directory-number"><span className="sr-only">普通报名 </span>{formatNumber(applicants)}</span>
        <span className={cn('directory-number font-semibold', getRateTextClass(rate))}>
          <span className="sr-only">计划报名比 </span>{formatPercent(rate)}
        </span>
        <span className="directory-primary">
          <strong className={byRate ? getRateTextClass(rate) : 'text-foreground'}>
            {byRate ? formatPercent(rate) : formatNumber(metric.value)}
          </strong>
          {byRate ? '计划报名比' : metric.label}
        </span>
        {!action && <ChevronRight size={16} className="directory-next text-muted-foreground" />}
      </Link>
      {action}
    </li>
  );
}
