import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { eventDetailOptions } from '@/features/events/queries';
import EventEditForm from '@/components/events/EventEditForm';

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) {
    // Host endpoint: returns the host's own event whatever its status.
    await queryClient.prefetchQuery(eventDetailOptions('host', eventId, token));
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventEditForm
        scope='host'
        eventId={eventId}
      />
    </HydrationBoundary>
  );
}
