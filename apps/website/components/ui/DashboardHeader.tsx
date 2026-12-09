'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { adminSidbarItems, hostSidbarItems } from '@/constants/navItems';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { UserMenu } from '@/components/shared/UserMenu';
import { SearchCommand, type QuickLink } from '@/components/shared/SearchCommand';

/** Translation key + English fallback for each known URL segment. */
const SEGMENTS: Record<string, [string, string]> = {
  admin: ['ui.dashboard.adminConsole', 'Admin console'],
  host: ['ui.dashboard.hostConsole', 'Host console'],
  dashboard: ['ui.dashboard.overview', 'Overview'],
  events: ['admin.sidebar.events', 'Events'],
  categories: ['admin.sidebar.hostCategories', 'Host categories'],
  users: ['admin.sidebar.users', 'Users'],
  hall: ['admin.sidebar.hall', 'Halls'],
  settings: ['admin.sidebar.settings', 'Settings'],
  'registered-users': ['admin.sidebar.registeredUsers', 'Registered users'],
  'check-in': ['ui.dashboard.checkIn', 'Check-in'],
  edit: ['common.edit', 'Edit'],
};

function useCrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();
  const parts = pathname.split('/').filter(Boolean);
  return parts.map((seg, i) => {
    const href = '/' + parts.slice(0, i + 1).join('/');
    const known = SEGMENTS[seg];
    const label = known ? t(known[0], known[1]) : t('ui.dashboard.details', 'Details');
    return { href, label };
  });
}

type DashboardHeaderProps = {
  /** Kept for backwards compatibility with older layouts; the sidebar state now lives in SidebarProvider. */
  sidebarOpen?: boolean;
  setSidebarOpen?: (open: boolean) => void;
};

const DashboardHeader = (_props: DashboardHeaderProps) => {
  const { userRole } = useAuth();
  const { t } = useI18n();
  const crumbs = useCrumbs();

  const items = userRole === 'admin' ? adminSidbarItems : hostSidbarItems;
  const links: QuickLink[] = items.map((i) => ({ href: i.href, label: t(i.label), icon: i.icon }));

  return (
    <header className='sticky top-0 z-30 flex h-(--header-h) shrink-0 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 sm:px-4'>
      <SidebarTrigger
        className='size-9 rounded-full'
        aria-label={t('common.openSidebar', 'Open sidebar')}
      />
      <Separator orientation='vertical' className='me-1 data-[orientation=vertical]:h-5' />

      <Breadcrumb className='min-w-0 flex-1'>
        <BreadcrumbList className='flex-nowrap'>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <Fragment key={c.href}>
                <BreadcrumbItem className={last ? 'min-w-0' : 'hidden md:inline-flex'}>
                  {last ? (
                    <BreadcrumbPage className='truncate font-semibold'>{c.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={c.href}>{c.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!last && (
                  <BreadcrumbSeparator className='hidden md:block rtl:[&>svg]:rotate-180' />
                )}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>

      <div className='flex items-center gap-1'>
        <SearchCommand links={links} searchEvents={false} wide className='hidden md:inline-flex' />
        <SearchCommand links={links} searchEvents={false} className='md:hidden' />
        <ThemeToggle />
        <LanguageSwitcher className='hidden sm:inline-flex' />
        <Separator orientation='vertical' className='mx-1 hidden data-[orientation=vertical]:h-5 sm:block' />
        <UserMenu showName />
      </div>
    </header>
  );
};

export default DashboardHeader;
