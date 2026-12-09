import { API_BASE_URL, ApiError, apiMultipart, apiRequest, del, extractBackendMessage, put } from './base';

/** Change the password while signed in. Returns a fresh token for this device. */
export const changePassword = (currentPassword: string, newPassword: string, token: string) =>
  put<{ message: string; token: string }>('/profile/password', { currentPassword, newPassword }, { token });

/** Delete the signed-in account (password confirmation required). */
export const deleteAccount = (password: string, token: string) =>
  // DELETE with a JSON body (the shared `del` helper sends no body).
  apiRequest<{ message: string }>('/profile', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
    token,
  });

/** Upload the profile picture (already resized in the browser). */
export const uploadAvatar = (image: Blob, token: string) => {
  const form = new FormData();
  form.append('image', image, 'avatar.jpg');
  return apiMultipart<{ message: string; avatarUpdatedAt: string }>('/profile/avatar', form, {
    token,
    method: 'PUT',
  });
};

export const removeAvatar = (token: string) => del<{ message: string }>('/profile/avatar', { token });

/**
 * The picture is private (served only with the owner's token), so it cannot be a
 * plain <img src>: fetch it with the token and hand back an object URL.
 */
export async function fetchAvatarObjectUrl(token: string): Promise<string | null> {
  const res = await fetch(`${API_BASE_URL}/profile/avatar`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(extractBackendMessage(await res.text()), res.status);
  return URL.createObjectURL(await res.blob());
}
