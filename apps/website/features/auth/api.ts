import { ApiError, post } from '@/lib/api/base';
import type { LoginInput, LoginResponse, SignupInput, UserRoleName } from './types';

// Plain request functions: no React, no cache, no toasts. Errors are thrown (ApiError).

/**
 * Sign in. With `requiredRole`, an account of another role is refused here
 * (code ROLE_NOT_ALLOWED) and no session is started.
 */
export async function login(input: LoginInput, requiredRole?: UserRoleName): Promise<LoginResponse> {
  const data = await post<LoginResponse>('/auth/login', input);
  if (requiredRole && data.role !== requiredRole) {
    throw new ApiError('This account cannot sign in here.', 403, 'ROLE_NOT_ALLOWED');
  }
  return data;
}

/** Revoke this device's token (logout) or every token of the account (logout everywhere). */
export const logout = (token: string) => post('/auth/logout', undefined, { token });
export const logoutAll = (token: string) => post('/auth/logout-all', undefined, { token });

/** The account must then be confirmed from the emailed link before signing in. */
export const signup = (input: SignupInput) =>
  post<{ message?: string; userId?: string }>('/auth/signup', input);

/** Email a password-reset link. */
export const requestPasswordReset = (email: string) =>
  post<{ message?: string }>('/auth/reset-password', { email });

/** Set the new password with the token from the reset link. */
export const setNewPassword = (token: string, password: string) =>
  post<{ message?: string }>('/auth/new-password', { password, token });

/** Confirm an email address with the token from the emailed link. */
export const verifyEmail = (token: string) =>
  post<{ message: string; email: string }>('/auth/verify-email', { token });

/** Ask for a new verification link (same answer whether or not the address exists). */
export const resendVerification = (email: string) =>
  post<{ message: string }>('/auth/resend-verification', { email });
