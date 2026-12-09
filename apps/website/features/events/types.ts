import type { Paginated } from '@/lib/query/types';
import type { EventCategory } from '@/types';

/** Who is looking at events: each scope has its own API endpoints and rules. */
export type EventScope = 'public' | 'host' | 'admin' | 'user';

/** Time filter the API applies (`?type=`). Status filters are applied in the browser. */
export type EventTimeFilter = 'upcoming' | 'past';

/** Everything sent to a list endpoint. Only these values go in the cache key. */
export interface EventListParams {
  page: number;
  perPage: number;
  type?: EventTimeFilter;
  /** Public listing only: server-side search & filters (see GET /events). */
  search?: string;
  category?: string;
  price?: 'free' | 'paid';
}

export interface EventsPage extends Paginated {
  events: EventCategory[];
}

export type EventDecision = 'approve' | 'reject';

/** JSON body of an event update (an image upload goes as FormData instead). */
export interface EventUpdateInput {
  title: string;
  description?: string;
  time: string;
  date: string; // ISO
  startDate: string; // ISO
  endDate: string; // ISO
  price?: number;
  location: string;
  category: string;
  hall?: string;
  capacity: number;
}

/**
 * The API filters by time only; any other tab value (all, pending, approved...)
 * is filtered in the browser, so it must not change the request or the cache key.
 */
export function timeFilterOf(filter: string): EventTimeFilter | undefined {
  return filter === 'upcoming' || filter === 'past' ? filter : undefined;
}
