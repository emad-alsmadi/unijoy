'use client';
import { useToast } from '@/hooks/use-toast';
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, PlusCircle, Gift, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EventCategory } from '@/types';
import Link from 'next/link';
import { useDebounce } from 'use-debounce';
import dynamic from 'next/dynamic';
import SearchInput from '@/components/ui/SearchInput';
import { StatCard } from '@/components/ui/StatCard';
import { Check, X, Clock, Activity } from 'lucide-react';
import RoleChart from '@/components/admin/users/RoleChart';
import SignupTrendChart from '@/components/admin/users/SignupTrendChart';
import {
  useDeleteEvent,
  useDownloadEventReport,
  useEventsList,
} from '@/features/events/hooks';
import { timeFilterOf } from '@/features/events/types';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { DashboardPageSkeleton } from '@/components/skeletons';

const NotFound = dynamic(() => import('@/components/ui/NotFound'));
const EventCard = dynamic(() => import('@/components/ui/EventCard'));
const Pagination = dynamic(() => import('@/components/ui/pagination'));
const DeleteConfirmationDialog = dynamic(
  () => import('@/components/dialog/DeleteConfirmationDialog'),
  { ssr: false },
);

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' as const },
  },
  hover: { scale: 1.02, transition: { duration: 0.3 } },
} as const;

