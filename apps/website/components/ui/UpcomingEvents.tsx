'use client';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import EventCard from './EventCard';
import { EventCategory } from '@/types';
import { Building, Calendar, MapPin, Users, Plus, X } from 'lucide-react';
import { get } from '@/lib/api/base';
import { Button } from './button';
import { useAuth } from '@/context/AuthContext';
import RegisterConfirmationDialog from '@/components/dialog/RegisterConfirmationDialog';
import UnregisterConfirmationDialog from '@/components/dialog/UnregisterConfirmationDialog';
import { registerForEvent, unregisterFromEvent } from '@/lib/api/registrations';
import { useI18n } from '@/context/I18nContext';

const UpcomingEvents = ({
  initialEvents,
}: {
  initialEvents?: EventCategory[];
}) => {
  const { t } = useI18n();
  const [events, setEvents] = useState<EventCategory[]>(initialEvents || []);

  const { userRole } = useAuth();
  const { token } = useAuth();
  const [loading, setLoading] = useState<boolean>(false);
  const { toast } = useToast();
  const [isUnregisterModalOpen, setIsUnregisterModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventCategory | null>(
    null,
  );

  // Mark the events the signed-in user is registered for (source of truth: the API, not localStorage).
  const withRegistrationState = async (list: EventCategory[]) => {
    if (!token || userRole !== 'user') return list;
    try {
      const res = await get<{ user: { registeredEvents?: string[] } }>('/profile', { token });
      const mine = new Set((res.user?.registeredEvents || []).map(String));
      return list.map((event) => ({ ...event, isRegistered: mine.has(String(event._id)) }));
    } catch {
      return list;
    }
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await get<{ events: EventCategory[] }>('/events?type=upcoming', { token });
      setEvents(await withRegistrationState(data.events || []));
    } catch (error: any) {
      toast({
        title: t('common.error', 'Error'),
        description: error?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-600 text-white border-0',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialEvents || initialEvents.length === 0) {
      fetchEvents();
    } else {
      withRegistrationState(initialEvents).then(setEvents);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, userRole]);

  const RegisterUser = async () => {
    if (!selectedEvent) return;
    const event = selectedEvent;
    setIsRegisterModalOpen(false);
    setSelectedEvent(null);
    try {
      const data = await registerForEvent(String(event._id), token);
      if (data?.url) {
        window.location.href = data.url; // paid: the seat is granted after payment
        return;
      }
      toast({
        title: t('events.registerSuccessTitle', 'Registration successful'),
        description: data?.message || t('upcoming.youAreRegistered', 'You are registered.'),
        className: 'bg-green-500 text-white border-0',
      });
      setEvents((prev) => prev.map((e) => (e._id === event._id ? { ...e, isRegistered: true } : e)));
    } catch (error: any) {
      toast({
        title: t('common.error', 'Error'),
        description: error?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    }
  };

  const UnregisterUser = async () => {
    if (!selectedEvent) return;
    const event = selectedEvent;
    setIsUnregisterModalOpen(false);
    setSelectedEvent(null);
    try {
      const data = await unregisterFromEvent(String(event._id), token);
      toast({
        title: t('events.unregisterSuccessTitle', 'Unregistration successful'),
        description: data?.message || t('upcoming.registrationCancelled', 'Your registration was cancelled.'),
        className: 'bg-green-500 text-white border-0',
      });
      setEvents((prev) => prev.map((e) => (e._id === event._id ? { ...e, isRegistered: false } : e)));
    } catch (error: any) {
      toast({
        title: t('common.error', 'Error'),
        description: error?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    }
  };

  return (
    <section className='relative py-16 bg-muted/60'>
      <div className='absolute inset-x-0 -top-[1px]'>
        <svg
          viewBox='0 0 1440 80'
          className='w-full h-20'
        >
          <path
            d='M0,32 C240,64 480,0 720,16 C960,32 1200,96 1440,64 L1440,0 L0,0 Z'
            className='fill-background'
          />
        </svg>
      </div>
      <div className='container mx-auto px-4'>
        {/* The title and filter buttons  */}
        <div className='flex flex-col md:flex-row justify-between items-center mb-8'>
          <h2 className='text-3xl font-extrabold tracking-tight text-foreground mb-4 md:mb-0'>
            {t('upcoming.title', 'Upcoming Events')}
          </h2>
        </div>

        {/* Card Network */}

        {events?.length > 0 ? (
          <motion.div
            className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8'
            initial='hidden'
            animate='visible'
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.1,
                  delayChildren: 0.2,
                },
              },
            }}
          >
            <AnimatePresence>
              {events?.map((event) => {
                return (
                  <motion.div
                    key={event._id}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0 },
                    }}
                    whileHover={{
                      y: -5,
                      transition: { type: 'spring', stiffness: 300 },
                    }}
                    className='relative group'
                  >
                    <EventCard
                      event={event}
                      className='transition-all duration-300 group-hover:shadow-xl group-hover:shadow-purple-500/20 group-hover:border-cyan-400/30'
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className='text-xl font-bold'>{t('common.noEventsFound', 'No events found')}</div>
        )}
        {/* زر عرض الكل */}
        <div className='text-center'>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className='bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-3 rounded-full text-sm font-medium shadow-md'
          >
            <Link href='/events'>{t('common.seeAllEvents', 'See All Events')}</Link>
          </motion.button>
        </div>
      </div>
      <RegisterConfirmationDialog
        open={isRegisterModalOpen}
        onOpenChange={setIsRegisterModalOpen}
        onConfirm={RegisterUser}
        event={selectedEvent}
      />
      <UnregisterConfirmationDialog
        open={isUnregisterModalOpen}
        onOpenChange={setIsUnregisterModalOpen}
        onConfirm={UnregisterUser}
        event={selectedEvent}
      />
    </section>
  );
};

export default UpcomingEvents;
