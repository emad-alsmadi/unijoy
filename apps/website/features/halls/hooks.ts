import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import type { PageParams } from '@/lib/query/types';
import { createHall, deleteHall, updateHall } from './api';
import { hallKeys } from './keys';
import { allHallsOptions, hallsPageOptions } from './queries';
import type { HallInput } from './types';

// The hooks own the cache rules (what to refetch after a change).
// The UI owns the feedback: pass `{ onSuccess, onError }` to `mutate` for toasts/closing.

/** One page of halls (admin and public lists). */
export function useHallsPage(params: PageParams) {
  const { token } = useAuth();
  return useQuery({
    ...hallsPageOptions(params, token),
    placeholderData: keepPreviousData,
  });
}

/** Every hall (select boxes of the event forms). */
export function useAllHalls() {
  return useQuery(allHallsOptions());
}

function useInvalidateHalls() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: hallKeys.all });
}

export function useCreateHall() {
  const { token } = useAuth();
  const invalidate = useInvalidateHalls();
  return useMutation({
    mutationFn: (input: HallInput) => createHall(input, token),
    onSuccess: invalidate,
  });
}

export function useUpdateHall() {
  const { token } = useAuth();
  const invalidate = useInvalidateHalls();
  return useMutation({
    mutationFn: ({ id, ...input }: HallInput & { id: string }) => updateHall(id, input, token),
    onSuccess: invalidate,
  });
}

export function useDeleteHall() {
  const { token } = useAuth();
  const invalidate = useInvalidateHalls();
  return useMutation({
    mutationFn: (id: string) => deleteHall(id, token),
    onSuccess: invalidate,
  });
}
