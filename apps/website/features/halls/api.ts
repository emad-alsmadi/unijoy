import { del, get, post, put } from '@/lib/api/base';
import { pageCounts, type PageParams } from '@/lib/query/types';
import type { HallType } from '@/types';
import type { HallInput, HallsPage } from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

export async function getHallsPage(
  { page, perPage }: PageParams,
  token?: string,
): Promise<HallsPage> {
  const data = await get<{ halls?: HallType[]; totalItems?: number; totalPages?: number }>(
    `/halls?page=${page}&perPage=${perPage}`,
    { token },
  );
  return { halls: data?.halls ?? [], ...pageCounts(data, perPage) };
}

/** Every hall, not paginated. */
export async function getAllHalls(): Promise<HallType[]> {
  const data = await get<{ halls?: HallType[] }>('/halls');
  return data?.halls ?? [];
}

export const createHall = (input: HallInput, token?: string) =>
  post<{ hall?: HallType; message?: string }>('/halls', input, { token });

export const updateHall = (id: string, input: HallInput, token?: string) =>
  put<{ hall: HallType; message?: string }>(`/halls/${id}`, input, { token });

export const deleteHall = (id: string, token?: string) =>
  del<{ message?: string }>(`/halls/${id}`, { token });
