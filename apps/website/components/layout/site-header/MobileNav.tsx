'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronLeft, LogIn, Menu, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import Logo from '@/components/brand/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ROLE_HOME } from '@/components/shared/UserMenu';
import { ALL_NAV, isActive } from './nav';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t, dir } = useI18n();
  const { token, userRole } = useAuth();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type='button'
          aria-label={t('ui.openMenu', 'Open menu')}
          className='inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:hidden'
        >
          <Menu className='size-5' />
        </button>
      </SheetTrigger>
      {/* The drawer opens from the reading-start edge: right in Arabic, left in English. */}
      <SheetContent
        side={dir === 'rtl' ? 'right' : 'left'}
        className='flex w-[85vw] max-w-sm flex-col gap-0 p-0'
      >
        <SheetHeader className='border-b border-border p-4'>
          <SheetTitle asChild>
            <div onClick={() => setOpen(false)}>
              <Logo size='sm' />
            </div>
          </SheetTitle>
          <SheetDescription className='sr-only'>
            {t('ui.mainNavigation', 'Main navigation')}
          </SheetDescription>
        </SheetHeader>

        <nav className='flex-1 overflow-y-auto p-3' aria-label={t('ui.mainNavigation', 'Main navigation')}>
          <ul className='flex flex-col gap-1'>
            {ALL_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors',
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-foreground hover:bg-accent',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-9 items-center justify-center rounded-lg transition-colors',
                        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <item.icon className='size-[18px]' />
                    </span>
                    <span className='flex-1'>
                      {t(item.key, item.fallback)}
                      {item.descKey && (
                        <span className='block text-xs font-normal text-muted-foreground'>
                          {t(item.descKey, item.descFallback)}
                        </span>
                      )}
                    </span>
                    <ChevronLeft className='size-4 text-muted-foreground ltr:rotate-180' />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className='space-y-3 border-t border-border p-4'>
          <div className='flex items-center justify-between rounded-xl bg-muted/60 px-3 py-1.5'>
            <span className='text-sm text-muted-foreground'>{t('ui.preferences', 'Preferences')}</span>
            <div className='flex items-center gap-1'>
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>
          <Separator />
          {token && userRole ? (
            <Button asChild className='h-11 w-full rounded-xl'>
              <Link href={ROLE_HOME[userRole] ?? '/'} onClick={() => setOpen(false)}>
                {userRole === 'user' ? t('ui.myEvents', 'My events') : t('common.dashboard', 'Dashboard')}
              </Link>
            </Button>
          ) : (
            <div className='grid grid-cols-2 gap-2'>
              <Button asChild variant='outline' className='h-11 rounded-xl'>
                <Link href='/auth/login' onClick={() => setOpen(false)}>
                  <LogIn className='rtl:-scale-x-100' />
                  {t('common.login', 'Log in')}
                </Link>
              </Button>
              <Button asChild className='h-11 rounded-xl'>
                <Link href='/auth/signup/user' onClick={() => setOpen(false)}>
                  <UserPlus />
                  {t('ui.signUp', 'Sign up')}
                </Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default MobileNav;
