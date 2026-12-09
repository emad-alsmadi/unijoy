/**
 * Cache keys of the signed-in user's registrations (and of check-in at the door).
 * The token is not part of the keys: the whole cache is cleared on login/logout.
 */
export const registrationKeys = {
  all: ['registrations'] as const,
  /** Ids of the events the user is registered for. */
  mine: () => [...registrationKeys.all, 'mine'] as const,
  status: (eventId: string) => [...registrationKeys.all, 'status', eventId] as const,
  invoice: (eventId: string) => [...registrationKeys.all, 'invoice', eventId] as const,
  attendance: (eventId: string) => [...registrationKeys.all, 'attendance', eventId] as const,
};
