import { del, get, post } from '@/lib/api/base';
import type {
  Attendance,
  CheckInResult,
  Invoice,
  MyEventStatus,
  WaitlistInfo,
} from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

const me = (eventId: string) => `/users/me/events/${eventId}`;

/** Ids of the events the signed-in user is registered for. */
export async function getMyRegistrationIds(token?: string): Promise<Set<string>> {
  const res = await get<{ user: { registeredEvents?: string[] } }>('/profile', { token });
  return new Set((res?.user?.registeredEvents || []).map(String));
}

export const getMyEventStatus = (eventId: string, token?: string) =>
  get<MyEventStatus>(`${me(eventId)}/status`, { token });

/** Free events: registers immediately. Paid events: returns a Stripe Checkout `url`. */
export const registerForEvent = (eventId: string, token?: string) =>
  post<{ message?: string; url?: string; sessionId?: string }>(`${me(eventId)}/register`, {}, { token });

export const unregisterFromEvent = (eventId: string, token?: string) =>
  del<{ message?: string }>(`${me(eventId)}/unregister`, { token });

export const joinWaitlist = (eventId: string, token?: string) =>
  post<{ message: string; waitlist: WaitlistInfo }>(`${me(eventId)}/waitlist`, {}, { token });

export const leaveWaitlist = (eventId: string, token?: string) =>
  del<{ message: string }>(`${me(eventId)}/waitlist`, { token });

/** After Stripe Checkout: the server verifies the session with Stripe and books the seat. */
export const confirmPayment = (eventId: string, sessionId: string, token?: string) =>
  post<{ message?: string }>(`${me(eventId)}/confirm`, { sessionId }, { token });

/** Invoice of the signed-in user's paid registration (amounts are strings in dollars, e.g. "19.99"). */
export const getMyInvoice = (eventId: string, token?: string) =>
  get<{ invoice: Invoice }>(`${me(eventId)}/invoice`, { token }).then((r) => r.invoice);

/** Host / admin: check a ticket in at the door. */
export const checkInTicket = (eventId: string, code: string, token?: string) =>
  post<CheckInResult>(`/host/events/${eventId}/check-in`, { code }, { token });

export const getAttendance = (eventId: string, token?: string) =>
  get<Attendance>(`/host/events/${eventId}/attendance`, { token });
