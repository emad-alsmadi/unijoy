import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventDetailOptions } from '@/features/events/queries';
import EventEditClient from './EventEditClient';

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) {
    // Admin endpoint: returns the event whatever its status (pending / rejected too).
    await queryClient.prefetchQuery(eventDetailOptions('admin', eventId, token));
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventEditClient
        scope='admin'
        eventId={eventId}
      />
    </HydrationBoundary>
  );
}
