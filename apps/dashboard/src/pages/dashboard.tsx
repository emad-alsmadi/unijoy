import { DashboardLayout } from '@/layouts/DashboardLayout';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { UserProfile } from '@/types';

export default function DashboardPage() {
  const { isAuthenticated, userRole, user, login, logout, fetchProfile } = useAdminAuth();

  const handleLogin = async () => {
    // In a real app, this would come from actual auth login
    await login('admin', 'dummy-jwt-token', 'admin-123');
  };

  const handleLogout = () => {
    logout();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-8">
        <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
        <button
          onClick={handleLogin}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Login as Admin
        </button>
      </div>
    );
  }

  // Fetch profile after login
  useAdminAuth().fetchProfile();

  return (
    <DashboardLayout>
      <div className="p-6">
        {user ? (
          <div className="space-y-6">
            <div className="p-4 bg-card rounded-lg">
              <h2 className="text-xl font-semibold">Welcome, {user.name}</h2>
              <p className="text-muted-foreground">Role: {userRole}</p>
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
              </a>
              <a
                href="/admin/products"
                className="group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="mr-2">Products</span>
                <svg
                  className="w-4 h-4 group-hover:text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="9" y1="21" x2="9" y2="9" />
                </svg>
              </a>
              <a
                href="/admin/orders"
                className="group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="mr-2">Orders</span>
                <svg
                  className="w-4 h-4 group-hover:text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M3 4h18M5 8l7 7-7 7M5 3v5h14V3zm0 16h4v-5H5v5zm-3-5c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
                </svg>
              </a>
            </nav>
          </div>
        ) : (
          <p>Loading profile...</p>
        )}
      </div>
    </DashboardLayout>
  );
}