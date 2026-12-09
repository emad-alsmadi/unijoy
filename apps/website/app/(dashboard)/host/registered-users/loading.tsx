import { DashboardPageSkeleton } from '@/components/skeletons';

export default function Loading() {
  return <DashboardPageSkeleton variant='table' stats={false} />;
}
