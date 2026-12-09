'use client';
import { useToast } from '@/hooks/use-toast';
import { UserProfile } from '@/types';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, get, post, setSessionEndedHandler } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';

export type UserRole = 'user' | 'host' | 'admin' | null;

interface AuthContextType {
  isAuthenticated: boolean;
  token: string;
  userRole: UserRole;
  setUserId: (userId: string) => void;
  login: (role: Exclude<UserRole, null>, token: string, userId: string) => void;
  /** Log out of this device (the token is revoked on the server). */
  logout: () => void;
  /** Log out of every device (all tokens of the account are revoked). */
  logoutAll: () => Promise<void>;
  /** Swap in a new token issued by the API (e.g. after a password change). */
  replaceToken: (token: string) => void;
  /** Forget the session in this browser only (e.g. the account was just deleted). */
  endSessionLocally: () => void;
  /** Re-read the profile (e.g. after changing the profile picture). */
  refreshProfile: () => Promise<void>;

  detailsProfile?: UserProfile;
}

const AuthContext = createContext<AuthContextType | null>(null);

// The API token lives 1 day (apps/api/services/sessionService.js): keep the cookie in step,
// so the site never believes it is signed in with a token the server already rejects.
const SESSION_DAYS = 1;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [token, setToken] = useState(Cookies.get('token') || '');
  const [detailsProfile, setDetailsProfile] = useState<UserProfile>();

  const setUserId = (userId: string) => {
    Cookies.set('userId', userId, { expires: SESSION_DAYS });
  };

  const login = (
    role: Exclude<UserRole, null>,
    token: string,
    userId: string,
  ) => {
    // Nothing cached for a previous account may be shown to this one.
    queryClient.clear();
    setToken(token);
    Cookies.set('token', token, { expires: SESSION_DAYS });
    Cookies.set('userId', userId, { expires: SESSION_DAYS });
    setUserRole(role);
    Cookies.set('userRole', role, { expires: SESSION_DAYS });
    setIsAuthenticated(true);
  };

  /** Forget the session in this browser only. */
  const clearLocalSession = useCallback(() => {
    Cookies.remove('token');
    Cookies.remove('userId');
    Cookies.remove('userRole');
    setUserRole(null);
    setIsAuthenticated(false);
    setToken('');
    setDetailsProfile(undefined);
    // Several query keys do not include the token (e.g. ['admin-users']): drop the
    // whole cache so the next account on this tab never sees this one's data.
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const tokenFromCookies = Cookies.get('token');
    const roleFromCookies = Cookies.get('userRole') as UserRole;

    if (tokenFromCookies) {
      setIsAuthenticated(true);
      setToken(tokenFromCookies);
      setUserRole(roleFromCookies);
    }
  }, []);

  // The server ended this session (logout on another device, password reset,
  // expiry, account removed...): sign out here too and go to the login page.
  useEffect(() => {
    setSessionEndedHandler(() => {
      if (!Cookies.get('token')) return; // already signed out
      clearLocalSession();
      toast({
        title: t('session.endedTitle', 'Session ended'),
        description: t('session.endedDesc', 'Please sign in again.'),
      });
      router.push('/auth/login');
    });
    return () => setSessionEndedHandler(null);
  }, [clearLocalSession, router, t, toast]);

  const fetchDetailsProfile = async () => {
    try {
      const data = await get<{ user: UserProfile }>(`/profile`, {
        token,
      });
      setDetailsProfile(data.user);
    } catch (error: any) {
      if (error instanceof ApiError && error.status === 401) return; // handled above
      toast({
        title: 'Error loading profile',
        description: error?.message || 'An unexpected error occurred.',
        className: 'bg-red-600 text-white border-0',
      });
    }
  };
  useEffect(() => {
    if (token) {
      fetchDetailsProfile();
    }
  }, [token]);

  const logout = () => {
    const current = token || Cookies.get('token');
    clearLocalSession();
    router.push('/');
    // Revoke the token on the server so it cannot be reused (best effort:
    // signing out locally must work even when the API is unreachable).
    if (current) {
      post('/auth/logout', undefined, { token: current }).catch(() => {});
    }
  };

  const replaceToken = (newToken: string) => {
    setToken(newToken);
    Cookies.set('token', newToken, { expires: SESSION_DAYS });
  };

  const endSessionLocally = () => {
    clearLocalSession();
    router.push('/');
  };

  const logoutAll = async () => {
    const current = token || Cookies.get('token');
    if (current) {
      await post('/auth/logout-all', undefined, { token: current });
    }
    clearLocalSession();
    router.push('/auth/login');
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        userRole,
        token,
        login,
        logout,
        logoutAll,
        replaceToken,
        endSessionLocally,
        refreshProfile: fetchDetailsProfile,
        setUserId,

        detailsProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
