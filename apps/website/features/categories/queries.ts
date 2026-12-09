import { queryOptions } from '@tanstack/react-query';
import type { PageParams } from '@/lib/query/types';
import { getAllCategories, getCategoriesPage } from './api';
import { categoryKeys } from './keys';

// Shared by the server (prefetchQuery) and the client hooks: one definition per query.

export const categoriesPageOptions = (params: PageParams, token?: string) =>
  queryOptions({
    queryKey: categoryKeys.list(params),
    queryFn: () => getCategoriesPage(params, token),
  });

export const allCategoriesOptions = () =>
  queryOptions({
    queryKey: categoryKeys.options(),
    queryFn: getAllCategories,
    staleTime: 5 * 60_000,
  });
