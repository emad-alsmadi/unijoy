import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { allCategoriesOptions } from '@/features/categories/queries';
import CategoriesClient from './CategoriesClient';

export default async function HostCategoriesPage() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(allCategoriesOptions());

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CategoriesClient />
    </HydrationBoundary>
  );
}
