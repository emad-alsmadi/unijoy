import 'server-only';
import { cookies } from 'next/headers';

/** The signed-in user's API token, read from the request cookies (server components only). */
export async function getServerToken(): Promise<string | undefined> {
  return (await cookies()).get('token')?.value || undefined;
}
