import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { hallsPageOptions } from '@/features/halls/queries';
import AdminHallsClient from './AdminHallsClient';

const PER_PAGE = 6;

export default async function AdminHallsPage() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(
    hallsPageOptions({ page: 1, perPage: PER_PAGE }, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AdminHallsClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
