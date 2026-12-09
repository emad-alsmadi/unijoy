import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query/queryClient';
import { getServerToken } from '@/lib/auth/serverToken';
import { profileOptions } from '@/features/account/queries';
import ProfileClient from './ProfileClient';

export default async function ProfilePage() {
  const queryClient = getQueryClient();
  const token = await getServerToken();
  // Fills the profile query AuthContext reads, so the page renders without a second request.
  if (token) await queryClient.prefetchQuery(profileOptions(token));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProfileClient />
    </HydrationBoundary>
  );
}
