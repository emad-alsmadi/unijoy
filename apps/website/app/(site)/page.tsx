import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import EventHome from '@/components/home/Home';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventsListOptions, HOME_UPCOMING_PARAMS } from '@/features/events/queries';

export default async function Home() {
  const queryClient = getQueryClient();
  // A failed prefetch is not cached: the section then loads on the client.
  await queryClient.prefetchQuery(
    eventsListOptions('public', HOME_UPCOMING_PARAMS, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventHome />
    </HydrationBoundary>
  );
}
