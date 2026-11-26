import { RedirectToExplore } from '@/components/redirect-to-explore';

export const metadata = { title: '考试科目' };

export default function ExamsPage() {
  return <RedirectToExplore dataset="exams" />;
}