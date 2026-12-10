'use client';
import { motion } from 'framer-motion';
import { QrCode, Search, Ticket } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { SectionHeading } from '@/components/shared/SectionHeading';

/** Three-step explainer of how a student uses UniJoy. */
export default function HowItWorks() {
  const { t } = useI18n();
  const steps = [
    { icon: Search, title: t('ui.home.step1Title', 'Discover'), text: t('ui.home.step1Text', 'Browse events by date, category and venue, or search for what you like.') },
    { icon: Ticket, title: t('ui.home.step2Title', 'Book'), text: t('ui.home.step2Text', 'Register in a tap — free events instantly, paid ones with a secure checkout.') },
    { icon: QrCode, title: t('ui.home.step3Title', 'Show your QR'), text: t('ui.home.step3Text', 'Your ticket lives in "My events". The host scans it at the door.') },
  ];
  return (
    <section className='border-y border-border bg-muted/40 py-16 sm:py-20'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
        <SectionHeading
          eyebrow={t('ui.home.howEyebrow', 'How it works')}
          title={t('ui.home.howTitle', 'From discovery to the front door')}
        />
        <ol className='relative grid gap-6 md:grid-cols-3'>
          {/* connector line on wide screens */}
          <span aria-hidden className='absolute inset-x-[16%] top-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block' />
          {steps.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className='relative rounded-2xl border border-border bg-card p-6 text-center shadow-xs'
            >
              <span className='relative mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25'>
                <s.icon className='size-7' />
                <span className='absolute -end-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 border-card bg-foreground text-xs font-bold text-background'>
                  {i + 1}
                </span>
              </span>
              <h3 className='mt-5 text-lg font-semibold'>{s.title}</h3>
              <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>{s.text}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
