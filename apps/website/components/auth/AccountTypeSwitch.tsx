'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Building2, GraduationCap } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';

/** Segmented switch between the student and host sign-up forms. */
export function AccountTypeSwitch({ current }: { current: 'user' | 'host' }) {
  const { t } = useI18n();
  const options = [
    { key: 'user', href: '/auth/signup/user', icon: GraduationCap, label: t('ui.auth.student', 'Student') },
    { key: 'host', href: '/auth/signup/host', icon: Building2, label: t('ui.auth.host', 'Host') },
  ] as const;

  return (
    <nav
      aria-label={t('ui.auth.accountType', 'Account type')}
      className='mb-8 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1'
    >
      {options.map((o) => {
        const active = o.key === current;
        return (
          <Link
            key={o.key}
            href={o.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId='account-type-pill'
                className='absolute inset-0 rounded-lg bg-background shadow-sm ring-1 ring-border'
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <o.icon className='relative size-4' />
            <span className='relative'>{o.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
