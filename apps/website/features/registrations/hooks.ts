import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { eventKeys } from '@/features/events/keys';
import {
  checkInTicket,
  confirmPayment,
  getAttendance,
  getMyEventStatus,
  getMyInvoice,
  getMyRegistrationIds,
  joinWaitlist,
  leaveWaitlist,
  registerForEvent,
  unregisterFromEvent,
} from './api';
import { registrationKeys } from './keys';
import type { Attendance } from './types';

// The hooks own the cache rules (what to refetch after a change).
// The UI owns the feedback: pass `{ onSuccess, onError }` to `mutate` for toasts/redirects.

/**
 * Ids of the events the signed-in user is registered for.
 * Disabled (data undefined) for guests, hosts and admins.
 */
export function useMyRegistrations() {
  const { token, userRole } = useAuth();
  return useQuery({
    queryKey: registrationKeys.mine(),
    queryFn: () => getMyRegistrationIds(token),
    enabled: Boolean(token) && userRole === 'user',
  });
}

/** Registration, ticket and waitlist state for one event. */
export function useMyEventStatus(eventId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: registrationKeys.status(eventId),
    queryFn: () => getMyEventStatus(eventId, token),
    enabled: Boolean(token && eventId),
  });
}

/** Invoice of a paid registration. A 404 (no invoice) is final: no retry. */
export function useMyInvoice(eventId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: registrationKeys.invoice(eventId),
    queryFn: () => getMyInvoice(eventId, token),
    enabled: Boolean(token && eventId),
    retry: false,
  });
}

/** Registered / checked-in counts at the door. */
export function useAttendance(eventId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: registrationKeys.attendance(eventId),
    queryFn: () => getAttendance(eventId, token),
    enabled: Boolean(token && eventId),
  });
}

/**
 * A booking change shows in the user's registrations, the event's seat count
 * and every event list ("my events", the registered badge...).
 */
function useInvalidateBookings() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: registrationKeys.all }),
      queryClient.invalidateQueries({ queryKey: eventKeys.all }),
    ]);
}

/** Free event: books now. Paid event: `data.url` is the Stripe Checkout page to open. */
export function useRegisterForEvent() {
  const { token } = useAuth();
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (eventId: string) => registerForEvent(eventId, token),
    // Also after a failure: the last seat may just have been taken (shows the waitlist).
    onSettled: invalidate,
  });
}

export function useUnregisterFromEvent() {
  const { token } = useAuth();
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (eventId: string) => unregisterFromEvent(eventId, token),
    onSuccess: invalidate,
  });
}

export function useJoinWaitlist() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => joinWaitlist(eventId, token),
    onSuccess: (_data, eventId) =>
      queryClient.invalidateQueries({ queryKey: registrationKeys.status(eventId) }),
  });
}

export function useLeaveWaitlist() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => leaveWaitlist(eventId, token),
    onSuccess: (_data, eventId) =>
      queryClient.invalidateQueries({ queryKey: registrationKeys.status(eventId) }),
  });
}

/** Back from Stripe Checkout: confirm the paid booking. */
export function useConfirmPayment() {
  const { token } = useAuth();
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ eventId, sessionId }: { eventId: string; sessionId: string }) =>
      confirmPayment(eventId, sessionId, token),
    onSuccess: invalidate,
  });
}

/** Host / admin at the door. The answer carries the new counts: no refetch needed. */
export function useCheckInTicket(eventId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => checkInTicket(eventId, code, token),
    onSuccess: (res) =>
      queryClient.setQueryData<Attendance>(registrationKeys.attendance(eventId), {
        registered: res.registered,
        checkedIn: res.checkedIn,
      }),
  });
}
