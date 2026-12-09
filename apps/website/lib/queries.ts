import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api/base';
import { useAuth } from '@/context/AuthContext';

/**
 * TEMPORARY: keys and hooks of the features not migrated yet.
 * Each moves to features/<domain>/ in its phase (events: 2, registrations: 3, admin stats: 4),
 * then this file is deleted. Categories and halls already live in features/.
 */
export const queryKeys = {
  /** Event lists: ['events', 'public' | 'host' | 'admin' | 'user', ...]. */
  events: ['events'] as const,
  /** One event: ['event', 'public' | 'host' | 'admin' | 'user', eventId]. */
  event: ['event'] as const,
  myRegistrations: ['my-registrations'] as const,
  adminStats: ['admin-stats'] as const,
};

/**
 * Ids of the events the signed-in user is registered for (source of truth: the API).
 * Disabled (data undefined) for guests, hosts and admins.
 */
export function useMyRegistrations() {
  const { token, userRole } = useAuth();
  return useQuery({
    queryKey: [...queryKeys.myRegistrations, token],
    queryFn: async () => {
      const res = await get<{ user: { registeredEvents?: string[] } }>('/profile', { token });
      return new Set((res.user?.registeredEvents || []).map(String));
    },
    enabled: Boolean(token) && userRole === 'user',
  });
}
