import { apiRequest, del, get } from '@/lib/api/base';
import type { AdminStats, AdminUser, HostStatus } from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

export const getAdminStats = (token?: string) => get<AdminStats>('/admin/stats', { token });

export async function listUsers(token?: string): Promise<AdminUser[]> {
  const data = await get<{ users?: AdminUser[] }>('/admin/users', { token });
  return data?.users ?? [];
}

/** Approve / reject a host account. */
export const setHostStatus = (userId: string, hostStatus: HostStatus, token?: string) =>
  apiRequest<{ message: string; user: AdminUser }>(`/admin/hosts/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ hostStatus }),
    token,
  });

export const deleteUser = (userId: string, token?: string) =>
  del<{ message: string }>(`/admin/users/${userId}`, { token });
