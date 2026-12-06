'use client';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EventCategory } from '@/types';
import { useDebounce } from 'use-debounce';
import { motion, AnimatePresence } from 'framer-motion';
import { DollarSign, Gift, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchEvents } from '@/lib/api/events/events';
import { filters } from '@/constants/filters';
import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { post, del } from '@/lib/api/base';
import dynamic from 'next/dynamic';
import { useI18n } from '@/context/I18nContext';

// Dynamic UI components
const EventCard = dynamic(() => import('@/components/ui/EventCard'), {
  ssr: false,
  loading: () => (
    <div className='h-64 rounded-xl bg-primary/10 animate-pulse' />
  ),
});
const Pagination = dynamic(() => import('@/components/ui/pagination'), {
  ssr: false,
  loading: () => <div className='h-10' />,
});
const RegisterConfirmationDialog = dynamic(
  () => import('@/components/dialog/RegisterConfirmationDialog'),
  { ssr: false },
);
const UnregisterConfirmationDialog = dynamic(
  () => import('@/components/dialog/UnregisterConfirmationDialog'),
  { ssr: false },
);
const NotFound = dynamic(() => import('@/components/ui/NotFound'));
const Loading = dynamic(
  () => import('@/components/ui/Loading').then((m) => m.Loading),
  {
    ssr: false,
    loading: () => <div className='min-h-[40vh]' />,
  },
);

