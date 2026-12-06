import { get, post } from './api';
import { UserProfile } from '@/types';

export interface UserTableItem {
  id: string;
  name: string;
  email: string;
  role: string;
  hostStatus?: string | null;
  createdAt: string;
}

export interface UsersResponse {
  users: UserTableItem[];
  total: number;
}

/** Fetch all non-admin users for the admin dashboard */
export const fetchAllUsers = async (): Promise<UserTableItem[]> => {
  const data = await get<{ users: UserTableItem[] }>('/admin/users');
  return data.users;
};

/** Fetch current admin profile */
export const fetchAdminProfile = async (): Promise<UserProfile> => {
  const data = await get<{ user: UserProfile }>('/admin/profile');
  return data.user;
};

/** Delete user by admin */
export const deleteUserByAdmin = async (userId: string): Promise<void> => {
  await del<void>(`/admin/users/${userId}`);
};

/** Update user host status */
export const updateHostStatus = async (
  userId: string,
  hostStatus: 'approved' | 'rejected' | 'pending',
): Promise<UserProfile> => {
  const data = await post<UserProfile>(
    `/admin/users/${userId}/status`,
    { hostStatus },
  );
  return data.user;
};