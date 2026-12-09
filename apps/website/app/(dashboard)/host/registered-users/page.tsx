import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventsListOptions, HOST_EVENTS_WITH_ATTENDEES } from '@/features/events/queries';
import HostRegisteredUsersClient from './HostRegisteredUsersClient';

export default async function HostRegisteredUsersPage() {
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) {
    await queryClient.prefetchQuery(eventsListOptions('host', HOST_EVENTS_WITH_ATTENDEES, token));
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HostRegisteredUsersClient />
    </HydrationBoundary>
  );
}
