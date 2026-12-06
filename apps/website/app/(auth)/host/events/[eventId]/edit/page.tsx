import { cookies } from 'next/headers';
import { get } from '@/lib/api/base';
import EventEditForm from '@/components/events/EventEditForm';

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  let initialEvent: any = null;
  try {
    const token = (await cookies()).get('token')?.value;
    if (eventId) {
      // Host endpoint: returns the host's own event whatever its status.
      const res = await get<{ event: any }>(`/host/events/${eventId}`, { token });
      initialEvent = res?.event || null;
    }
  } catch {}

  return (
    <EventEditForm
      initialEvent={initialEvent}
      eventId={eventId}
    />
  );
}
