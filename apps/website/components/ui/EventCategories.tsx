'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarDays,
  Code,
  Gamepad,
  Microscope,
  Mic2,
  Music,
  PartyPopper,
  Theater,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { SectionHeading } from '@/components/shared/SectionHeading';

type Interest = { icon: LucideIcon; key: string; label: string; tint: string };

// Tints use the chart tokens so they follow light / dark mode.
const INTERESTS: Interest[] = [
  { icon: Music, key: 'musicEvents', label: 'Music Events', tint: 'text-chart-1 bg-chart-1/10' },
  { icon: Code, key: 'coding', label: 'Coding', tint: 'text-chart-2 bg-chart-2/10' },
  { icon: Microscope, key: 'science', label: 'Science', tint: 'text-chart-3 bg-chart-3/10' },
  { icon: Theater, key: 'cultural', label: 'Cultural', tint: 'text-chart-4 bg-chart-4/10' },
  { icon: Mic2, key: 'conferences', label: 'Conferences', tint: 'text-chart-5 bg-chart-5/10' },
  { icon: CalendarDays, key: 'workshops', label: 'Workshops', tint: 'text-chart-1 bg-chart-1/10' },
  { icon: PartyPopper, key: 'annualCelebration', label: 'Annual Celebration', tint: 'text-chart-4 bg-chart-4/10' },
  { icon: Gamepad, key: 'games', label: 'Games', tint: 'text-chart-2 bg-chart-2/10' },
];

export default function EventCategories() {
  const { t } = useI18n();
  return (
    <section className='bg-background py-16 sm:py-20'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
        <SectionHeading
          eyebrow={t('ui.home.interestsEyebrow', 'Something for everyone')}
          title={t('ui.home.interestsTitle', 'What are you into?')}
          description={t('ui.home.interestsText', 'From live music to hackathons — campus life has a lot going on.')}
        />
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4'>
          {INTERESTS.map((it, i) => (
            <motion.div
              key={it.key}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.04, duration: 0.35 }}
            >
              <Link
                href='/events'
                className='group flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:p-5'
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${it.tint}`}>
                  <it.icon className='size-5' />
                </span>
                <span className='flex-1 text-sm font-semibold text-foreground sm:text-base'>
                  {t(`eventCategories.${it.key}`, it.label)}
                </span>
                <ArrowLeft className='size-4 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 ltr:rotate-180' />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
