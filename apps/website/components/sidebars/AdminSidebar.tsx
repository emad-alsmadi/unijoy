'use client';
import Link from 'next/link';
import {
    LayoutDashboard,
    CalendarCheck,
    Users,
    Settings,
    LogOut,
    Building2,
    University,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';

export interface AdminSidebarProps {
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
}

const AdminSidebar = ({ sidebarOpen, setSidebarOpen }: AdminSidebarProps) => {
    const { t } = useI18n();
    const { logout } = useAuth();
    const handleLogout = () => {
        logout();
    };

    const navItems = [
        { href: '/admin/dashboard', icon: <LayoutDashboard />, label: t('dashboard.sidebar.home') },
        { href: '/admin/events', icon: <CalendarCheck />, label: t('dashboard.sidebar.events') },
        { href: '/admin/categories', icon: <Building2 />, label: t('dashboard.sidebar.hostCategories') },
        { href: '/admin/users', icon: <Users />, label: t('dashboard.sidebar.users') },
        { href: '/admin/hall', icon: <University />, label: t('dashboard.sidebar.hall') },
        { href: '/admin/settings', icon: <Settings />, label: t('dashboard.sidebar.settings') }
    ];

    return (
      <div className='h-full flex flex-col'>
        {/* العنوان */}
        <div className='p-4 border-b'>
          <h1 className='text-xl font-bold'>{t('admin.sidebar.title', 'UniJoy Admin')}</h1>
        </div>

        {/* عناصر التنقل */}
        <nav className='flex-1 p-4 space-y-2'>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className='flex items-center gap-3 p-3 hover:bg-blue-700 rounded-lg'
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* قسم الخروج */}
        <div className='p-4 border-t'>
          <button className='w-full flex items-center gap-3 p-3 hover:bg-blue-700 rounded-lg'>
            <LogOut className='rtl:-scale-x-100 w-5 h-5' />
            <span onClick={handleLogout}>{t('common.logout', 'Logout')}</span>
          </button>
        </div>
      </div>
    );
};

export default AdminSidebar;