import {
  API_BASE_URL,
  ApiError,
  apiMultipart,
  apiRequest,
  del,
  extractBackendMessage,
  get,
  put,
} from '@/lib/api/base';
import type { UserProfile } from '@/types';
import type { ProfileUpdate } from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

/** The signed-in user's profile (also lists the events they registered for). */
export async function getProfile(token?: string): Promise<UserProfile> {
  const data = await get<{ user: UserProfile }>('/profile', { token });
  return data.user;
}

/** Changing the email needs `currentPassword`; the API then asks to confirm the new address. */
export const updateProfile = (input: ProfileUpdate, token?: string) =>
  put<{ message: string; emailVerificationRequired?: boolean }>('/profile', input, { token });

/** Change the password while signed in. Returns a fresh token for this device. */
export const changePassword = (currentPassword: string, newPassword: string, token?: string) =>
  put<{ message: string; token: string }>('/profile/password', { currentPassword, newPassword }, { token });

/** Delete the signed-in account (password confirmation required). */
export const deleteAccount = (password: string, token?: string) =>
  // DELETE with a JSON body (the shared `del` helper sends no body).
  apiRequest<{ message: string }>('/profile', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
    token,
  });

/** Upload the profile picture (already resized in the browser). */
export const uploadAvatar = (image: Blob, token?: string) => {
  const form = new FormData();
  form.append('image', image, 'avatar.jpg');
  return apiMultipart<{ message: string; avatarUpdatedAt: string }>('/profile/avatar', form, {
    token,
    method: 'PUT',
  });
};

export const removeAvatar = (token?: string) => del<{ message: string }>('/profile/avatar', { token });

/**
 * The picture is private (served only with the owner's token), so it cannot be a
 * plain <img src>: fetch it with the token and hand back an object URL.
 */
export async function getAvatarObjectUrl(token?: string): Promise<string | null> {
  const res = await fetch(`${API_BASE_URL}/profile/avatar`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(extractBackendMessage(await res.text()), res.status);
  return URL.createObjectURL(await res.blob());
}
