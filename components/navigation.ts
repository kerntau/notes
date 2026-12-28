import { withBase } from '@/lib/zsb/base-path';
import { BarChart3, BookOpen, School, Compass, Home, ChartLine } from './ui/icons';

/** 重复点击当前入口时回到页首，保留已经选好的专业、筛选和页码。 */
export function scrollCurrentPage(event: { preventDefault: () => void }, href: string) {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if ((withBase(href).replace(/\/$/, '') || '/') !== path) return;
  event.preventDefault();
  window.scrollTo({ top: 0 });
}

/** 宽屏导航和移动端 Dock 共用路径与名称。 */
export const navigation = [
  { href: '/', label: '首页', icon: Home },
  { href: '/eligible', label: '查可报', icon: Compass },
  { href: '/schools', label: '院校库', icon: School },
  { href: '/majors', label: '专业库', icon: BookOpen },
  { href: '/analysis', label: '择校分析', icon: BarChart3 },
  { href: '/trends', label: '政策与趋势', icon: ChartLine },
] as const;

/** 详情页沿用所在目录的导航状态。 */
export function isRouteActive(path: string, href: string) {
  return path === href || (href !== '/' && path.startsWith(href + '/'));
}
