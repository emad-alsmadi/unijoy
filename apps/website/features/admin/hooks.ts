import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteUser, setHostStatus } from './api';
import { adminKeys } from './keys';
import { adminStatsOptions, adminUsersOptions } from './queries';
import type { AdminUser, HostStatus } from './types';

// The hooks own the cache rules (what to refetch after a change).
// The UI owns the feedback: pass `{ onSuccess, onError }` to `mutate` for toasts/closing.

export function useAdminStats() {
  const { token } = useAuth();
  return useQuery({ ...adminStatsOptions(token), enabled: Boolean(token) });
}

export function useAdminUsers() {
  const { token } = useAuth();
  return useQuery({ ...adminUsersOptions(token), enabled: Boolean(token) });
}

/** A user change also moves the counters of the dashboard. */
function useInvalidateUsers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: adminKeys.all });
}

export function useSetHostStatus() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: ({ userId, hostStatus }: { userId: string; hostStatus: HostStatus }) =>
      setHostStatus(userId, hostStatus, token),
    onSuccess: (resp) => {
      // Show the new status at once, then refetch.
      queryClient.setQueryData<AdminUser[]>(adminKeys.users(), (users) =>
        users?.map((u) => (u._id === resp.user?._id ? resp.user : u)),
      );
      return invalidate();
    },
  });
}

export function useDeleteUser() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId, token),
    onSuccess: (_resp, userId) => {
      queryClient.setQueryData<AdminUser[]>(adminKeys.users(), (users) =>
        users?.filter((u) => u._id !== userId),
      );
      return invalidate();
    },
  });
}
