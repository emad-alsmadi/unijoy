'use client';
import dynamic from 'next/dynamic';

const EventEditForm = dynamic(() => import('@/components/events/EventEditForm'), {
  ssr: false,
  loading: () => null,
});

/** Client-only wrapper of the host's event form (the form loads the event itself). */
export default function EventEditClient({ eventId }: { eventId: string }) {
  return (
    <EventEditForm
      scope='host'
      eventId={eventId}
    />
  );
}
