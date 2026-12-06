// lib/api/events.ts

import { EventCategory } from '@/types';
import { get, put, apiMultipart } from '@/lib/api/base';

export type UpdateEventPayload = {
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
  // image is intentionally omitted here to keep JSON requests. Handle image upload separately if required.
};
type ToastFn = (options: {
  title: string;
  description: string;
  variant?: 'default' | 'destructive';
}) => void;

interface FetchEventsParams {
  token?: string;
  currentPage?: number;
  eventsPerPage?: number;
  activeFilter?:
    | 'all'
    | 'upcoming'
    | 'past'
    | 'price'
    | 'free'
    | 'pending'
    | 'approved'
    | 'rejected';
  role?: 'admin' | 'host' | 'user' | 'public';
  toast?: ToastFn;
  setLoading?: (val: boolean) => void;
  /** Public listing only: server-side search & filters (see GET /events). */
  search?: string;
  category?: string;
  price?: 'free' | 'paid';
}

/**
 * Fetch events based on user role
 */
export const fetchEvents = async ({
  token,
  currentPage = 1,
  eventsPerPage = 3,
  activeFilter = 'all',
  role = 'public',
  toast,
  setLoading,
  search,
  category,
  price,
}: FetchEventsParams) => {
  if (setLoading) setLoading(true);

  const filterType =
    activeFilter === 'all'
      ? ''
      : activeFilter === 'upcoming'
      ? 'upcoming'
      : activeFilter === 'past'
      ? 'past'
      : '';

  // تحديد الـ endpoint حسب الدور
  let endpoint = '';
  switch (role) {
    case 'admin':
      endpoint = `/admin/events`;
      break;
    case 'host':
      endpoint = `/host/events`;
      break;
    case 'user':
      endpoint = `/users/me/registered-events`;
      break;
    case 'public':
      endpoint = `/events`;
      break;
    default:
      endpoint = `/events`;
      break;
  }

  const params = new URLSearchParams({
    page: String(currentPage),
    perPage: String(eventsPerPage),
    type: filterType,
  });
  if (search?.trim()) params.set('search', search.trim());
  if (category) params.set('category', category);
  if (price) params.set('price', price);

  try {
    const data = await get<{ events: EventCategory[]; totalItems?: number; totalPages?: number }>(
      `${endpoint}?${params.toString()}`,
      { token }
    );

    return {
      events: data.events || [],
      totalItems: data.totalItems || 0,
      totalPages:
        data.totalPages || Math.ceil((data.totalItems || 0) / eventsPerPage),
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      toast?.({
        title: 'Error',
        description: error.message,
        variant: 'destructive' as const,
      });
    } else {
      toast?.({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive' as const,
      });
    }
    return { events: [], totalItems: 0, totalPages: 0 };
  } finally {
    if (setLoading) setLoading(false);
  }
};

export const updateEvent = async (
  eventId: string,
  payload: UpdateEventPayload,
  token?: string
) => {
  // Event management lives under /host/events (the API also allows admins there).
  return put(`/host/events/${eventId}`, payload, { token });
};

export const updateEventMultipart = async (
  eventId: string,
  formData: FormData,
  token?: string
) => {
  return apiMultipart(`/host/events/${eventId}`, formData, { token, method: 'PUT' });
};
