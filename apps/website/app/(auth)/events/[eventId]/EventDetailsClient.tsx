'use client';
import EventDetailsView from '@/features/events/components/EventDetailsView';

/** Public event page (prefetched by page.tsx). */
export default function EventDetailsClient({ eventId }: { eventId: string }) {
  return (
    <EventDetailsView
      scope='public'
      eventId={eventId}
    />
  );
}
