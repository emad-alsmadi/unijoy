import { isServer, QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/base';

/**
 * One place for the React Query defaults of the whole site.
 * Feature hooks (features/<domain>/hooks.ts) only override what differs.
 */
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // With server prefetching, data fresh from the server must not be refetched at once.
        staleTime: 30_000,
        // A 4xx (not found, forbidden, session ended...) will not succeed on a retry:
        // show it at once instead of after ~7s of backoff. Network/5xx errors still retry.
        retry: (failureCount, error) => {
          const status = error instanceof ApiError ? error.status : undefined;
          if (status && status >= 400 && status < 500) return false;
          return failureCount < 3;
        },
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Server: a new client per request (never share one user's data with another request).
 * Browser: one client for the whole session (keeps the cache across navigations).
 */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}
