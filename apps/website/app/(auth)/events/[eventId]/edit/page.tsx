import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// Legacy URL. The real editors live under /host/events/:id/edit and /admin/events/:id/edit.
export default async function LegacyEditEventRedirect({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const role = (await cookies()).get('userRole')?.value;

  if (role === 'admin') redirect(`/admin/events/${eventId}/edit`);
  if (role === 'host') redirect(`/host/events/${eventId}/edit`);
  redirect(`/events/${eventId}`);
}
