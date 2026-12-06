'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile } from '@/types';
import { get } from '@/lib/api';

export type UserRole = 'user' | 'host' | 'admin' | null;

interface AdminAuthContextType {
  isAuthenticated: boolean;
  userRole: UserRole;
  user: UserProfile | null;
  login: (role: Exclude<UserRole, null>, token: string, userId: string) => void;
  logout: () => void;
  fetchProfile: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export const AdminAuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState('');

  useEffect(() => {
    const tokenFromStorage = localStorage.getItem('admin_token');
    const roleFromStorage = localStorage.getItem('admin_role');

    if (tokenFromStorage) {
      setIsAuthenticated(true);
      setToken(tokenFromStorage);
      if (roleFromStorage) {
        setUserRole(roleFromStorage as UserRole);
      }
    }
  }, []);

  const login = async (
    role: Exclude<UserRole, null>,
    token: string,
    userId: string,
  ) => {
    setToken(token);
    localStorage.setItem('admin_token', token);
    localStorage.setItem('admin_role', role);
    setUserRole(role);
    setIsAuthenticated(true);
    await fetchProfile();
  };

  const logout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_role');
    setUserRole(null);
    setIsAuthenticated(false);
    setUser(null);
  };

  const fetchProfile = async () => {
    try {
      const data = await get<{ user: UserProfile }>(`/admin/profile`, {
        token,
      });
      setUser(data.user);
    } catch (error: any) {
      console.error('Error fetching admin profile:', error);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        isAuthenticated,
        userRole,
        user,
        login,
        logout,
        fetchProfile,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return context;
};