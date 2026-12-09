import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventsListOptions } from '@/features/events/queries';
import AdminEventsClient from './AdminEventsClient';

const PER_PAGE = 6;

export default async function AllEventsPage() {
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) {
    await queryClient.prefetchQuery(
      eventsListOptions('admin', { page: 1, perPage: PER_PAGE }, token),
    );
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AdminEventsClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
