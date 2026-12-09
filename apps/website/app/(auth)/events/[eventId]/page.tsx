import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventDetailOptions } from '@/features/events/queries';
import EventDetailsClient from './EventDetailsClient';

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(
    eventDetailOptions('public', eventId, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventDetailsClient eventId={eventId} />
    </HydrationBoundary>
  );
}
