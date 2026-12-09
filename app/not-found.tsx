import type { Metadata } from 'next';
import { NotFoundView } from '@/components/not-found-view';

export const metadata: Metadata = {
  title: '页面未找到',
  description: '当前访问的页面不存在或已迁移，可返回首页继续查询 2027 湖北专升本院校、专业与招录数据。',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return <NotFoundView />;
}
