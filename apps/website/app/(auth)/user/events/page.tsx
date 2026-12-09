import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventsListOptions } from '@/features/events/queries';
import UserEventsClient from './UserEventsClient';

const PER_PAGE = 6;

export default async function UserEventsPage() {
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) {
    await queryClient.prefetchQuery(
      eventsListOptions('user', { page: 1, perPage: PER_PAGE }, token),
    );
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserEventsClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
