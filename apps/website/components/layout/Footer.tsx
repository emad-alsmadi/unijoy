'use client';

import Link from 'next/link';
import { ArrowUpLeft, Facebook, Instagram, MapPin, Twitter } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';

const MAPS_URL = 'https://maps.google.com/?q=Damascus,Syria';

const SOCIAL = [
  { href: 'https://twitter.com', label: 'X / Twitter', icon: Twitter },
  { href: 'https://facebook.com', label: 'Facebook', icon: Facebook },
  { href: 'https://instagram.com', label: 'Instagram', icon: Instagram },
];

const Footer = () => {
  const { t } = useI18n();

  const columns = [
    {
      title: t('ui.footer.explore', 'Explore'),
      links: [
        { href: '/events', label: t('ui.nav.events', 'Events') },
        { href: '/categories', label: t('links.categories', 'Categories') },
        { href: '/halls', label: t('links.halls', 'Halls') },
      ],
    },
    {
      title: t('ui.footer.platform', 'UniJoy'),
      links: [
        { href: '/about', label: t('links.about', 'About') },
        { href: '/contact', label: t('links.contact', 'Contact') },
        { href: '/auth/signup/host', label: t('ui.footer.becomeHost', 'Become a host') },
      ],
    },
    {
      title: t('ui.footer.account', 'Account'),
      links: [
        { href: '/auth/login', label: t('common.login', 'Log in') },
        { href: '/auth/signup/user', label: t('ui.signUp', 'Sign up') },
        { href: '/profile', label: t('common.profile', 'Profile') },
      ],
    },
  ];

  return (
    <footer className='relative mt-auto overflow-hidden border-t border-border bg-card'>
      {/* Soft brand glow along the top edge */}
      <div
        aria-hidden
        className='pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 max-w-3xl rounded-full bg-primary/10 blur-3xl'
      />

      <div className='relative mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8'>
        {/* Host CTA */}
        <div className='mb-12 flex flex-col items-start justify-between gap-5 rounded-2xl bg-brand-gradient p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8'>
          <div>
            <h2 className='text-xl font-bold sm:text-2xl'>
              {t('ui.footer.ctaTitle', 'Hosting an event on campus?')}
            </h2>
            <p className='mt-1 text-sm text-white/80 sm:text-base'>
              {t('ui.footer.ctaText', 'Publish it on UniJoy, sell tickets and check guests in with QR codes.')}
            </p>
          </div>
          <Button
            asChild
            size='lg'
            className='h-11 shrink-0 rounded-full bg-white px-6 text-primary hover:bg-white/90'
          >
            <Link href='/auth/signup/host'>
              {t('ui.footer.becomeHost', 'Become a host')}
              <ArrowUpLeft className='ltr:-scale-x-100' />
            </Link>
          </Button>
        </div>

        <div className='grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]'>
          <div className='max-w-sm'>
            <Logo />
            <p className='mt-4 text-sm leading-relaxed text-muted-foreground'>
              {t('ui.footer.about', 'UniJoy is the events platform for university life: discover, book and host campus events in one place.')}
            </p>
            <a
              href={MAPS_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary'
            >
              <MapPin className='size-4 text-primary' />
              {t('footer.location')}
            </a>
            <div className='mt-5 flex gap-2'>
              {SOCIAL.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label={s.label}
                  className='inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary'
                >
                  <s.icon className='size-4' />
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className='text-sm font-semibold text-foreground'>{col.title}</h3>
              <ul className='mt-4 space-y-2.5'>
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className='text-sm text-muted-foreground transition-colors hover:text-primary'
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className='mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row'>
          <p>
            {t('ui.footer.copyright', '© {year} UniJoy. All rights reserved.', {
              year: new Date().getFullYear(),
            })}
          </p>
          <p>{t('ui.footer.madeFor', 'Made for students, by students.')}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
