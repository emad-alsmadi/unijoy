'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useDebounce } from 'use-debounce';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { EventCategory } from '@/types';
import { filterLabels } from '@/constants/filters';
import { useAdminStats } from '@/features/admin/hooks';
import {
  useDeleteEvent,
  useDownloadEventReport,
  useEventsList,
} from '@/features/events/hooks';
import { timeFilterOf } from '@/features/events/types';
import {
  Calendar,
  Plus,
  Gift,
  DollarSign,
  Check,
  X,
  Clock,
  Activity,
} from 'lucide-react';

// dynamic components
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
const SearchInput = dynamic(() => import('@/components/ui/SearchInput'));
const DeleteConfirmationDialog = dynamic(
  () => import('@/components/dialog/DeleteConfirmationDialog'),
  { ssr: false },
);
const EventStatusDialog = dynamic(
  () => import('@/components/dialog/EventStatusDialog'),
  { ssr: false },
);
const CalendarComp = dynamic(
  () => import('@/components/ui/calendar').then((m) => m.Calendar),
  { ssr: false },
);
const RoleChart = dynamic(() => import('@/components/admin/users/RoleChart'), {
  ssr: false,
});
const SignupTrendChart = dynamic(
  () => import('@/components/admin/users/SignupTrendChart'),
  { ssr: false },
);
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatCard } from '@/components/ui/StatCard';
import NotFound from '@/components/ui/NotFound';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { DashboardPageSkeleton } from '@/components/skeletons';
import { PageHeader } from '@/components/shared/PageHeader';
import { CalendarRange } from 'lucide-react';

