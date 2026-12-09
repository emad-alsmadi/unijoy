import { cookies } from 'next/headers';
import { get } from '@/lib/api/base';
import EventEditClient from '@/app/(dashboard)/admin/events/[eventId]/edit/EventEditClient';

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
      // Admin endpoint: returns the event whatever its status (pending / rejected too).
      const res = await get<{ event: any }>(`/admin/events/${eventId}`, { token });
      initialEvent = res?.event || null;
    }
  } catch {}

  return (
    <EventEditClient
      initialEvent={initialEvent}
      eventId={eventId}
    />
  );
}
