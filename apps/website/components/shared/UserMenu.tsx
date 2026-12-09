'use client';

import Link from 'next/link';
import { ChevronDown, LayoutDashboard, LogOut, Ticket, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Where each role lands (same targets as middleware.ts). */
export const ROLE_HOME: Record<string, string> = {
  admin: '/admin/dashboard',
  host: '/host/events',
  user: '/user/events',
};

export function initials(name?: string) {
  if (!name) return '؟';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '') || '؟';
}

type Props = {
  /** Show name + role next to the avatar (dashboard header on wide screens). */
  showName?: boolean;
  className?: string;
};

export function UserMenu({ showName = false, className }: Props) {
  const { userRole, detailsProfile, logout } = useAuth();
  const { t } = useI18n();
  const name = detailsProfile?.name;
  const roleLabel = userRole ? t(`common.${userRole}`, userRole) : '';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label={t('ui.accountMenu', 'Account menu')}
          className={cn(
            'group inline-flex items-center gap-2 rounded-full p-0.5 transition-colors',
            showName && 'pe-2 hover:bg-accent',
            'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            className,
          )}
        >
          <Avatar className='size-9 ring-2 ring-primary/20 transition group-hover:ring-primary/40'>
            <AvatarFallback className='bg-primary/10 text-sm font-semibold text-primary'>
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          {showName && (
            <>
              <span className='hidden min-w-0 text-start leading-tight sm:block'>
                <span className='block max-w-36 truncate text-sm font-medium'>
                  {name ?? '—'}
                </span>
                <span className='block text-xs text-muted-foreground'>
                  {userRole === 'host' && detailsProfile?.hostCategory
                    ? detailsProfile.hostCategory
                    : roleLabel}
                </span>
              </span>
              <ChevronDown className='hidden size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 sm:block' />
            </>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align='end' sideOffset={8} className='w-60'>
        <DropdownMenuLabel className='flex items-center gap-3 py-2'>
          <Avatar className='size-10'>
            <AvatarFallback className='bg-primary/10 font-semibold text-primary'>
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className='min-w-0'>
            <p className='truncate text-sm font-semibold'>{name ?? '—'}</p>
            <p className='truncate text-xs font-normal text-muted-foreground'>
              {detailsProfile?.email ?? roleLabel}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {userRole && (
            <DropdownMenuItem asChild>
              <Link href={ROLE_HOME[userRole] ?? '/'}>
                <LayoutDashboard />
                {userRole === 'user'
                  ? t('ui.myEvents', 'My events')
                  : t('common.dashboard', 'Dashboard')}
              </Link>
            </DropdownMenuItem>
          )}
          {userRole === 'user' && (
            <DropdownMenuItem asChild>
              <Link href='/events'>
                <Ticket />
                {t('ui.browseEvents', 'Browse events')}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href='/profile'>
              <User />
              {t('common.profile', 'Profile')}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive' onSelect={logout}>
          <LogOut className='rtl:-scale-x-100' />
          {t('common.logout', 'Logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default UserMenu;
