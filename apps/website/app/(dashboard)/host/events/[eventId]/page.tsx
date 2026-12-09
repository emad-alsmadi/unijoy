'use client';

import { useParams } from 'next/navigation';
import EventDetailsView from '@/features/events/components/EventDetailsView';

/** The host's own event, whatever its status. */
export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <EventDetailsView
      scope='host'
      eventId={eventId}
      skeleton='dashboard'
    />
  );
}
