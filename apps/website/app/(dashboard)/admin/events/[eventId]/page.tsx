'use client';

import { useParams } from 'next/navigation';
import EventDetailsView from '@/features/events/components/EventDetailsView';

/** Admin view of an event, whatever its status. */
export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <EventDetailsView
      scope='admin'
      eventId={eventId}
      skeleton='dashboard'
    />
  );
}
