import { del, get, post, put } from '@/lib/api/base';
import { pageCounts, type PageParams } from '@/lib/query/types';
import type { HostCategory } from '@/types';
import type { CategoriesPage, CategoryInput } from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

export async function getCategoriesPage(
  { page, perPage }: PageParams,
  token?: string,
): Promise<CategoriesPage> {
  const data = await get<{ categories?: HostCategory[]; totalItems?: number; totalPages?: number }>(
    `/host-categories?page=${page}&perPage=${perPage}`,
    { token },
  );
  return { categories: data?.categories ?? [], ...pageCounts(data, perPage) };
}

/** Every category, not paginated. */
export async function getAllCategories(): Promise<HostCategory[]> {
  const data = await get<{ categories?: HostCategory[] }>('/host-categories');
  return data?.categories ?? [];
}

export const createCategory = (input: CategoryInput, token?: string) =>
  post<{ category: HostCategory; message?: string }>('/host-categories', input, { token });

export const updateCategory = (id: string, input: CategoryInput, token?: string) =>
  put<{ hostCategory: HostCategory; message?: string }>(`/host-categories/${id}`, input, { token });

export const deleteCategory = (id: string, token?: string) =>
  del<{ message?: string }>(`/host-categories/${id}`, { token });
