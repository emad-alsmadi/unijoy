'use client';
import dynamic from 'next/dynamic';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { ApiError } from '@/lib/api/base';
import ErrorState from '@/components/ui/ErrorState';
import { DashboardPageSkeleton, EventDetailsSkeleton } from '@/components/skeletons';
import { useEvent } from '../hooks';
import type { EventScope } from '../types';

const EventDetails = dynamic(() => import('@/components/ui/eventDetials'));
const NotFound = dynamic(() => import('@/components/ui/NotFound'));

/**
 * One event page for every role: loading, not found, error and the details.
 * The pages only choose the scope (which API endpoint) and the skeleton.
 */
export default function EventDetailsView({
  scope,
  eventId,
  skeleton = 'details',
}: {
  scope: EventScope;
  eventId: string;
  skeleton?: 'details' | 'dashboard';
}) {
  const { userRole } = useAuth();
  const { t } = useI18n();
  const { data: event, isPending, fetchStatus, isError, error, refetch } = useEvent(
    scope,
    eventId,
  );

  const notFound = <NotFound message={t('events.eventNotFound', 'Event not found')} />;

  if (isError) {
    if (error instanceof ApiError && error.status === 404) return notFound;
    return (
      <div className='p-6'>
        <ErrorState
          title={t('events.detailsLoadError', 'Could not load event details')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  }
  // Disabled (signed out on a private scope): nothing will load, so do not spin forever.
  if (isPending && fetchStatus === 'idle') return notFound;
  if (isPending) {
    return skeleton === 'dashboard' ? (
      <DashboardPageSkeleton variant='form' stats={false} />
    ) : (
      <EventDetailsSkeleton />
    );
  }
  if (!event) return notFound;

  return (
    <EventDetails
      event={event}
      userRole={userRole}
    />
  );
}
