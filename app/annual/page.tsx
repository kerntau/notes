import { RedirectToExplore } from '@/components/redirect-to-explore';

export const metadata = { title: '年度总表' };

export default function AnnualPage() {
  return <RedirectToExplore dataset="annual" />;
}