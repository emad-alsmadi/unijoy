'use client';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building,
  CalendarCheck2,
  CalendarDays,
  Clock,
  Layers,
  MapPin,
  ScanLine,
  Ticket,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { EventCategory } from '@/types';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/context/AuthContext';
import { apiAssetUrl } from '@/lib/assets';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/lib/utils';
import RegistrationPanel from '@/components/events/RegistrationPanel';

const STATUS_TONE: Record<string, string> = {
  approved: 'bg-success text-success-foreground',
  pending: 'bg-warning text-warning-foreground',
  rejected: 'bg-destructive text-white',
  upcoming: 'bg-info text-info-foreground',
  past: 'bg-muted text-muted-foreground',
};

function SummaryRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: React.ReactNode }) {
  return (
    <div className='flex items-start gap-3'>
      <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
        <Icon className='size-[18px]' />
      </span>
      <div className='min-w-0'>
        <p className='text-xs text-muted-foreground'>{label}</p>
        <p className='font-semibold break-words'>{value}</p>
      </div>
    </div>
  );
}

const EventDetails = ({ event, userRole }: { event: EventCategory; userRole: UserRole }) => {
  const { t } = useI18n();
  const fmt = useFormat();
  const src = apiAssetUrl(event?.image);
  const hostName =
    (typeof event.host === 'string' ? undefined : event.host?.name) || undefined;
  const price = event.price === 0 || event.price == null ? t('events.freeLabel', 'FREE') : `${event.price} UE`;

  return (
    <div className='bg-background pb-16'>
      {/* Hero */}
      <section className='relative isolate h-72 overflow-hidden sm:h-96'>
        <Image src={src} alt={event.title} fill priority sizes='100vw' className='-z-10 object-cover' />
        <div aria-hidden className='absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/40 to-black/10' />
        <div className='mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-10 text-white sm:px-6 lg:px-8'>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <div className='mb-3 flex flex-wrap items-center gap-2'>
              {event.category?.name && (
                <span className='rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25 backdrop-blur'>
                  {event.category.name}
                </span>
              )}
              {event.status && (
                <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', STATUS_TONE[event.status] ?? 'bg-muted text-muted-foreground')}>
                  {t(`eventCard.status_${event.status}`, String(event.status))}
                </span>
              )}
            </div>
            <h1 className='max-w-3xl text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-5xl'>
              {event.title}
            </h1>
            <p className='mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/85 sm:text-base'>
              <span className='inline-flex items-center gap-1.5'>
                <CalendarDays className='size-4' />
                {fmt.date(event.date || event.startDate)}
              </span>
              <span className='inline-flex items-center gap-1.5'>
                <MapPin className='size-4' />
                {event.location}
              </span>
            </p>
          </motion.div>
        </div>
      </section>

      <div className='mx-auto grid max-w-7xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8'>
        {/* Main column */}
        <div className='min-w-0 space-y-8'>
          <section className='rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8'>
            <h2 className='text-lg font-semibold'>{t('ui.event.about', 'About this event')}</h2>
            <p dir='auto' className='mt-3 leading-relaxed whitespace-pre-line text-muted-foreground'>
              {event.description}
            </p>
          </section>

          {userRole === 'user' && (
            <div id='booking' className='scroll-mt-24'>
              <RegistrationPanel event={event} />
            </div>
          )}

          {userRole === 'host' && (
            <section className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-6'>
              <div>
                <h2 className='text-lg font-semibold'>{t('checkIn.title', 'Check-in at the door')}</h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {t('checkIn.subtitle', 'Scan or type attendee ticket codes.')}
                </p>
              </div>
              <Button asChild className='h-11 rounded-xl'>
                <Link href={`/host/events/${event._id}/check-in`}>
                  <ScanLine aria-hidden />
                  {t('checkIn.open', 'Open check-in')}
                </Link>
              </Button>
            </section>
          )}

          <section className='rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8'>
            <h2 className='text-lg font-semibold'>{t('eventDetails.moreDetails', 'More Details')}</h2>
            <dl className='mt-5 grid gap-5 sm:grid-cols-2'>
              <SummaryRow
                icon={Building}
                label={t('common.hall', 'Hall')}
                value={event.hall?.name || t('eventDetails.notSpecified', 'Not specified')}
              />
              <SummaryRow
                icon={Layers}
                label={t('common.category', 'Category')}
                value={event.category?.name || t('eventDetails.uncategorized', 'Uncategorized')}
              />
              {hostName && <SummaryRow icon={UserCircle} label={t('common.host', 'Host')} value={hostName} />}
              <SummaryRow icon={CalendarCheck2} label={t('ui.event.starts', 'Starts')} value={fmt.date(event.startDate)} />
              <SummaryRow icon={CalendarCheck2} label={t('ui.event.ends', 'Ends')} value={fmt.date(event.endDate)} />
            </dl>
            <p className='mt-6 border-t border-border pt-4 text-xs text-muted-foreground'>
              {t('eventDetails.createdAt', 'Created at: {value}', { value: fmt.dateTime(event.createdAt) })}
              {' · '}
              {t('eventDetails.updatedAt', 'Updated at: {value}', { value: fmt.dateTime(event.updatedAt) })}
            </p>
          </section>
        </div>

        {/* Sticky summary */}
        <aside className='lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:h-fit'>
          <div className='overflow-hidden rounded-2xl border border-border bg-card shadow-sm'>
            <div className='bg-brand-gradient px-6 py-5 text-white'>
              <p className='text-xs text-white/75'>{t('common.price', 'Price')}</p>
              <p className='text-3xl font-extrabold'>{price}</p>
            </div>
            <div className='space-y-5 p-6'>
              <SummaryRow icon={CalendarDays} label={t('common.date', 'Date')} value={fmt.date(event.date || event.startDate)} />
              {event.time && <SummaryRow icon={Clock} label={t('common.time', 'Time')} value={event.time} />}
              <SummaryRow icon={MapPin} label={t('common.location', 'Location')} value={event.location} />
              <SummaryRow icon={Users} label={t('common.capacity', 'Capacity')} value={event.capacity} />
              {userRole === 'user' && (
                <Button asChild size='lg' className='h-12 w-full rounded-xl text-base font-semibold'>
                  <a href='#booking'>
                    <Ticket />
                    {t('ui.event.goToBooking', 'Book or view your ticket')}
                  </a>
                </Button>
              )}
              {!userRole && (
                <Button asChild size='lg' className='h-12 w-full rounded-xl text-base font-semibold'>
                  <Link href='/auth/login'>{t('ui.event.signInToBook', 'Sign in to book')}</Link>
                </Button>
              )}
              <Button asChild variant='ghost' className='w-full'>
                <Link href={userRole === 'admin' ? '/admin/events' : userRole === 'host' ? '/host/events' : '/events'}>
                  <ArrowLeft className='ltr:rotate-180' />
                  {t('ui.status.backToEvents', 'Back to events')}
                </Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default EventDetails;
