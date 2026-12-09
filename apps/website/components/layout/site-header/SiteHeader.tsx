'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import Logo from '@/components/brand/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu';
import { UserMenu } from '@/components/shared/UserMenu';
import { SearchCommand, type QuickLink } from '@/components/shared/SearchCommand';
import { MobileNav } from './MobileNav';
import { ALL_NAV, EXPLORE_NAV, PRIMARY_NAV, SECONDARY_NAV, isActive, type NavLink } from './nav';

function DesktopLink({ item, pathname }: { item: NavLink; pathname: string }) {
  const { t } = useI18n();
  const active = isActive(pathname, item.href);
  return (
    <NavigationMenuItem>
      <NavigationMenuLink asChild active={active}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative inline-flex h-9 flex-row items-center rounded-full px-3.5 text-sm font-medium transition-colors',
            active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {active && (
            <motion.span
              layoutId='site-nav-pill'
              className='absolute inset-0 -z-10 rounded-full bg-primary/10'
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            />
          )}
          {t(item.key, item.fallback)}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { token, userRole } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useEffect(() => setMounted(true), []);
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8));

  const exploreActive = EXPLORE_NAV.some((i) => isActive(pathname, i.href));
  const quickLinks: QuickLink[] = ALL_NAV.map((i) => ({
    href: i.href,
    label: t(i.key, i.fallback),
    icon: i.icon,
  }));

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-[background-color,border-color,box-shadow] duration-300',
        scrolled
          ? 'border-border bg-background/80 shadow-sm backdrop-blur-xl supports-[backdrop-filter]:bg-background/70'
          : 'border-transparent bg-background',
      )}
    >
      <a
        href='#main'
        className='sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground'
      >
        {t('ui.skipToContent', 'Skip to content')}
      </a>
      <div className='mx-auto flex h-(--header-h) max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-1'>
          <MobileNav />
          <Logo priority />
        </div>

        {/* Desktop navigation */}
        <NavigationMenu viewport={false} className='mx-auto hidden lg:flex'>
          <NavigationMenuList className='gap-0.5'>
            {PRIMARY_NAV.map((item) => (
              <DesktopLink key={item.href} item={item} pathname={pathname} />
            ))}
            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn(
                  'h-9 rounded-full bg-transparent px-3.5 text-sm font-medium',
                  exploreActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('ui.nav.explore', 'Explore')}
              </NavigationMenuTrigger>
              <NavigationMenuContent className='md:w-[420px]'>
                <ul className='grid gap-1 p-1'>
                  {EXPLORE_NAV.map((item) => (
                    <li key={item.href}>
                      <NavigationMenuLink asChild active={isActive(pathname, item.href)}>
                        <Link
                          href={item.href}
                          className='flex flex-row items-start gap-3 rounded-lg p-3 data-[active=true]:bg-accent'
                        >
                          <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                            <item.icon className='size-5' />
                          </span>
                          <span>
                            <span className='block text-sm font-semibold text-foreground'>
                              {t(item.key, item.fallback)}
                            </span>
                            <span className='mt-0.5 block text-xs leading-relaxed text-muted-foreground'>
                              {t(item.descKey!, item.descFallback)}
                            </span>
                          </span>
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            {SECONDARY_NAV.map((item) => (
              <DesktopLink key={item.href} item={item} pathname={pathname} />
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Actions */}
        <div className='ms-auto flex items-center gap-1 lg:ms-0'>
          <SearchCommand links={quickLinks} />
          <ThemeToggle className='hidden sm:inline-flex' />
          <LanguageSwitcher className='hidden sm:inline-flex' />
          <div className='ms-1 flex items-center gap-2'>
            {!mounted ? (
              <Skeleton className='h-9 w-24 rounded-full sm:w-44' />
            ) : token && userRole ? (
              <UserMenu />
            ) : (
              <>
                <Button
                  asChild
                  variant='ghost'
                  className='hidden h-9 rounded-full px-4 sm:inline-flex'
                >
                  <Link href='/auth/login'>{t('common.login', 'Log in')}</Link>
                </Button>
                <Button
                  asChild
                  className='h-9 rounded-full px-4 shadow-sm shadow-primary/25'
                >
                  <Link href='/auth/signup/user'>{t('ui.signUp', 'Sign up')}</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default SiteHeader;
