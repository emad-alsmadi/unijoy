import { post } from './base';

export type LoginPayload = {
  email: string;
  password: string;
};

export interface LoginResponse {
  message: string;
  token: string;
  role: string;
  userId: string;
};

export const apiLogin = async (
  values: LoginPayload,
  deps: {
    token?: string;
    login: (role: string, token: string, userId: string) => void;
    toast: typeof import('@/hooks/use-toast').toast;
    push: (path: string) => void;
  },
) => {
  const data = await post<LoginResponse>('/auth/login', values, { token: deps.token });
  deps.toast({
    title: 'Login Successful',
    description: data.message || ' Thank you for Login',
    className: 'bg-green-600 text-white border-0',
  });
  deps.login(data.role, data.token, data.userId);
  setTimeout(() => {
    if (data.role === 'user') {
      deps.push('/user/events');
    } else if (data.role === 'host') {
      deps.push('/host/events');
    } else if (data.role === 'admin') {
      deps.push('/admin/dashboard');
    } else {
      deps.push('/');
    }
  }, 500);
  return data;
};

/** Confirm an email address with the token from the emailed link. */
export const verifyEmail = (token: string) =>
  post<{ message: string; email: string }>('/auth/verify-email', { token });

/** Ask for a new verification link (same answer whether or not the address exists). */
export const resendVerification = (email: string) =>
  post<{ message: string }>('/auth/resend-verification', { email });