export default function AdminEventsClient({ perPage }: { perPage: number }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const { toast } = useToast();

  const [date, setDate] = useState<Date | undefined>(new Date());
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'upcoming' | 'past' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [isPrice, setIsPrice] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [statusAction, setStatusAction] = useState<'approve' | 'reject' | null>(
    null,
  );
  const [selectedEvent, setSelectedEvent] = useState<EventCategory | null>(
    null,
  );

  const [currentPage, setCurrentPage] = useState(1);

  // Page 1 (no time filter) was prefetched by page.tsx. Status tabs filter in the browser.
  const { data, isPending, isError, error } = useEventsList('admin', {
    page: currentPage,
    perPage,
    type: timeFilterOf(activeFilter),
  });
  const events = useMemo(() => data?.events ?? [], [data]);
  const totalPages = data?.totalPages ?? 0;
  const deleteEvent = useDeleteEvent();
  const downloadReport = useDownloadEventReport();

  const currentEvents = events?.filter((event) => {
    const matchesSearch = event?.title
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

  const onDelete = (event: EventCategory) => {
    setSelectedEvent(event);
    setIsDeleteDialogOpen(true);
  };

  const showError = (err: Error) =>
    toast({
      title: t('common.error', 'Error'),
      description: err?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
      variant: 'destructive',
    });

  const handleDelete = () => {
    if (!selectedEvent?._id) return;
    deleteEvent.mutate(selectedEvent._id, {
      onSuccess: (res) => {
        toast({
          title: t('adminEvents.eventDeleted', 'Event Deleted'),
          description: res?.message || t('adminEvents.eventDeletedSuccessfully', 'Event deleted successfully.'),
          className: 'bg-green-600 text-white border-0',
        });
        setIsDeleteDialogOpen(false);
        setSelectedEvent(null);
      },
      onError: showError,
    });
  };

  // Platform-wide counts from the API (the event list above is only one page).
  const { data: stats } = useAdminStats();
  const approvedCount =
    stats?.events.approved ?? events.filter((e) => e.status === 'approved').length;
  const pendingCount =
    stats?.events.pending ?? events.filter((e) => e.status === 'pending').length;
  const rejectedCount =
    stats?.events.rejected ?? events.filter((e) => e.status === 'rejected').length;
  const kpis = useMemo(() => {
    const total = approvedCount + pendingCount + rejectedCount;
    return [
      { title: t('common.approved', 'Approved'), value: approvedCount, change: '', icon: Check },
      { title: t('common.rejected', 'Rejected'), value: rejectedCount, change: '', icon: X },
      { title: t('common.pending', 'Pending'), value: pendingCount, change: '', icon: Clock },
      { title: t('common.total', 'Total'), value: total, change: '', icon: Activity },
    ];
  }, [approvedCount, rejectedCount, pendingCount]);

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

  if (isPending) {
    return <DashboardPageSkeleton variant='events' />;
  }
  if (isError) {
    return <NotFound message={(error as Error)?.message || t('common.error', 'Error')} />;
  }

  return (
    <div className='mx-auto max-w-7xl'>
      <div className='relative'>
        <PageHeader
          icon={CalendarRange}
          title={t('admin.sidebar.events', 'Events')}
          description={t('ui.dashboard.eventsDesc', 'Review, approve and manage every event on the platform.')}
        />
        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'
        >
          {kpis.map((k, index) => (
            <StatCard
              key={k.title}
              title={k.title}
              value={k.value}
              change={k.change}
              icon={k.icon as any}
              delay={index * 0.1}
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
            <RoleChart
              data={[
                { label: t('common.approved', 'Approved'), value: approvedCount, color: 'var(--success)' },
                { label: t('common.pending', 'Pending'), value: pendingCount, color: 'var(--warning)' },
                { label: t('common.rejected', 'Rejected'), value: rejectedCount, color: 'var(--destructive)' },
              ]}
            />
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div className='flex flex-col lg:flex-row gap-4 items-stretch my-8'>
          <SearchInput
            name='Events'
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            setCurrentPage={() => setCurrentPage(1)}
          />

          <div className='flex-1 overflow-x-auto'>
            <Tabs
              value={activeFilter}
              onValueChange={(val: any) => {
                setActiveFilter(val);
                setCurrentPage(1);
              }}
              className='w-full'
            >
              <TabsList className='bg-transparent gap-1 p-1 flex-wrap justify-start w-full'>
                {filterLabels.map(({ label, icon: Icon, value }) => (
                  <TabsTrigger
                    value={value as any}
                    key={value}
                    className='data-[state=active]:bg-primary data-[state=active]:text-white rounded-full px-3 py-1 text-xs md:text-sm md:px-4 md:py-2 transition-all whitespace-nowrap'
                  >
                    <div className='flex items-center gap-1 md:gap-2'>
                      <Icon className='h-3 w-3 md:h-4 md:w-4' />
                      {label}
                    </div>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <div className='flex gap-2 items-center'>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsFree(!isFree);
                if (!isFree) setIsPrice(false);
                setCurrentPage(1);
              }}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all duration-300 ${
                isFree
                  ? 'border-primary/30 bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Gift className='h-4 w-4' />
              <span className='text-sm'>{t('common.free', 'Free')}</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsPrice(!isPrice);
                if (!isPrice) setIsFree(false);
                setCurrentPage(1);
              }}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all duration-300 ${
                isPrice
                  ? 'border-primary/30 bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              <DollarSign className='h-4 w-4' />
              <span className='text-sm'>{t('common.price', 'Price')}</span>
            </motion.button>
          </div>

          <Popover
            open={isCalendarOpen}
            onOpenChange={setIsCalendarOpen}
          >
            <PopoverTrigger asChild>
              <Button
                variant='outline'
                className='rounded-full gap-2'
              >
                <Calendar className='h-4 w-4' />
                <span>{t('common.selectDate', 'Select Date')}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className='w-auto p-0'
              align='end'
            >
              <CalendarComp
                mode='single'
                selected={date}
                onSelect={(selectedDate) => {
                  setDate(selectedDate);
                  setIsCalendarOpen(false);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          <Button className='bg-brand-gradient'>
            <Plus className='text-white' />
            <Link href='/create'>{t('common.createEvents', 'Create Events')}</Link>
          </Button>
        </motion.div>

        {/* Grid */}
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
              {currentEvents?.map((event) => (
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
                    role='admin'
                    actionsMode='menu'
                    onApprove={() => {
                      setSelectedEvent(event);
                      setStatusAction('approve');
                      setIsStatusDialogOpen(true);
                    }}
                    onReject={() => {
                      setSelectedEvent(event);
                      setStatusAction('reject');
                      setIsStatusDialogOpen(true);
                    }}
                    onStatusChange={() => {
                      setSelectedEvent(event);
                      setStatusAction('approve');
                      setIsStatusDialogOpen(true);
                    }}
                    onEdit={() => {
                      window.location.href = `/admin/events/${event._id}/edit`;
                    }}
                    onDelete={() => onDelete(event)}
                    onDownloadInvoice={() => {
                      // Event report PDF (admins may download it for any event).
                      downloadReport.mutate(
                        { eventId: String(event._id) },
                        { onError: showError },
                      );
                    }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            className='text-center py-30 space-y-4'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className='text-xl font-bold'>{t('common.noEventsFound', 'No events found')}</div>
            <p className='text-muted-foreground'>
              {searchQuery
                ? t('common.tryDifferentSearch', 'Try a different search term')
                : t('common.createFirstEvent', 'Create your first event to get started')}
            </p>
            <Button className='bg-brand-gradient'>
              <Plus className='text-white' />
              <Link href='/create'>{t('common.createEvents', 'Create Events')}</Link>
            </Button>
          </motion.div>
        )}
      </div>

      {/* Pagination */}
      {currentEvents.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          paginate={(p: number) => setCurrentPage(p)}
        />
      )}

      {/* Dialogs */}
      <DeleteConfirmationDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        title={t('adminEvents.deleteEvent', 'Delete Event')}
        description={t('common.confirmDeleteName', 'Are you sure you want to delete {name}?', {
          name: selectedEvent?.title || '',
        })}
        onConfirm={handleDelete}
      />
      <EventStatusDialog
        open={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        event={selectedEvent}
        action={statusAction}
        onSuccess={() => {
          // The status hook refreshes the event lists and the admin stats.
          setIsStatusDialogOpen(false);
          setSelectedEvent(null);
        }}
      />
    </div>
  );
}
