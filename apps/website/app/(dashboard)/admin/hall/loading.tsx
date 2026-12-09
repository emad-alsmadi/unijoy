import { DashboardPageSkeleton } from '@/components/skeletons';

export default function Loading() {
  return <DashboardPageSkeleton variant='cards' stats={false} />;
}
