import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api/base';
import { useAuth } from '@/context/AuthContext';
import type { HallType, HostCategory } from '@/types';

/**
 * React Query keys shared by several screens.
 *
 * Keys are prefixes: invalidating `queryKeys.halls` refreshes every query whose key
 * starts with 'halls' (admin list, public list, the select boxes of the event forms).
 */
export const queryKeys = {
  hostCategories: ['host-categories'] as const,
  allHostCategories: ['host-categories', 'all'] as const,
  adminCategories: ['admin-categories'] as const,
  halls: ['halls'] as const,
  allHalls: ['halls', 'all'] as const,
  /** Event lists: ['events', 'public' | 'host' | 'admin' | 'user', ...]. */
  events: ['events'] as const,
  /** One event: ['event', 'public' | 'host' | 'admin' | 'user', eventId]. */
  event: ['event'] as const,
  myRegistrations: ['my-registrations'] as const,
  adminStats: ['admin-stats'] as const,
};

/** Every host category (not paginated), for select boxes and filters. */
export function useAllHostCategories() {
  return useQuery({
    queryKey: queryKeys.allHostCategories,
    queryFn: async () =>
      (await get<{ categories?: HostCategory[] }>('/host-categories')).categories ?? [],
    staleTime: 5 * 60_000,
  });
}

/** Every hall (not paginated), for select boxes. */
export function useAllHalls() {
  return useQuery({
    queryKey: queryKeys.allHalls,
    queryFn: async () => (await get<{ halls?: HallType[] }>('/halls')).halls ?? [],
    staleTime: 5 * 60_000,
  });
}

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
