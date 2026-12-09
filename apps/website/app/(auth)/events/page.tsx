import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventsListOptions } from '@/features/events/queries';
import EventsClient from './EventsClient';

const PER_PAGE = 6;

export default async function AllEventsPage() {
  const queryClient = getQueryClient();
  // Same params as the client's default view (page 1, no filter): it reads this from the cache.
  await queryClient.prefetchQuery(
    eventsListOptions('public', { page: 1, perPage: PER_PAGE }, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventsClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
