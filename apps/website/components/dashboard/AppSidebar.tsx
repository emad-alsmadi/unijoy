'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ExternalLink, LogOut, PlusCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { adminSidbarItems, hostSidbarItems } from '@/constants/navItems';
import Logo from '@/components/brand/Logo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/components/shared/UserMenu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';

export function AppSidebar() {
  const pathname = usePathname();
  const { t, dir } = useI18n();
  const { userRole, detailsProfile, logout } = useAuth();
  const { setOpenMobile, isMobile } = useSidebar();

  // The console is chosen by the URL (/admin vs /host); the cookie role arrives a tick later.
  const isAdmin = pathname.startsWith('/admin') || (!pathname.startsWith('/host') && userRole === 'admin');
  // Host's "home" entry points back to the public site; it is listed separately below.
  const items = (isAdmin ? adminSidbarItems : hostSidbarItems).filter((i) => i.href !== '/');
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Sidebar collapsible='icon' side={dir === 'rtl' ? 'right' : 'left'}>
      <SidebarHeader className='h-(--header-h) justify-center border-b border-sidebar-border px-3'>
        <div className='flex items-center gap-2 overflow-hidden'>
          <Logo href={isAdmin ? '/admin/dashboard' : '/host/events'} size='sm' withText={false} />
          <div className='min-w-0 leading-tight group-data-[collapsible=icon]:hidden'>
            <p dir='ltr' className='truncate text-start text-sm font-bold text-brand-gradient'>
              UniJoy
            </p>
            <p className='truncate text-xs text-muted-foreground'>
              {isAdmin
                ? t('ui.dashboard.adminConsole', 'Admin console')
                : t('ui.dashboard.hostConsole', 'Host console')}
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('ui.dashboard.menu', 'Menu')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const label = t(item.label);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive(item.href)}
                      tooltip={label}
                      className='h-10 data-[active=true]:bg-primary/10 data-[active=true]:text-primary'
                    >
                      <Link href={item.href} onClick={closeOnMobile}>
                        <item.icon />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Admins are confined to /admin/* by middleware.ts, so these are host-only. */}
        {!isAdmin && (
        <SidebarGroup>
          <SidebarGroupLabel>{t('ui.dashboard.quickActions', 'Quick actions')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === '/create'}
                  tooltip={t('ui.dashboard.newEvent', 'New event')}
                  className='h-10'
                >
                  <Link href='/create' onClick={closeOnMobile}>
                    <PlusCircle />
                    <span>{t('ui.dashboard.newEvent', 'New event')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={t('ui.dashboard.viewSite', 'View site')}
                  className='h-10'
                >
                  <Link href='/' onClick={closeOnMobile}>
                    <ExternalLink className='rtl:-scale-x-100' />
                    <span>{t('ui.dashboard.viewSite', 'View site')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarSeparator className='mx-0' />
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size='lg' tooltip={t('common.profile', 'Profile')}>
              <Link href='/profile' onClick={closeOnMobile}>
                <Avatar className='size-8 rounded-lg'>
                  <AvatarFallback className='rounded-lg bg-primary/10 text-xs font-semibold text-primary'>
                    {initials(detailsProfile?.name)}
                  </AvatarFallback>
                </Avatar>
                <span className='grid min-w-0 flex-1 text-start leading-tight'>
                  <span className='truncate text-sm font-medium'>{detailsProfile?.name ?? '—'}</span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {detailsProfile?.email ?? ''}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip={t('common.logout', 'Logout')}
              className='h-10 text-destructive hover:bg-destructive/10 hover:text-destructive'
            >
              <LogOut className='rtl:-scale-x-100' />
              <span>{t('common.logout', 'Logout')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export default AppSidebar;
