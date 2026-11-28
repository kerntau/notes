'use client';

// 真实高校校徽组件 + 203 个本科专业精细语义图标（45+ 细分专业群）+ 19 个高职大类专属图标。

import { useState } from 'react';
import {
  Activity,
  Atom,
  Award,
  Baby,
  BarChart3,
  BookOpen,
  BookOpenText,
  Bot,
  Boxes,
  Brain,
  BrainCircuit,
  Briefcase,
  Building2,
  Calculator,
  Camera,
  Car,
  Clapperboard,
  ClipboardList,
  Cog,
  Coins,
  Compass,
  Cpu,
  Database,
  Dna,
  Droplets,
  Dumbbell,
  Eye,
  Feather,
  Film,
  Flame,
  FlaskConical,
  FlaskRound,
  Gem,
  Globe,
  Globe2,
  GraduationCap,
  Handshake,
  HardHat,
  HeartHandshake,
  HeartPulse,
  Hotel,
  Landmark,
  Languages,
  Laptop,
  Leaf,
  Luggage,
  Map as MapIcon,
  Megaphone,
  Mic,
  Microscope,
  MonitorPlay,
  Music,
  Network,
  Newspaper,
  Palette,
  PenTool,
  Pill,
  Plane,
  Printer,
  Radio,
  Receipt,
  ReceiptText,
  Rocket,
  Ruler,
  Scale,
  Scan,
  School,
  Scissors,
  ScrollText,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Shirt,
  ShoppingBag,
  Sigma,
  Sparkles,
  Sprout,
  Stethoscope,
  Terminal,
  Trees,
  TrendingUp,
  Trophy,
  Truck,
  Users,
  Utensils,
  Waves,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { withBase } from '@/lib/zsb/base-path';
import { cn } from './cn';

function fallbackAbbr(name: string): string {
  const clean = name.trim().replace(/^(湖北|武汉)/, '');
  return (clean.length >= 2 ? clean : name.trim()).slice(0, 2);
}

/** 高校真实校徽组件：加载 public/badges/<schoolId>.jpg，加载失败自动降级。 */
export function SchoolEmblem({
  schoolId,
  badge,
  name,
  type,
  size = 'md',
  className,
}: {
  schoolId?: string | null;
  badge?: string | null;
  name: string;
  type?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = badge
    ? withBase(badge)
    : schoolId
      ? withBase(`/badges/${schoolId}.jpg`)
      : null;

  const box =
    size === 'xs' ? 'h-6 w-6'
      : size === 'sm' ? 'h-8 w-8'
        : size === 'lg' ? 'h-12 w-12'
          : size === 'xl' ? 'h-16 w-16'
            : 'h-10 w-10';

  const pad =
    size === 'xs' ? 'p-[1px]'
      : size === 'sm' ? 'p-[2px]'
        : size === 'xl' ? 'p-1'
          : 'p-[2.5px]';

  if (src && !failed) {
    return (
      <span
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-black/10 shadow-[0_1px_2px_rgba(15,23,42,0.06)] select-none',
          box,
          pad,
          className,
        )}
      >
        <img
          src={src}
          alt={`${name}校徽`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-contain"
        />
      </span>
    );
  }

  const isPublic = type === '公办';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-bold tracking-tight select-none',
        box,
        size === 'xs' ? 'text-[9px]' : size === 'xl' ? 'text-sm' : 'text-[11px]',
        className,
      )}
      style={{
        backgroundColor: isPublic ? '#ecfdf5' : '#eef2ff',
        borderColor: isPublic ? '#a7f3d0' : '#c7d2fe',
        color: isPublic ? '#047857' : '#4338ca',
      }}
    >
      {fallbackAbbr(name)}
    </span>
  );
}

export type CategoryStyle = {
  icon: LucideIcon;
  fg: string;
  bg: string;
  border: string;
};

