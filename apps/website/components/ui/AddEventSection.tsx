'use client';
import Link from 'next/link';
import { CalendarPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';

/** Call to action for signed-in hosts to publish an event. */
export default function AddEventSection() {
  const { userRole } = useAuth();
  const { t } = useI18n();
  if (userRole !== 'host') return null;

  return (
    <section className='bg-background py-16'>
      <div className='mx-auto max-w-5xl px-4 sm:px-6'>
        <div className='relative overflow-hidden rounded-3xl bg-brand-gradient p-8 text-center text-white shadow-xl sm:p-12'>
          <div aria-hidden className='bg-grid absolute inset-0 text-white opacity-15' />
          <div className='relative'>
            <h2 className='text-2xl font-bold sm:text-3xl'>
              {t('addEvent.title', 'Want to Host a University Event?')}
            </h2>
            <p className='mx-auto mt-3 max-w-xl text-white/85'>
              {t('addEvent.description', 'Share your idea and let the whole campus know about it!')}
            </p>
            <Button asChild size='lg' className='mt-7 h-12 rounded-full bg-white px-7 text-primary hover:bg-white/90'>
              <Link href='/create'>
                <CalendarPlus />
                {t('addEvent.button', 'Add Your Event')}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
