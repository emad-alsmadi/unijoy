/** Page request of a paginated list endpoint (`?page=&perPage=`). */
export interface PageParams {
  page: number;
  perPage: number;
}

/** Normalized answer of a paginated list endpoint. */
export interface Paginated {
  totalItems: number;
  totalPages: number;
}

/** Fill the pagination counters the API may leave out. */
export function pageCounts(
  data: { totalItems?: number; totalPages?: number } | undefined,
  perPage: number,
): Paginated {
  const totalItems = data?.totalItems || 0;
  return {
    totalItems,
    totalPages: data?.totalPages || Math.ceil(totalItems / perPage),
  };
}