const CATEGORY_MAP: Record<string, CategoryStyle> = {
  工学: { icon: Cpu, fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  医学: { icon: Stethoscope, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' },
  管理学: { icon: Briefcase, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  文学: { icon: Feather, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
  教育学: { icon: GraduationCap, fg: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
  艺术学: { icon: Palette, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' },
  经济学: { icon: TrendingUp, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' },
  法学: { icon: Scale, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' },
  理学: { icon: Atom, fg: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' },
  农学: { icon: Sprout, fg: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
  历史学: { icon: ScrollText, fg: '#92400e', bg: '#fef3c7', border: '#fcd34d' },
  哲学: { icon: Compass, fg: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
  军事学: { icon: Shield, fg: '#4d7c0f', bg: '#f7fee7', border: '#d9f99d' },
  交叉学科: { icon: Sparkles, fg: '#9333ea', bg: '#faf5ff', border: '#e9d5ff' },
};

const DEFAULT_CAT: CategoryStyle = {
  icon: BookOpen,
  fg: '#334155',
  bg: '#f1f5f9',
  border: '#e2e8f0',
};

/** 48 组精细专业图标规则：按本科专业名称精准匹配专属语义图标与协调配色，彻底告别同门类千篇一律。 */
const MAJOR_ICON_RULES: { test: RegExp; style: CategoryStyle }[] = [
  // 计算机 / 软件 / 信息安全 / 数据 / AI / 网络
  { test: /(人工智能|智能科学与技术)/, style: { icon: BrainCircuit, fg: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(信息安全)/, style: { icon: ShieldCheck, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(数据科学|大数据管理|数据计算)/, style: { icon: Database, fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(网络工程|通信工程)/, style: { icon: Network, fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' } },
  { test: /(物联网)/, style: { icon: Wifi, fg: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(数字媒体技术)/, style: { icon: MonitorPlay, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' } },
  { test: /(计算机|软件工程)/, style: { icon: Terminal, fg: '#1652e0', bg: '#eff6ff', border: '#bfdbfe' } },
  // 机械 / 汽车 / 机器人 / 航空 / 电气 / 电子
  { test: /(飞行器)/, style: { icon: Plane, fg: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(车辆|汽车)/, style: { icon: Car, fg: '#1e40af', bg: '#eff6ff', border: '#bfdbfe' } },
  { test: /(机器人)/, style: { icon: Bot, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(电气|建筑电气)/, style: { icon: Zap, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(电子信息|光电|测控|自动化)/, style: { icon: Cpu, fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' } },
  { test: /(机械|智能制造|过程装备|焊接|材料成型|工业工程)/, style: { icon: Cog, fg: '#334155', bg: '#f1f5f9', border: '#cbd5e1' } },
  // 土木 / 建筑 / 城乡 / 水利 / 环境 / 化工 / 材料 / 能源 / 食品 / 生物
  { test: /(土木|智能建造|安全工程)/, style: { icon: HardHat, fg: '#c2410c', bg: '#fff7ed', border: '#fed7aa' } },
  { test: /(建筑学|建筑环境|城乡规划)/, style: { icon: Building2, fg: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(给排水|水利)/, style: { icon: Waves, fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(测绘|地理信息|地理科学|人文地理|地质|勘查)/, style: { icon: MapIcon, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(石油)/, style: { icon: Flame, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(宝石)/, style: { icon: Gem, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(化学|化工|材料|高分子|无机非金属)/, style: { icon: FlaskConical, fg: '#0e7490', bg: '#ecfeff', border: '#a5f3fc' } },
  { test: /(生物医学|生物工程|生物科学|生物技术|生物制药)/, style: { icon: Dna, fg: '#059669', bg: '#ecfdf5', border: '#a7f3d0' } },
  { test: /(食品|酿酒|烹饪)/, style: { icon: Utensils, fg: '#d97706', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(环境工程)/, style: { icon: Leaf, fg: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' } },
  { test: /(印刷)/, style: { icon: Printer, fg: '#475569', bg: '#f1f5f9', border: '#cbd5e1' } },
  { test: /(纺织)/, style: { icon: Scissors, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' } },
  // 医学细分
  { test: /(护理|助产)/, style: { icon: HeartPulse, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(药学|中药|制药)/, style: { icon: Pill, fg: '#dc2626', bg: '#fef2f2', border: '#fecaca' } },
  { test: /(眼视光)/, style: { icon: Eye, fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(医学影像)/, style: { icon: Scan, fg: '#be123c', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(医学检验)/, style: { icon: Microscope, fg: '#9f1239', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(康复|运动康复)/, style: { icon: Activity, fg: '#059669', bg: '#ecfdf5', border: '#a7f3d0' } },
  { test: /(预防医学)/, style: { icon: ShieldPlus, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(临床|中医|针灸|口腔)/, style: { icon: Stethoscope, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' } },
  // 管理学细分
  { test: /(会计|财务管理|财务会计)/, style: { icon: Calculator, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(审计)/, style: { icon: Receipt, fg: '#92400e', bg: '#fef3c7', border: '#fcd34d' } },
  { test: /(电子商务|零售)/, style: { icon: ShoppingBag, fg: '#ea580c', bg: '#fff7ed', border: '#fed7aa' } },
  { test: /(物流)/, style: { icon: Truck, fg: '#c2410c', bg: '#fff7ed', border: '#fed7aa' } },
  { test: /(酒店)/, style: { icon: Hotel, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(旅游|会展)/, style: { icon: Luggage, fg: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(市场营销|广告)/, style: { icon: Megaphone, fg: '#d97706', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(创业管理)/, style: { icon: Rocket, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' } },
  { test: /(工程管理|工程造价)/, style: { icon: ClipboardList, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' } },
  { test: /(信息管理)/, style: { icon: BarChart3, fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' } },
  { test: /(人力资源|行政管理|公共事业)/, style: { icon: Users, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(健康服务|养老服务)/, style: { icon: HeartHandshake, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(工商管理|国际商务|文化产业|体育经济)/, style: { icon: Briefcase, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' } },
  // 经济学细分
  { test: /(金融|投资)/, style: { icon: Coins, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(国际经济与贸易)/, style: { icon: Globe, fg: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(财政|税收)/, style: { icon: ReceiptText, fg: '#0e7490', bg: '#ecfeff', border: '#a5f3fc' } },
  { test: /(经济)/, style: { icon: TrendingUp, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' } },
  // 文学与新闻传播
  { test: /(英语|日语|法语|翻译)/, style: { icon: Languages, fg: '#6d28d9', bg: '#f5f3ff', border: '#ddd6fe' } },
  { test: /(新闻|编辑出版|传播)/, style: { icon: Newspaper, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' } },
  { test: /(网络与新媒体|广播电视学)/, style: { icon: Radio, fg: '#9333ea', bg: '#faf5ff', border: '#e9d5ff' } },
  { test: /(汉语言|汉语国际|秘书)/, style: { icon: BookOpenText, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' } },
  // 艺术学细分
  { test: /(视觉传达|数字媒体艺术|工业设计)/, style: { icon: PenTool, fg: '#db2777', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(环境设计|风景园林)/, style: { icon: Ruler, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(服装)/, style: { icon: Shirt, fg: '#c026d3', bg: '#fdf4ff', border: '#f5d0fe' } },
  { test: /(产品设计|工艺美术)/, style: { icon: Boxes, fg: '#db2777', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(音乐)/, style: { icon: Music, fg: '#9333ea', bg: '#faf5ff', border: '#e9d5ff' } },
  { test: /(播音)/, style: { icon: Mic, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(摄影)/, style: { icon: Camera, fg: '#9f1239', bg: '#fff1f2', border: '#fecdd3' } },
  { test: /(动画|广播电视编导|戏剧影视)/, style: { icon: Clapperboard, fg: '#a21caf', bg: '#fdf4ff', border: '#f5d0fe' } },
  { test: /(舞蹈|表演)/, style: { icon: Sparkles, fg: '#db2777', bg: '#fdf2f8', border: '#fbcfe8' } },
  { test: /(美术|绘画|设计学类)/, style: { icon: Palette, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' } },
  // 教育学细分
  { test: /(学前教育)/, style: { icon: Baby, fg: '#059669', bg: '#ecfdf5', border: '#a7f3d0' } },
  { test: /(体育)/, style: { icon: Trophy, fg: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' } },
  { test: /(教育技术)/, style: { icon: Laptop, fg: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' } },
  { test: /(小学教育|教育学|艺术教育)/, style: { icon: School, fg: '#047857', bg: '#ecfdf5', border: '#a7f3d0' } },
  // 理学 / 法学 / 农学 / 历史学
  { test: /(数学)/, style: { icon: Sigma, fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(物理)/, style: { icon: Atom, fg: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' } },
  { test: /(心理)/, style: { icon: Brain, fg: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(知识产权)/, style: { icon: Award, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(社会工作)/, style: { icon: Handshake, fg: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(法学)/, style: { icon: Scale, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' } },
  { test: /(园林|林学)/, style: { icon: Trees, fg: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' } },
  { test: /(园艺|植物)/, style: { icon: Sprout, fg: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' } },
  { test: /(历史)/, style: { icon: ScrollText, fg: '#92400e', bg: '#fef3c7', border: '#fcd34d' } },
];

export function getCategoryStyle(category: string | null | undefined): CategoryStyle {
  if (!category) return DEFAULT_CAT;
  return CATEGORY_MAP[category] ?? DEFAULT_CAT;
}

/** 按具体本科专业名匹配精细图标，未命中时回落至所属学科门类图标。 */
export function getMajorVisual(name?: string | null, category?: string | null): CategoryStyle {
  if (name) {
    for (const rule of MAJOR_ICON_RULES) {
      if (rule.test.test(name)) return rule.style;
    }
  }
  return getCategoryStyle(category);
}

/** 专业专属彩色图标方块（优先按专业名精准匹配 48 组语义图标，兼容仅传 category）。 */
export function MajorCategoryBadge({
  name,
  category,
  size = 'md',
  className,
}: {
  name?: string | null;
  category?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const style = getMajorVisual(name, category);
  const Icon = style.icon;
  const box = size === 'xs' ? 'h-6 w-6' : size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const iconSize = size === 'xs' ? 12 : size === 'sm' ? 14 : size === 'lg' ? 22 : 17;

  return (
    <span
      aria-hidden
      className={cn('inline-flex shrink-0 items-center justify-center rounded-md border', box, className)}
      style={{ backgroundColor: style.bg, borderColor: style.border, color: style.fg }}
    >
      <Icon size={iconSize} strokeWidth={1.85} />
    </span>
  );
}

/** 教育部 19 个高职（专科）专业大类专属图标与色系。 */
const VOCATIONAL_CAT_MAP: Record<string, CategoryStyle> = {
  '41': { icon: Sprout, fg: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },       // 农林牧渔大类
  '42': { icon: ShieldCheck, fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' },  // 资源环境与安全大类
  '43': { icon: Zap, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' },          // 能源动力与材料大类
  '44': { icon: HardHat, fg: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },      // 土木建筑大类
  '45': { icon: Droplets, fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },     // 水利大类
  '46': { icon: Wrench, fg: '#334155', bg: '#f1f5f9', border: '#cbd5e1' },       // 装备制造大类
  '47': { icon: FlaskRound, fg: '#0e7490', bg: '#ecfeff', border: '#a5f3fc' },   // 生物与化工大类
  '48': { icon: Scissors, fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },     // 轻工纺织大类
  '49': { icon: Utensils, fg: '#d97706', bg: '#fffbeb', border: '#fde68a' },     // 食品药品与粮食大类
  '50': { icon: Truck, fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },        // 交通运输大类
  '51': { icon: Terminal, fg: '#1652e0', bg: '#eff6ff', border: '#bfdbfe' },     // 电子与信息大类
  '52': { icon: HeartPulse, fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3' },   // 医药卫生大类
  '53': { icon: Calculator, fg: '#b45309', bg: '#fffbeb', border: '#fde68a' },   // 财经商贸大类
  '54': { icon: Luggage, fg: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },      // 旅游大类
  '55': { icon: Palette, fg: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' },      // 文化艺术大类
  '56': { icon: Film, fg: '#9333ea', bg: '#faf5ff', border: '#e9d5ff' },         // 新闻传播大类
  '57': { icon: GraduationCap, fg: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },// 教育与体育大类
  '58': { icon: Scale, fg: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' },        // 公安与司法大类
  '59': { icon: Users, fg: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },        // 公共管理与服务大类
};

export function getVocationalCategoryStyle(categoryCode: string): CategoryStyle {
  return VOCATIONAL_CAT_MAP[categoryCode] ?? DEFAULT_CAT;
}
