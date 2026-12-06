import { get, post, del } from './base';

export interface TicketInfo {
  code: string;
  status: 'valid' | 'checked_in' | 'cancelled';
  checkedInAt: string | null;
}

export interface WaitlistInfo {
  status: 'waiting' | 'notified';
  position: number | null;
  joinedAt: string;
}

export interface MyEventStatus {
  registered: boolean;
  ticket: TicketInfo | null;
  waitlist: WaitlistInfo | null;
  seatsLeft: number;
}

/** Registration, ticket and waitlist state of the signed-in user for one event. */
export const fetchMyEventStatus = (eventId: string, token: string) =>
  get<MyEventStatus>(`/users/me/events/${eventId}/status`, { token });

/** Free events: registers immediately. Paid events: returns a Stripe Checkout `url`. */
export const registerForEvent = (eventId: string, token: string) =>
  post<{ message?: string; url?: string; sessionId?: string }>(
    `/users/me/events/${eventId}/register`,
    {},
    { token },
  );

export const unregisterFromEvent = (eventId: string, token: string) =>
  del<{ message?: string }>(`/users/me/events/${eventId}/unregister`, { token });

export const joinWaitlist = (eventId: string, token: string) =>
  post<{ message: string; waitlist: WaitlistInfo }>(`/users/me/events/${eventId}/waitlist`, {}, { token });

export const leaveWaitlist = (eventId: string, token: string) =>
  del<{ message: string }>(`/users/me/events/${eventId}/waitlist`, { token });

export interface CheckInResult {
  status: 'checked_in';
  attendee: { _id: string; name: string; email: string };
  checkedInAt: string;
  registered: number;
  checkedIn: number;
}

/** Host / admin: check a ticket in at the door. */
export const checkInTicket = (eventId: string, code: string, token: string) =>
  post<CheckInResult>(`/host/events/${eventId}/check-in`, { code }, { token });

export const fetchAttendance = (eventId: string, token: string) =>
  get<{ registered: number; checkedIn: number }>(`/host/events/${eventId}/attendance`, { token });
