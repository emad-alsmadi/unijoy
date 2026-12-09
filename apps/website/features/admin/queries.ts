import { queryOptions } from '@tanstack/react-query';
import { getAdminStats, listUsers } from './api';
import { adminKeys } from './keys';

// Shared by the server (prefetchQuery) and the client hooks: one definition per query.

export const adminStatsOptions = (token?: string) =>
  queryOptions({ queryKey: adminKeys.stats(), queryFn: () => getAdminStats(token) });

export const adminUsersOptions = (token?: string) =>
  queryOptions({ queryKey: adminKeys.users(), queryFn: () => listUsers(token) });
