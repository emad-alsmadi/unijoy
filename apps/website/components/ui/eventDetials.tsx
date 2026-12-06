'use client';
import Image from 'next/image';
import Link from 'next/link';
import {
  CalendarDays,
  Locate,
  Users,
  Ticket,
  Building,
  Layers,
  UserCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  CalendarCheck2,
  ScanLine,
} from 'lucide-react';
import { EventCategory } from '@/types';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';
import RegistrationPanel from '@/components/events/RegistrationPanel';

const EventDetails = ({
  event,
  userRole,
}: {
  event: EventCategory;
  userRole: UserRole;
}) => {
  const { t } = useI18n();
  const src = encodeURI(`${API_BASE_URL}/${event?.image?.replace(/\\/g, '/')}`);

  return (
    <div className='min-h-screen bg-card'>
      {/* Preview card on top */}
      <section className='bg-gradient-to-r from-pink-500 to-purple-700 text-white py-10 px-6'>
        <div className='max-w-5xl mx-auto'>
          <div className='overflow-hidden rounded-2xl bg-white/10 backdrop-blur border border-white/20 shadow-xl'>
            <div className='flex flex-col lg:flex-row items-stretch'>
              <div className='w-full lg:w-1/2'>
                <Image
                  src={src}
                  alt={event.title}
                  width={640}
                  height={420}
                  className='h-full w-full object-cover'
                  priority
                />
              </div>
              <div className='w-full lg:w-1/2 p-6 lg:p-8'>
                <h1 className='text-3xl font-bold mb-2'>{event.title}</h1>
                <p className='mb-6 text-sm/relaxed opacity-90 line-clamp-3'>
                  {event.description}
                </p>
                <ul className='space-y-3 text-sm'>
                  <li className='flex items-center'>
                    <Locate className='w-4 h-4 me-2' />
                    <span>{event.location}</span>
                  </li>
                  <li className='flex items-center'>
                    <CalendarDays className='w-4 h-4 me-2' />
                    <span>
                      {new Date(event.date).toLocaleDateString()} • {event.time}
                    </span>
                  </li>
                  <li className='flex items-center'>
                    <Ticket className='w-4 h-4 me-2' />
                    <span>
                      {event.price === 0 ? t('events.freeLabel', 'FREE') : `${event.price} UE`}
                    </span>
                  </li>
                  <li className='flex items-center'>
                    <Users className='w-4 h-4 me-2' />
                    <span>
                      {t('eventDetails.capacity', 'Capacity: {count}', { count: event.capacity })}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Booking form below */}
      <section className='px-6 py-10'>
        <div className='max-w-3xl mx-auto'>
          {userRole === 'user' && <RegistrationPanel event={event} />}

          {userRole === 'host' && (
            <div className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/15 bg-card p-6 shadow-sm'>
              <div>
                <h2 className='text-lg font-semibold text-primary'>
                  {t('checkIn.title', 'Check-in at the door')}
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {t('checkIn.subtitle', 'Scan or type attendee ticket codes.')}
                </p>
              </div>
              <Button asChild className='bg-primary text-primary-foreground hover:bg-primary/90'>
                <Link href={`/host/events/${event._id}/check-in`}>
                  <ScanLine className='h-4 w-4' aria-hidden />
                  {t('checkIn.open', 'Open check-in')}
                </Link>
              </Button>
            </div>
          )}

          {/* Additional event details for context */}
          <div className='mt-10 space-y-6'>
            <h3 className='text-lg font-semibold text-primary'>
              {t('eventDetails.moreDetails', 'More Details')}
            </h3>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm'>
              <div className='flex items-center'>
                <Building className='w-4 h-4 me-2 text-primary' />
                <span>
                  {t('eventDetails.hall', 'Hall: {value}', {
                    value: event.hall?.name || t('eventDetails.notSpecified', 'Not specified'),
                  })}
                </span>
              </div>
              <div className='flex items-center'>
                <Layers className='w-4 h-4 me-2 text-primary' />
                <span>
                  {t('eventDetails.category', 'Category: {value}', {
                    value: event.category?.name || t('eventDetails.uncategorized', 'Uncategorized'),
                  })}
                </span>
              </div>
              <div className='flex items-center'>
                <UserCircle className='w-4 h-4 me-2 text-primary' />
                <span>
                  {t('eventDetails.host', 'Host: {value}', {
                    value:
                      (typeof event.host === 'string'
                        ? event.host
                        : event.host?.name || event.host?._id) || '—',
                  })}
                </span>
              </div>
              <div className='flex items-center'>
                {event.status === 'approved' && (
                  <CheckCircle2 className='w-4 h-4 me-2 text-green-600 dark:text-green-400' />
                )}
                {event.status === 'pending' && (
                  <Loader2 className='w-4 h-4 me-2 text-yellow-500 animate-spin' />
                )}
                {event.status === 'rejected' && (
                  <XCircle className='w-4 h-4 me-2 text-red-600 dark:text-red-400' />
                )}
                <span>{t('eventDetails.status', 'Status: {value}', { value: event.status })}</span>
              </div>
              <div className='flex items-center'>
                <CalendarCheck2 className='w-4 h-4 me-2 text-primary' />
                <span>
                  {t('eventDetails.starts', 'Starts: {value}', {
                    value: new Date(event.startDate).toLocaleDateString(),
                  })}
                </span>
              </div>
              <div className='flex items-center'>
                <CalendarCheck2 className='w-4 h-4 me-2 text-primary' />
                <span>
                  {t('eventDetails.ends', 'Ends: {value}', {
                    value: new Date(event.endDate).toLocaleDateString(),
                  })}
                </span>
              </div>
            </div>
            <div className='text-xs text-muted-foreground'>
              {t('eventDetails.createdAt', 'Created at: {value}', {
                value: new Date(event.createdAt).toLocaleString(),
              })}{' '}
              <br />
              {t('eventDetails.updatedAt', 'Updated at: {value}', {
                value: new Date(event.updatedAt).toLocaleString(),
              })}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default EventDetails;
