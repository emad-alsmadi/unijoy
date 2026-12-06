import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  Settings,
  Building2,
  University,
  User,
  Home,
} from 'lucide-react';

export const adminSidbarItems = [
  { href: '/admin/dashboard', icon: Home, label: 'admin.sidebar.home' },
  { href: '/admin/events', icon: CalendarCheck, label: 'admin.sidebar.events' },
  {
    href: '/admin/categories',
    icon: Building2,
    label: 'admin.sidebar.hostCategories',
  },
  { href: '/admin/users', icon: Users, label: 'admin.sidebar.users' },
  { href: '/admin/hall', icon: University, label: 'admin.sidebar.hall' },
  { href: '/admin/settings', icon: Settings, label: 'admin.sidebar.settings' },
];
export const hostSidbarItems = [
  { href: '/', icon: Home, label: 'admin.sidebar.home' },
  { href: '/host/events', icon: CalendarCheck, label: 'admin.sidebar.events' },
  {
    href: '/host/registered-users',
    icon: User,
    label: 'admin.sidebar.registeredUsers',
  },
];
