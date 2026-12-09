import { queryOptions } from '@tanstack/react-query';
import { getEvent, listEvents } from './api';
import { eventKeys } from './keys';
import type { EventListParams, EventScope } from './types';

// Shared by the server (prefetchQuery) and the client hooks: one definition per query.

export const eventsListOptions = (scope: EventScope, params: EventListParams, token?: string) =>
  queryOptions({
    queryKey: eventKeys.list(scope, params),
    queryFn: () => listEvents(scope, params, token),
  });

export const eventDetailOptions = (scope: EventScope, eventId: string, token?: string) =>
  queryOptions({
    queryKey: eventKeys.detail(scope, eventId),
    queryFn: () => getEvent(scope, eventId, token),
  });

/** The "Upcoming events" section of the home page. */
export const HOME_UPCOMING_PARAMS = { page: 1, perPage: 10, type: 'upcoming' } as const;
