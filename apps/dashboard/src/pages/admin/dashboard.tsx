'use client';

import { DashboardLayout } from '@/layouts/DashboardLayout';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { fetchAdminProfile } from '@/lib/adminServices';
import { useEffect, useState } from 'react';

export default function AdminDashboardPage() {
  const { isAuthenticated, userRole, user, fetchProfile } = useAdminAuth();

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (!isAuthenticated) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
          <p className="text-muted-foreground">Please login as admin</p>
          <button
            onClick={() => window.location.href = '/'}
            className="bg-blue-600 text-white px-4 py-2 rounded"
          >
            Go to Website
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="p-6 bg-card rounded-lg">
            <h3 className="text-xl font-semibold">Total Users</h3>
            <p className="text-3xl font-bold text-primary mt-2">
              {/* Will be populated from API */}
              0
            </p>
          </div>
          <div className="p-6 bg-card rounded-lg">
            <h3 className="text-xl font-semibold">Pending Hosts</h3>
            <p className="text-3xl font-bold text-warning mt-2">
              {/* Will be populated from API */}
              0
            </p>
          </div>
          <div className="p-6 bg-card rounded-lg">
            <h3 className="text-xl font-semibold">Approved Events</h3>
            <p className="text-3xl font-bold text-success mt-2">
              {/* Will be populated from API */}
              0
            </p>
          </div>
        </div>

        <nav className="space-y-2">
          <a
            href="/admin/users"
            className="group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            <span className="mr-2">Users</span>
            <svg
              className="w-4 h-4 group-hover:text-primary"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M17 2H17v4h2V2zm0 3h2v5H17V5zm0 3h2v7H17V8zm-6 5c-.55 0-1-.45-1-1V6c0-.55.45-1 1-1h2c.55 0 1 .45 1 1v1c0 .55-.45 1-1 1h-2zm1.366-1.866l-.707-.707L13.343 6l-1.414 1.414l.707.707L15 7.586l1.414-1.414l-.707.707z" />
              <path d="M1 13h4l2-3H7c-.55 0-1 .45-1 1v5c0 .55.45 1 1 1h4l2 3L1 23l3-2h4c.55 0 1-.45 1-1v-5c0-.55-.45-1-1-1H7c-.55 0-1 .45-1 1v5zm3-8c.55 0 1-.45 1-1v-2c0-.55-.45-1-1-1h-2c-.55 0-1 .45-1 1v2c0 .55.45 1 1 1zm-6 7h2v3H7v-2zm5.666-3.333l-.707-.707-.707.707L4.667 17l1.414 1.414l.707-.707L5.333 18l1.414-1.414l-.707.707zM2 7h4v2H7V7H2zm3 4H5v3h2v-3zm5.666-1.866l-.707-.707L13.343 11l-1.414 1.414l.707.707L15 12.586l1.414-1.414l-.707.707z" />
            </svg>
            Users
          </a>
          <a
            href="/admin/events"
            className="group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            <span className="mr-2">Events</span>
            <svg
              className="w-4 h-4 group-hover:text-primary"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
            Events
          </a>
          <a
            href="/admin/hosts"
            className="group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            <span className="mr-2">Hosts</span>
            <svg
              className="w-4 h-4 group-hover:text-primary"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M14.5 5H18l-2 3h-2l-2-3H8.5l2-3 2 3H5c-.55 0-1 .45-1 1v3c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-3c0-.55-.45-1-1-1z" />
              <path d="M19.5 5c0 .66-.33 1.3-.88 1.62l2.36 2.44c-.19.13-.43.22-.67.22-.25 0-.49-.09-.68-.22L16 6.35c-.38-.2-.78-.38-1.17-.38-.55 0-.78.13-.78.38v1.55l-1.58 1.83c-.12.14-.16.2-.16.32v3.05c0 .26.12.5.3.7h1.5c.18 0 .33.04.48.12l2.14 2.26c.14.14.16.2.06.38l-1.63 1.88c-.32.37-.86.37-1.19 0l-1.64-1.88c-.02-.09-.04-.15-.06-.38l-2.13-2.25c-.15-.16-.11-.31.02-.46h1.5c.28 0 .52.16.64.44l2.23 2.45c.15.17.12.36-.07.5l-1.95 2.23c-.33.38-.83.38-1.17 0l-1.96-2.22c-.33-.38-.31-.87-.01-1.25z" />
            </svg>
            Hosts
          </a>
        </nav>
      </div>
    </DashboardLayout>
  );
}