'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarCheck2, QrCode, ShieldCheck, Sparkles, Ticket, Users } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import Logo from '@/components/brand/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

/**
 * Full-screen frame for every /auth/* page — no site header, sidebar or footer.
 * Desktop: brand panel (start side) + form panel. Mobile: form only, with a compact top bar.
 */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/auth/admin');
  const isHost = pathname.startsWith('/auth/signup/host');

  const features = isAdmin
    ? [
        { icon: ShieldCheck, text: t('ui.auth.adminFeature1', 'Review and approve events and hosts') },
        { icon: Users, text: t('ui.auth.adminFeature2', 'Manage users, halls and categories') },
        { icon: CalendarCheck2, text: t('ui.auth.adminFeature3', 'Follow activity across the platform') },
      ]
    : isHost
      ? [
          { icon: CalendarCheck2, text: t('ui.auth.hostFeature1', 'Publish events in minutes') },
          { icon: Ticket, text: t('ui.auth.hostFeature2', 'Free or paid tickets with invoices') },
          { icon: QrCode, text: t('ui.auth.hostFeature3', 'Check guests in with a phone camera') },
        ]
      : [
          { icon: Sparkles, text: t('ui.auth.feature1', 'Discover what is happening on campus') },
          { icon: Ticket, text: t('ui.auth.feature2', 'Book a seat and keep your QR ticket') },
          { icon: Users, text: t('ui.auth.feature3', 'Join the waitlist when an event is full') },
        ];

  return (
    <div className='grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]'>
      {/* Brand panel */}
      <aside className='relative hidden overflow-hidden text-white lg:flex lg:flex-col'>
        <Image
          src='/bg-login.png'
          alt=''
          fill
          priority
          sizes='50vw'
          className='object-cover'
        />
        <div
          aria-hidden
          className={
            isAdmin
              ? 'absolute inset-0 bg-gradient-to-br from-slate-950/95 via-slate-900/90 to-indigo-950/85'
              : 'absolute inset-0 bg-brand-gradient opacity-[0.88]'
          }
        />
        <div aria-hidden className='bg-grid absolute inset-0 text-white opacity-20' />
        <div
          aria-hidden
          className='absolute -end-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl'
        />

        <div className='relative z-10 flex flex-1 flex-col p-10 xl:p-14'>
          <Logo inverted size='md' />

          <div className='my-auto max-w-md py-12'>
            {isAdmin && (
              <span className='mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur'>
                <ShieldCheck className='size-3.5' />
                {t('ui.auth.adminBadge', 'Restricted area')}
              </span>
            )}
            <h2 className='text-4xl leading-tight font-bold xl:text-5xl'>
              {isAdmin
                ? t('ui.auth.adminHeadline', 'UniJoy admin console')
                : isHost
                  ? t('ui.auth.hostHeadline', 'Bring your audience to campus')
                  : t('ui.auth.headline', 'Campus life, all in one place')}
            </h2>
            <p className='mt-4 text-lg text-white/80'>
              {isAdmin
                ? t('ui.auth.adminSubline', 'Sign in with an administrator account to continue.')
                : t('ui.auth.subline', 'Concerts, workshops, hackathons and cultural nights — find them, book them, host them.')}
            </p>

            <ul className='mt-10 space-y-4'>
              {features.map((f, i) => (
                <motion.li
                  key={f.text}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
                  className='flex items-center gap-3'
                >
                  <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 backdrop-blur'>
                    <f.icon className='size-5' />
                  </span>
                  <span className='text-white/90'>{f.text}</span>
                </motion.li>
              ))}
            </ul>
          </div>

          <p className='text-sm text-white/60'>
            © {new Date().getFullYear()} UniJoy
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <div className='relative flex min-h-dvh flex-col bg-background'>
        <div
          aria-hidden
          className='pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-primary/[0.07] to-transparent'
        />
        <header className='relative z-10 flex h-16 items-center justify-between gap-2 px-4 sm:px-8'>
          <div className='lg:invisible'>
            <Logo size='sm' />
          </div>
          <div className='flex items-center gap-1'>
            <ThemeToggle />
            <LanguageSwitcher />
            <Link
              href='/'
              className='ms-1 hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex'
            >
              {t('common.backToHome', 'Back to home')}
              <ArrowRight className='size-4 rtl:rotate-180' />
            </Link>
          </div>
        </header>

        <main id='main' className='relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-8'>
          {/* Re-keyed per route so each auth screen fades in. */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className={isHost ? 'w-full max-w-xl' : 'w-full max-w-md'}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
