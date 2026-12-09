import { queryOptions } from '@tanstack/react-query';
import type { PageParams } from '@/lib/query/types';
import { getAllHalls, getHallsPage } from './api';
import { hallKeys } from './keys';

// Shared by the server (prefetchQuery) and the client hooks: one definition per query.

export const hallsPageOptions = (params: PageParams, token?: string) =>
  queryOptions({
    queryKey: hallKeys.list(params),
    queryFn: () => getHallsPage(params, token),
  });

export const allHallsOptions = () =>
  queryOptions({
    queryKey: hallKeys.options(),
    queryFn: getAllHalls,
    staleTime: 5 * 60_000,
  });
