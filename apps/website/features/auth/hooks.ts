import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  login,
  requestPasswordReset,
  resendVerification,
  setNewPassword,
  signup,
  verifyEmail,
} from './api';
import type { LoginInput, SignupInput, UserRoleName } from './types';

// The hooks own the session rules; the UI owns the feedback and navigation
// (`mutate(vars, { onSuccess, onError })`). Nothing here is cached: these are one-shot actions.

/**
 * Sign in and start the session (AuthContext also clears the cache of any previous account).
 * `requiredRole` refuses other roles before any session starts (ApiError code ROLE_NOT_ALLOWED).
 */
export function useLogin(requiredRole?: UserRoleName) {
  const { login: startSession } = useAuth();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input, requiredRole),
    onSuccess: (data) => startSession(data.role, data.token, data.userId),
  });
}

/** Sign up; remembers the new user id (used by the "pending approval" page of hosts). */
export function useSignup() {
  const { setUserId } = useAuth();
  return useMutation({
    mutationFn: (input: SignupInput) => signup(input),
    onSuccess: (data) => {
      if (data?.userId) setUserId(data.userId);
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({ mutationFn: (email: string) => requestPasswordReset(email) });
}

export function useSetNewPassword() {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      setNewPassword(token, password),
  });
}

export function useVerifyEmail() {
  return useMutation({ mutationFn: (token: string) => verifyEmail(token) });
}

export function useResendVerification() {
  return useMutation({ mutationFn: (email: string) => resendVerification(email) });
}
