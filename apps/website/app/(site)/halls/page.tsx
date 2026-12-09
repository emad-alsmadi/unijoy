import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { hallsPageOptions } from '@/features/halls/queries';
import HallsClient from './HallsClient';

const PER_PAGE = 3;

export default async function HallsPage() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(
    hallsPageOptions({ page: 1, perPage: PER_PAGE }, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HallsClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
