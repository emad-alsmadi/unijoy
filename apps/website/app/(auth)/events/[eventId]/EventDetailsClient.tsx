'use client';
import { useState } from 'react';
import EventDetails from '@/components/ui/eventDetials';
import { useAuth } from '@/context/AuthContext';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { get } from '@/lib/api/base';
import { EventCategory } from '@/types';
import NotFound from '@/components/ui/NotFound';
import { useToast } from '@/hooks/use-toast';
import ErrorState from '@/components/ui/ErrorState';
import { useI18n } from '@/context/I18nContext';
import { EventDetailsSkeleton } from '@/components/skeletons';

export default function EventDetailsClient({
  initialEvent,
  eventId,
}: {
  initialEvent: EventCategory | null;
  eventId: string;
}) {
  const { token, userRole } = useAuth();
  const [event, setEvent] = useState<EventCategory | null>(initialEvent);
  const { toast } = useToast();
  const { t } = useI18n();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['event', 'public', eventId],
    queryFn: async () => {
      const res = await get<{ event: EventCategory }>(`/events/${eventId}`, {
        token,
        onError: (err) =>
          toast({
            title: t('events.errorTitle', 'Error'),
            description: err.message,
            variant: 'destructive',
          }),
      });
      return res.event;
    },
    enabled: !!token && !!eventId,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    initialData: initialEvent || undefined,
  });

  if (!event && data) setEvent(data);

  if (isLoading && !event) return <EventDetailsSkeleton />;
  if (isError)
    return (
      <div className='p-6'>
        <ErrorState
          title={t('events.detailsLoadError', 'Could not load event details')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );

  return event ? (
    <EventDetails
      event={event}
      userRole={userRole}
    />
  ) : (
    <NotFound message={t('events.eventNotFound', 'Event not found')} />
  );
}