export default function UserEventsClient({
  initialEvents,
  initialTotalPages,
  initialTotalItems,
  initialPage,
  perPage,
  initialToken,
}: {
  initialEvents: EventCategory[];
  initialTotalPages: number;
  initialTotalItems: number;
  initialPage: number;
  perPage: number;
  initialToken?: string;
}) {
  const { toast } = useToast();
  const { token } = useAuth();
  const { t } = useI18n();
  const [events, setEvents] = useState<EventCategory[]>(initialEvents || []);
  const [activeFilter, setActiveFilter] = useState<'all' | 'upcoming' | 'past'>(
    'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [selectedEvent, setSelectedEvent] = useState<EventCategory | null>(
    null,
  );
  const [isPrice, setIsPrice] = useState(false);
  const [isFree, setIsFree] = useState(false);

  const [isUnregisterModalOpen, setIsUnregisterModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(initialPage || 1);
  const [totalPages, setTotalPages] = useState(initialTotalPages || 0);
  const [totalItems, setTotalItems] = useState(initialTotalItems || 0);
  const eventsPerPage = perPage || 6;
  const queryClient = useQueryClient();

  const currentEvents = (events || []).filter((event) => {
    const matchesSearch = event.title
      ?.toLowerCase()
      .includes(debouncedQuery.toLowerCase());
    const matchesBasicFilter =
      activeFilter === 'all' ||
      (activeFilter === 'upcoming' && event.status === 'upcoming') ||
      (activeFilter === 'past' && event.status === 'past');
    const matchesPriceFilter =
      (!isPrice && !isFree) ||
      (isPrice && event?.price !== 0) ||
      (isFree && event?.price === 0);
    return matchesSearch && matchesBasicFilter && matchesPriceFilter;
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['events', 'user', currentPage, eventsPerPage, activeFilter],
    queryFn: () =>
      fetchEvents({
        token: token || initialToken,
        currentPage,
        eventsPerPage,
        activeFilter,
        role: 'user',
        toast,
      }),
    enabled: !!(token || initialToken),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    initialData: {
      events: initialEvents || [],
      totalPages: initialTotalPages || 0,
      totalItems: initialTotalItems || 0,
    },
  });

  useEffect(() => {
    if (data) {
      setEvents(data.events || []);
      setTotalPages(data.totalPages || 0);
      setTotalItems(data.totalItems || 0);
    }
  }, [data]);

  // Reset price toggles on base filter change
  useEffect(() => {
    setIsPrice(false);
    setIsFree(false);
    setCurrentPage(1);
  }, [activeFilter]);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const registerMutation = useMutation({
    mutationFn: async (eventId: string) =>
      post<{ message?: string; url?: string }>(
        `/users/me/events/${eventId}/register`,
        {},
        { token },
      ),
    onSuccess: (data, eventId) => {
      toast({
        title: t('events.registerSuccessTitle', 'Registration successful'),
        description: data?.message || t('events.registered', 'Registered.'),
        className: 'bg-green-500 text-white border-0',
      });
      if (data?.url) {
        window.location.href = data.url; // paid: continue on Stripe Checkout
        return;
      }
      setIsRegisterModalOpen(false);
      setSelectedEvent(null);
      queryClient.invalidateQueries({ queryKey: ['events', 'user'] });
    },
    onError: (err: any) => {
      toast({
        title: t('events.errorTitle', 'Error'),
        description: err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    },
  });

  const unregisterMutation = useMutation({
    mutationFn: async (eventId: string) =>
      del<{ message?: string }>(`/users/me/events/${eventId}/unregister`, {
        token,
      }),
    onSuccess: (data, eventId) => {
      toast({
        title: t('events.unregisterSuccessTitle', 'Unregistration successful'),
        description: data?.message || t('events.unregistered', 'Unregistered.'),
        className: 'bg-green-500 text-white border-0',
      });
      // The event leaves "my events" once unregistered.
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
      setIsUnregisterModalOpen(false);
      setSelectedEvent(null);
      queryClient.invalidateQueries({ queryKey: ['events', 'user'] });
    },
    onError: (err: any) => {
      toast({
        title: t('events.errorTitle', 'Error'),
        description: err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
        className: 'bg-red-500 text-white border-0',
      });
    },
  });

  const RegisterUser = async () => {
    if (!selectedEvent) return;
    registerMutation.mutate(selectedEvent._id as string);
  };
  const UnregisterUser = async () => {
    if (!selectedEvent) return;
    unregisterMutation.mutate(selectedEvent._id as string);
  };

  if (isLoading && events.length === 0) {
    return <Loading />;
  }
  if (isError) {
    return <NotFound message={(error as Error)?.message || t('events.errorTitle', 'Error')} />;
  }

  return (
    <section className='px-12 py-12'>
      <h1 className='text-2xl font-bold mb-6 text-center text-primary'>
        {t('userEvents.myBookedEvents', '🎉 My Booked Events')}
      </h1>
      <div className='flex flex-col md:flex-row gap-4 justify-between items-center mb-6'>
        <div className='relative w-full md:w-1/3 my-6'>
          <div className='absolute inset-y-0 start-0 ps-3 py-3 flex items-center pointer-events-none'>
            <Search className='h-5 w-5 text-primary' />
          </div>
          <Input
            placeholder={t('hostDashboard.searchEvents', 'Search events...')}
            className='ps-10 pe-4 py-2 rounded-full border border-primary/40 focus:ring-2 focus:ring-primary focus:border-transparent w-full'
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <div className='flex flex-wrap gap-2 justify-center'>
          {filters.map(({ label, icon: Icon }, index) => {
            const filterKey = label.toLowerCase() as typeof activeFilter;
            const isActive = activeFilter === filterKey;
            return (
              <motion.button
                key={index}
                whileHover={{ scale: 1.05 }}
                onClick={() => setActiveFilter(filterKey)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-primary hover:bg-primary/10'
                }`}
              >
                <Icon size={18} /> {t(`events.filter_${filterKey}`, label)}
              </motion.button>
            );
          })}

          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => {
              setIsFree(!isFree);
              if (!isFree) setIsPrice(false);
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
              isFree
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-primary hover:bg-primary/10'
            }`}
          >
            <Gift size={18} />
            {t('events.free', 'Free')}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => {
              setIsPrice(!isPrice);
              if (!isPrice) setIsFree(false);
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
              isPrice
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-primary hover:bg-primary/10'
            }`}
          >
            <DollarSign size={18} />
            {t('events.price', 'Price')}
          </motion.button>
        </div>
      </div>

      {currentEvents?.length > 0 ? (
        <motion.div
          className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8'
          initial='hidden'
          animate='visible'
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.1, delayChildren: 0.2 },
            },
          }}
        >
          <AnimatePresence>
            {currentEvents?.map((event, index) => (
              <motion.div
                key={index}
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
                  href={`events/${event._id}`}
                  className='transition-all duration-300 group-hover:shadow-xl group-hover:shadow-purple-500/20 group-hover:border-cyan-400/30'
                  footer={
                    <div className='flex items-center gap-3'>
                      {/* Every event on this page comes from /users/me/registered-events. */}
                      <Button
                        variant='outline'
                        className='flex items-center gap-2 text-white bg-red-600'
                        onClick={() => {
                          setSelectedEvent(event);
                          setIsUnregisterModalOpen(true);
                        }}
                      >
                        {t('events.unregister', 'Unregister')}
                      </Button>
                      {typeof event.price === 'number' && (
                        <span className='bg-primary/10 text-primary font-medium px-3 py-1 rounded-full text-sm shadow-sm'>
                          {event.price === 0 ? t('events.freeLabel', 'FREE') : `${event.price} UE`}
                        </span>
                      )}
                    </div>
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <NotFound message={t('events.notFound', 'No events found')} />
      )}

      {currentEvents.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          paginate={paginate}
        />
      )}

      <UnregisterConfirmationDialog
        open={isUnregisterModalOpen}
        onOpenChange={setIsUnregisterModalOpen}
        onConfirm={() => UnregisterUser()}
        event={selectedEvent}
      />
      <RegisterConfirmationDialog
        open={isRegisterModalOpen}
        onOpenChange={setIsRegisterModalOpen}
        onConfirm={() => RegisterUser()}
        event={selectedEvent}
      />
    </section>
  );
}
