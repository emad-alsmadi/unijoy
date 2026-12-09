import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import type { PageParams } from '@/lib/query/types';
import { createCategory, deleteCategory, updateCategory } from './api';
import { categoryKeys } from './keys';
import { allCategoriesOptions, categoriesPageOptions } from './queries';
import type { CategoryInput } from './types';

// The hooks own the cache rules (what to refetch after a change).
// The UI owns the feedback: pass `{ onSuccess, onError }` to `mutate` for toasts/closing.

/** One page of categories (admin list). */
export function useCategoriesPage(params: PageParams) {
  const { token } = useAuth();
  return useQuery({
    ...categoriesPageOptions(params, token),
    placeholderData: keepPreviousData,
  });
}

/** Every category (select boxes, filters, public page). */
export function useAllCategories() {
  return useQuery(allCategoriesOptions());
}

function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: categoryKeys.all });
}

export function useCreateCategory() {
  const { token } = useAuth();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input, token),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const { token } = useAuth();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, ...input }: CategoryInput & { id: string }) =>
      updateCategory(id, input, token),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const { token } = useAuth();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id, token),
    onSuccess: invalidate,
  });
}
