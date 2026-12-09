import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { categoriesPageOptions } from '@/features/categories/queries';
import AdminCategoriesClient from './AdminCategoriesClient';

const PER_PAGE = 6;

export default async function AdminCategoriesPage() {
  const queryClient = getQueryClient();
  // First page rendered on the server; the client reads it from the cache (no second request).
  await queryClient.prefetchQuery(
    categoriesPageOptions({ page: 1, perPage: PER_PAGE }, await getServerToken()),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AdminCategoriesClient perPage={PER_PAGE} />
    </HydrationBoundary>
  );
}
