'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CalendarPlus, QrCode, Sparkles, Ticket, Users } from 'lucide-react';
import bgHome from '@/public/bg-home.png';
import slide0 from '@/public/bg-0.png';
import slide1 from '@/public/bg-10.png';
import slide2 from '@/public/bg-9.png';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { SearchCommand } from '@/components/shared/SearchCommand';
import { ALL_NAV } from '@/components/layout/site-header/nav';

const SLIDES = [slide0, slide1, slide2];

/** Cross-fading photo card on the visual side of the hero. */
function HeroGallery() {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 4500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className='relative mx-auto w-full max-w-xl'>
      <div className='relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/20 bg-white/5 shadow-2xl shadow-black/30 ring-1 ring-white/10'>
        <AnimatePresence initial={false}>
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className='absolute inset-0'
          >
            <Image
              src={SLIDES[i]}
              alt={t('common.slideN', 'Slide {n}', { n: i + 1 })}
              fill
              sizes='(min-width: 1024px) 40vw, 90vw'
              className='object-cover'
              priority={i === 0}
            />
          </motion.div>
        </AnimatePresence>
        <div className='absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent' />
        <div className='absolute bottom-4 start-1/2 flex -translate-x-1/2 gap-1.5 rtl:translate-x-1/2'>
          {SLIDES.map((_, n) => (
            <button
              key={n}
              type='button'
              onClick={() => setI(n)}
              aria-label={t('common.slideN', 'Slide {n}', { n: n + 1 })}
              aria-current={n === i}
              className={`h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`}
            />
          ))}
        </div>
      </div>

      {/* Floating feature chips (what the platform does — no invented numbers) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className='absolute -start-4 top-8 hidden items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 pe-4 shadow-lg backdrop-blur sm:flex'
      >
        <span className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
          <QrCode className='size-5' />
        </span>
        <span className='text-sm font-semibold text-foreground'>{t('ui.home.chipQr', 'QR tickets')}</span>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className='absolute -end-4 bottom-10 hidden items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 pe-4 shadow-lg backdrop-blur sm:flex'
      >
        <span className='flex size-10 items-center justify-center rounded-xl bg-success/10 text-success'>
          <Users className='size-5' />
        </span>
        <span className='text-sm font-semibold text-foreground'>{t('ui.home.chipWaitlist', 'Smart waitlist')}</span>
      </motion.div>
    </div>
  );
}

export const HeroSection = () => {
  const { userRole } = useAuth();
  const { t } = useI18n();
  const quickLinks = ALL_NAV.map((n) => ({ href: n.href, label: t(n.key, n.fallback), icon: n.icon }));

  return (
    <section className='relative isolate overflow-hidden'>
      {/* Background: photo + brand gradient + dotted grid */}
      <Image
        src={bgHome}
        alt=''
        fill
        priority
        sizes='100vw'
        className='-z-20 object-cover'
      />
      <div aria-hidden className='absolute inset-0 -z-10 bg-brand-gradient opacity-[0.9]' />
      <div aria-hidden className='bg-grid absolute inset-0 -z-10 text-white opacity-[0.15]' />
      <div aria-hidden className='absolute -top-40 start-1/4 -z-10 size-[32rem] rounded-full bg-white/10 blur-3xl' />

      <div className='mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pt-20 lg:pb-28'>
        <div className='text-white'>
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide backdrop-blur sm:text-sm'
          >
            <Sparkles className='size-4' />
            {t('hero.premium', 'PREMIUM EVENT EXPERIENCE')}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.5 }}
            className='mt-6 text-4xl leading-[1.15] font-extrabold tracking-tight sm:text-5xl lg:text-6xl'
          >
            {t('hero.title', 'Create Unforgettable')}{' '}
            <span className='bg-gradient-to-r from-white via-violet-100 to-sky-200 bg-clip-text text-transparent'>
              {t('hero.universityEvents', 'University Events')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.18 }}
            className='mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg'
          >
            {t(
              'hero.description',
              'Discover, host, and celebrate campus life. From concerts and hackathons to cultural nights — UniJoy brings your university together.',
            )}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className='mt-8 max-w-xl'
          >
            <SearchCommand links={quickLinks} hero hotkey={false} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.38 }}
            className='mt-6 flex flex-wrap items-center gap-3'
          >
            <Button asChild size='lg' className='h-12 rounded-full bg-white px-6 text-primary shadow-lg hover:bg-white/90'>
              <Link href='/events'>
                <Ticket />
                {t('hero.explore', 'Explore Events')}
                <ArrowLeft className='ltr:rotate-180' />
              </Link>
            </Button>
            {userRole === 'host' ? (
              <Button
                asChild
                size='lg'
                variant='outline'
                className='h-12 rounded-full border-white/30 bg-white/10 px-6 text-white backdrop-blur hover:bg-white/20 hover:text-white'
              >
                <Link href='/create'>
                  <CalendarPlus />
                  {t('hero.create', 'Create Event')}
                </Link>
              </Button>
            ) : !userRole ? (
              <Button
                asChild
                size='lg'
                variant='outline'
                className='h-12 rounded-full border-white/30 bg-white/10 px-6 text-white backdrop-blur hover:bg-white/20 hover:text-white'
              >
                <Link href='/auth/signup/host'>{t('ui.footer.becomeHost', 'Become a host')}</Link>
              </Button>
            ) : null}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className='hidden md:block'
        >
          <HeroGallery />
        </motion.div>
      </div>

      {/* Soft fade into the page background */}
      <div aria-hidden className='absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-background' />
    </section>
  );
};
