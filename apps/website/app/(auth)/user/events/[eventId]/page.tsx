'use client';

import { useParams } from 'next/navigation';
import EventDetailsView from '@/features/events/components/EventDetailsView';

/** An event the signed-in user registered for. */
export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <EventDetailsView
      scope='user'
      eventId={eventId}
    />
  );
}
