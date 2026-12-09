import {
  API_BASE_URL,
  ApiError,
  apiMultipart,
  apiRequest,
  del,
  extractBackendMessage,
  get,
  put,
} from '@/lib/api/base';
import { pageCounts } from '@/lib/query/types';
import type { EventCategory } from '@/types';
import type {
  EventDecision,
  EventListParams,
  EventScope,
  EventsPage,
  EventUpdateInput,
} from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

const LIST_ENDPOINT: Record<EventScope, string> = {
  public: '/events',
  host: '/host/events',
  admin: '/admin/events',
  user: '/users/me/registered-events',
};

const DETAIL_ENDPOINT: Record<EventScope, string> = {
  public: '/events',
  user: '/events',
  // Host and admin endpoints return the event whatever its status (pending, rejected...).
  host: '/host/events',
  admin: '/admin/events',
};

/** Event management lives under /host/events (the API also allows admins there). */
const MANAGE_ENDPOINT = '/host/events';

export async function listEvents(
  scope: EventScope,
  { page, perPage, type, search, category, price }: EventListParams,
  token?: string,
): Promise<EventsPage> {
  const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
  if (type) params.set('type', type);
  if (search?.trim()) params.set('search', search.trim());
  if (category) params.set('category', category);
  if (price) params.set('price', price);

  const data = await get<{ events?: EventCategory[]; totalItems?: number; totalPages?: number }>(
    `${LIST_ENDPOINT[scope]}?${params.toString()}`,
    { token },
  );
  return { events: data?.events ?? [], ...pageCounts(data, perPage) };
}

export async function getEvent(
  scope: EventScope,
  eventId: string,
  token?: string,
): Promise<EventCategory | null> {
  const data = await get<{ event?: EventCategory }>(`${DETAIL_ENDPOINT[scope]}/${eventId}`, {
    token,
  });
  return data?.event ?? null;
}

/** Create an event (multipart: it may carry the image). */
export const createEvent = (formData: FormData, token?: string) =>
  apiMultipart<{ message?: string; event?: EventCategory }>(MANAGE_ENDPOINT, formData, { token });

/** Update an event: FormData when a new image is uploaded, JSON otherwise. */
export const updateEvent = (
  eventId: string,
  input: FormData | EventUpdateInput,
  token?: string,
) =>
  input instanceof FormData
    ? apiMultipart<{ message?: string; event?: EventCategory }>(
        `${MANAGE_ENDPOINT}/${eventId}`,
        input,
        { token, method: 'PUT' },
      )
    : put<{ message?: string; event?: EventCategory }>(`${MANAGE_ENDPOINT}/${eventId}`, input, {
        token,
      });

export const deleteEvent = (eventId: string, token?: string) =>
  del<{ message?: string }>(`${MANAGE_ENDPOINT}/${eventId}`, { token });

/** Admin approval / rejection. */
export const setEventStatus = (eventId: string, decision: EventDecision, token?: string) =>
  apiRequest<{ message?: string }>(`/admin/events/${eventId}/${decision}`, {
    method: 'PATCH',
    token,
  });

/**
 * Download the event report PDF (host of the event, or admin).
 * Uses fetch directly because the response is a file, not JSON.
 */
export async function downloadEventReport(eventId: string, token?: string, filename?: string) {
  const res = await fetch(`${API_BASE_URL}/reports/event/${eventId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    // Same error formatting as the rest of the API client.
    throw new ApiError(extractBackendMessage(await res.text()), res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `event-report-${eventId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
