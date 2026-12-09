import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  changePassword,
  deleteAccount,
  getAvatarObjectUrl,
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from './api';
import { accountKeys } from './keys';
import type { ProfileUpdate } from './types';

// The profile itself is read through useAuth().detailsProfile (AuthContext runs the query).
// The hooks own the cache rules; the UI owns the feedback (`mutate(vars, { onSuccess, onError })`).

function useRefreshProfile() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: accountKeys.profile() });
}

export function useUpdateProfile() {
  const { token } = useAuth();
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: (input: ProfileUpdate) => updateProfile(input, token),
    onSuccess: refresh,
  });
}

/** The API revokes every session and returns a new token for this device: swap it in. */
export function useChangePassword() {
  const { token, replaceToken } = useAuth();
  return useMutation({
    mutationFn: ({ current, next }: { current: string; next: string }) =>
      changePassword(current, next, token),
    onSuccess: (res) => replaceToken(res.token),
  });
}

/** The UI ends the local session after showing its message. */
export function useDeleteAccount() {
  const { token } = useAuth();
  return useMutation({ mutationFn: (password: string) => deleteAccount(password, token) });
}

/** Object URL of the private picture (null when there is none). */
export function useAvatar(updatedAt?: string | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: accountKeys.avatar(updatedAt),
    queryFn: () => getAvatarObjectUrl(token),
    enabled: Boolean(token && updatedAt),
    staleTime: Infinity,
  });
}

/** A new picture gets a new `avatarUpdatedAt` in the profile, hence a new avatar entry. */
export function useUploadAvatar() {
  const { token } = useAuth();
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: (image: Blob) => uploadAvatar(image, token),
    onSuccess: refresh,
  });
}

export function useRemoveAvatar() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const refresh = useRefreshProfile();
  return useMutation({
    mutationFn: () => removeAvatar(token),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: [...accountKeys.all, 'avatar'] });
      return refresh();
    },
  });
}
