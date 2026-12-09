import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { adminUsersOptions } from '@/features/admin/queries';
import AdminUsersClient from './AdminUsersClient';

export default async function AdminUsersPage() {
  const queryClient = getQueryClient();
  const token = await getServerToken();
  if (token) await queryClient.prefetchQuery(adminUsersOptions(token));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AdminUsersClient />
    </HydrationBoundary>
  );
}
