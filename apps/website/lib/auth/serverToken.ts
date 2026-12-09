import { cookies } from 'next/headers';

/**
 * The signed-in user's API token, read from the request cookies.
 * Server components only (`next/headers` cannot be bundled into client code).
 */
export async function getServerToken(): Promise<string | undefined> {
  return (await cookies()).get('token')?.value || undefined;
}
