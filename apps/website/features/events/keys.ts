import type { EventListParams, EventScope } from './types';

/**
 * Cache keys of events. Every key starts with `eventKeys.all`, so invalidating it
 * refreshes every list (public, host, admin, user) and every event page.
 */
export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (scope: EventScope, params: EventListParams) =>
    [...eventKeys.lists(), scope, params] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (scope: EventScope, eventId: string) =>
    [...eventKeys.details(), scope, eventId] as const,
};
