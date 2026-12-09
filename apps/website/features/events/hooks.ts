import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { adminKeys } from '@/features/admin/keys';
import {
  createEvent,
  deleteEvent,
  downloadEventReport,
  setEventStatus,
  updateEvent,
} from './api';
import { eventKeys } from './keys';
import { eventDetailOptions, eventsListOptions } from './queries';
import type {
  EventDecision,
  EventListParams,
  EventScope,
  EventsPage,
  EventUpdateInput,
} from './types';

// The hooks own the cache rules (what to refetch after a change).
// The UI owns the feedback: pass `{ onSuccess, onError }` to `mutate` for toasts/closing.

/** Public lists work signed out; every other scope waits for the token. */
const canFetch = (scope: EventScope, token: string) => scope === 'public' || Boolean(token);

/**
 * One page of events. Keeps the previous page on screen while the next one loads.
 * `enabled: false` holds the request (e.g. a search box until enough is typed).
 */
export function useEventsList(
  scope: EventScope,
  params: EventListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const { token } = useAuth();
  return useQuery({
    ...eventsListOptions(scope, params, token),
    enabled: enabled && canFetch(scope, token),
    placeholderData: keepPreviousData,
  });
}

/** One event. `data` is null when the API has no such event. */
export function useEvent(scope: EventScope, eventId: string) {
  const { token } = useAuth();
  return useQuery({
    ...eventDetailOptions(scope, eventId, token),
    enabled: Boolean(eventId) && canFetch(scope, token),
  });
}

/**
 * An event change shows in every list, on the event pages and in the admin stats:
 * refresh them all (only the queries on screen refetch now, the rest when next used).
 */
function useInvalidateEvents() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() }),
    ]);
}

export function useCreateEvent() {
  const { token } = useAuth();
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: (formData: FormData) => createEvent(formData, token),
    onSuccess: invalidate,
  });
}

export function useUpdateEvent() {
  const { token } = useAuth();
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: ({ eventId, input }: { eventId: string; input: FormData | EventUpdateInput }) =>
      updateEvent(eventId, input, token),
    onSuccess: invalidate,
  });
}

export function useDeleteEvent() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: (eventId: string) => deleteEvent(eventId, token),
    onSuccess: (_data, eventId) => {
      // Drop the card at once (closes its dialogs), then refetch the real pages.
      queryClient.setQueriesData<EventsPage>({ queryKey: eventKeys.lists() }, (page) =>
        page ? { ...page, events: page.events.filter((e) => e._id !== eventId) } : page,
      );
      return invalidate();
    },
  });
}

/** Admin approval / rejection. */
export function useSetEventStatus() {
  const { token } = useAuth();
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: ({ eventId, decision }: { eventId: string; decision: EventDecision }) =>
      setEventStatus(eventId, decision, token),
    onSuccess: invalidate,
  });
}

/** Event report PDF. `isPending` + `variables` tell which event is downloading. */
export function useDownloadEventReport() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: ({ eventId, filename }: { eventId: string; filename?: string }) =>
      downloadEventReport(eventId, token, filename),
  });
}