export default function HostEventsClient({ perPage }: { perPage: number }) {
  const { toast } = useToast();
  const { t } = useI18n();
  const fmt = useFormat();
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'upcoming' | 'past' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [selectedEvent, setSelectedEvent] = useState<EventCategory | null>(
    null,
  );
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPrice, setIsPrice] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [currentPage, setCurrentPage] = useState(1);

  // Page 1 (no time filter) was prefetched by page.tsx. Status tabs filter in the browser.
  const { data, isPending, isError, error } = useEventsList('host', {
    page: currentPage,
    perPage,
    type: timeFilterOf(activeFilter),
  });
  const events = useMemo(() => data?.events ?? [], [data]);
  const totalPages = data?.totalPages ?? 0;
  const deleteEvent = useDeleteEvent();
  const downloadReport = useDownloadEventReport();

  const kpis = useMemo(() => {
    const total = events.length;
    const approved = events.filter((e) => e.status === 'approved').length;
    const rejected = events.filter((e) => e.status === 'rejected').length;
    const pending = events.filter((e) => e.status === 'pending').length;
    return [
      { title: t('hostDashboard.filter_approved', 'Approved'), value: approved, change: '+0%', icon: Check },
      { title: t('hostDashboard.filter_rejected', 'Rejected'), value: rejected, change: '-0%', icon: X },
      { title: t('hostDashboard.pending', 'Pending'), value: pending, change: '+0%', icon: Clock },
      { title: t('hostEvents.total', 'Total'), value: total, change: '+0%', icon: Activity },
    ];
  }, [events, t]);

  const roleSlices = useMemo(
    () => [
      {
        label: t('hostDashboard.filter_approved', 'Approved'),
        value: events.filter((e) => e.status === 'approved').length,
        color: '#16a34a',
      },
      {
        label: t('hostDashboard.pending', 'Pending'),
        value: events.filter((e) => e.status === 'pending').length,
        color: '#f59e0b',
      },
      {
        label: t('hostDashboard.filter_rejected', 'Rejected'),
        value: events.filter((e) => e.status === 'rejected').length,
        color: '#ef4444',
      },
    ],
    [events, t],
  );

  const trendData = useMemo(() => {
    const map = new Map<string, number>();
    (events || []).forEach((e) => {
      const dateStr =
        (e as any).date || (e as any).startDate || (e as any).createdAt;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0',
      )}`;
      map.set(key, (map.get(key) || 0) + 1);
    });
    const entries = Array.from(map.entries()).sort((a, b) =>
      a[0] < b[0] ? -1 : 1,
    );
    return entries.map(([ym, count]) => {
      const [y, m] = ym.split('-');
      const date = new Date(Number(y), Number(m) - 1, 1);
      return { label: fmt.month(date), value: count };
    });
  }, [events, fmt]);

  const currentEvents = (events || [])?.filter((event) => {
    const matchesSearch = event.title
      ?.toLowerCase()
      .includes(debouncedQuery.toLowerCase());
    const matchesBasicFilter =
      activeFilter === 'all' ||
      (activeFilter === 'upcoming' && event.status === 'upcoming') ||
      (activeFilter === 'past' && event.status === 'past') ||
      (activeFilter === 'pending' && event.status === 'pending') ||
      (activeFilter === 'approved' && event.status === 'approved') ||
      (activeFilter === 'rejected' && event.status === 'rejected');
    const matchesPriceFilter =
      (!isPrice && !isFree) ||
      (isPrice && event?.price !== 0) ||
      (isFree && event?.price === 0);
    return matchesSearch && matchesBasicFilter && matchesPriceFilter;
  });

  useEffect(() => {
    setCurrentPage(1);
    setIsPrice(false);
    setIsFree(false);
  }, [activeFilter]);

  const showError = (err: Error) =>
    toast({
      title: t('events.errorTitle', 'Error'),
      description: err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
      variant: 'destructive',
    });

  // Real event report from the API (attendees, hall, revenue). It replaces a
  // client-side "invoice" that printed hard-coded placeholder student data.
  const generateReport = (event: EventCategory) => {
    downloadReport.mutate({ eventId: String(event._id) }, { onError: showError });
  };

  const handleDelete = () => {
    if (!selectedEvent?._id) return;
    deleteEvent.mutate(selectedEvent._id, {
      onSuccess: (res) => {
        toast({
          title: t('hostDashboard.eventDeleted', 'Event Deleted'),
          description: res?.message || t('hostEvents.deletedSuccess', 'Event deleted successfully.'),
          className: 'bg-green-600 text-white border-0',
        });
        setIsDeleteDialogOpen(false);
        setSelectedEvent(null);
      },
      onError: showError,
    });
  };

  if (isPending) return <DashboardPageSkeleton variant='events' />;
  if (isError)
    return <NotFound message={(error as Error)?.message || t('events.errorTitle', 'Error')} />;

  return (
    <div className='relative mx-auto max-w-7xl'>
      <section className='relative overflow-hidden rounded-2xl bg-brand-gradient p-6 text-white shadow-md sm:p-8'>
        <div aria-hidden className='bg-grid absolute inset-0 text-white opacity-15' />
        <div className='relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h1 className='text-2xl font-bold'>{t('hostDashboard.welcomeBack', 'Welcome back, Host!')}</h1>
            <p className='mt-1 text-white/85'>
              {t('hostEvents.manageSubtitle', 'Manage your events, track status, and create new experiences.')}
            </p>
          </div>
          <Link
            href='/create'
            className='inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-white/90'
          >
            <PlusCircle className='size-4' />
            {t('ui.dashboard.newEvent', 'New event')}
          </Link>
        </div>
      </section>
      <div className='relative'>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8'
        >
          {kpis.map((k, i) => (
            <StatCard
              key={k.title}
              title={k.title}
              value={k.value}
              change={k.change}
              icon={k.icon as any}
              delay={i * 0.05}
            />
          ))}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className='grid grid-cols-1 lg:grid-cols-3 gap-6 my-6'
        >
          <div className='lg:col-span-2'>
            <SignupTrendChart data={trendData} />
          </div>
          <div>
            <RoleChart data={roleSlices} />
          </div>
        </motion.div>
        <motion.div
          className='flex flex-col lg:flex-row gap-4 items-stretch my-8'
          variants={itemVariants}
        >
          <SearchInput
            name='Events'
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            setCurrentPage={() => setCurrentPage(1)}
          />
          <div className='flex gap-2 items-center'>
            {(['all', 'approved', 'pending', 'rejected'] as const).map((f) => (
              <button
                key={f}
                onClick={() => {
                  setActiveFilter(f);
                  setCurrentPage(1);
                }}
                className={`relative px-4 py-2 rounded-full text-sm font-medium transition-all ring-1 ring-primary/25 hover:ring-primary/60 ${
                  activeFilter === f
                    ? 'bg-primary text-white shadow'
                    : 'bg-card text-primary hover:bg-primary/10'
                }`}
              >
                {t(`hostDashboard.filter_${f}`, f.charAt(0).toUpperCase() + f.slice(1))}
              </button>
            ))}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsFree(!isFree);
                if (!isFree) setIsPrice(false);
                setCurrentPage(1);
              }}
              className={`flex justify-center items-center relative px-4 py-2 rounded-full text-sm font-medium transition-all ring-1 ring-primary/25 hover:ring-primary/60 ${
                isFree
                  ? 'bg-primary text-white shadow'
                  : 'bg-card text-primary hover:bg-primary/10'
              }`}
            >
              <Gift className='h-4 w-4' />
              <span className='text-sm'>{t('events.free', 'Free')}</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsPrice(!isPrice);
                if (!isPrice) setIsFree(false);
                setCurrentPage(1);
              }}
              className={`flex justify-center items-center relative px-4 py-2 rounded-full text-sm font-medium transition-all ring-1 ring-primary/25 hover:ring-primary/60 ${
                isPrice
                  ? 'bg-primary text-white shadow'
                  : 'bg-card text-primary hover:bg-primary/10'
              }`}
            >
              <DollarSign className='h-4 w-4' />
              <span className='text-sm'>{t('events.price', 'Price')}</span>
            </motion.button>
          </div>
        </motion.div>
        {currentEvents.length ? (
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
              {currentEvents?.map((event) => (
                <motion.div
                  key={event._id}
                  variants={itemVariants}
                  whileHover={{
                    y: -5,
                    transition: { type: 'spring', stiffness: 300 },
                  }}
                  className='relative group'
                >
                  <EventCard
                    key={event._id}
                    event={event}
                    role='host'
                    actionsMode='menu'
                    className='transition-all duration-300 group-hover:shadow-xl group-hover:shadow-purple-500/20 group-hover:border-cyan-400/30'
                    onEdit={() => {
                      setSelectedEvent(event);
                    }}
                    onDelete={() => {
                      setSelectedEvent(event);
                      setIsDeleteDialogOpen(true);
                    }}
                    onDownloadInvoice={() => generateReport(event)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <NotFound message={t('events.notFound', 'No events found')} />
        )}
        {events.length > 0 && totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            paginate={setCurrentPage}
          />
        )}
        <Link
          href='/create'
          className='fixed bottom-6 end-6 z-40'
        >
          <span className='inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary/90 text-white shadow-lg px-5 py-3'>
            <Plus className='h-5 w-5' /> {t('hostEvents.createEvent', 'Create Event')}
          </span>
        </Link>
        <DeleteConfirmationDialog
          open={isDeleteDialogOpen}
          onClose={() => setIsDeleteDialogOpen(false)}
          title={t('hostEvents.deleteEvent', 'Delete Event')}
          description={t('hostEvents.confirmDeleteWithTitle', 'Are you sure you want to delete {title}?', {
            title: selectedEvent?.title || '',
          })}
          onConfirm={handleDelete}
        />
      </div>
    </div>
  );
}
