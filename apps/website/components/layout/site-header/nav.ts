import {
  Building2,
  CalendarDays,
  Home,
  Info,
  LayoutGrid,
  Mail,
  type LucideIcon,
} from 'lucide-react';

export type NavLink = {
  href: string;
  /** Translation key (falls back to `fallback`). */
  key: string;
  fallback: string;
  icon: LucideIcon;
  /** Short description shown in the "Explore" menu and the mobile drawer. */
  descKey?: string;
  descFallback?: string;
};

export const PRIMARY_NAV: NavLink[] = [
  { href: '/', key: 'links.home', fallback: 'Home', icon: Home },
  { href: '/events', key: 'ui.nav.events', fallback: 'Events', icon: CalendarDays },
];

/** Grouped under the "Explore" dropdown on desktop. */
export const EXPLORE_NAV: NavLink[] = [
  {
    href: '/categories',
    key: 'links.categories',
    fallback: 'Categories',
    icon: LayoutGrid,
    descKey: 'ui.nav.categoriesDesc',
    descFallback: 'Faculties, clubs and organisers hosting events',
  },
  {
    href: '/halls',
    key: 'links.halls',
    fallback: 'Halls',
    icon: Building2,
    descKey: 'ui.nav.hallsDesc',
    descFallback: 'Venues on campus and their capacity',
  },
];

export const SECONDARY_NAV: NavLink[] = [
  { href: '/about', key: 'links.about', fallback: 'About', icon: Info },
  { href: '/contact', key: 'links.contact', fallback: 'Contact', icon: Mail },
];

export const ALL_NAV = [...PRIMARY_NAV, ...EXPLORE_NAV, ...SECONDARY_NAV];

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
