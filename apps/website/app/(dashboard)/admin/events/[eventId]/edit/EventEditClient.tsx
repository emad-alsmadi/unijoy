'use client';
import dynamic from 'next/dynamic';
import type { EventScope } from '@/features/events/types';

const EventEditForm = dynamic(
  () => import('@/components/events/EventEditForm'),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function EventEditClient({
  scope,
  eventId,
}: {
  scope: Extract<EventScope, 'host' | 'admin'>;
  eventId: string;
}) {
  return (
    <EventEditForm
      scope={scope}
      eventId={eventId}
    />
  );
}
