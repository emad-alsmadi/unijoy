export type UserRoleName = 'user' | 'host' | 'admin';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  role: UserRoleName;
  userId: string;
}

export type SignupInput =
  | { role: 'user'; name: string; email: string; password: string }
  | {
      role: 'host';
      name: string;
      email: string;
      password: string;
      hostCategory: string;
      profileInfo: string;
    };

/** Where each role lands after signing in. */
export const HOME_BY_ROLE: Record<UserRoleName, string> = {
  user: '/user/events',
  host: '/host/events',
  admin: '/admin/dashboard',
};
