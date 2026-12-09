'use client';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  Ticket,
  Users,
  DollarSign,
  Clock,
  ChevronRight,
  ChevronLeft,
  Search,
  List,
  Flame,
  History,
  Sparkles,
  Edit,
  Eye,
  CheckCircle,
  XCircle,
  Clock as PendingIcon,
  Delete,
  Plus,
  Download,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarComp } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useState } from 'react';
import { EventCategory } from '@/types';
import Link from 'next/link';
import { useDebounce } from 'use-debounce';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  useDeleteEvent,
  useDownloadEventReport,
  useEventsList,
} from '@/features/events/hooks';
import { timeFilterOf } from '@/features/events/types';
import ErrorState from '@/components/ui/ErrorState';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { DashboardPageSkeleton } from '@/components/skeletons';

// تعريفات الحركات
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut' as const,
    },
  },
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.3,
    },
  },
} as const;

// تسميات الفلاتر
const filterLabels = [
  { label: 'All', icon: List, value: 'all' },
  { label: 'Active', icon: Flame, value: 'active' },
  { label: 'Past', icon: History, value: 'past' },
  { label: 'Pending', icon: PendingIcon, value: 'pending' },
  { label: 'Approved', icon: CheckCircle, value: 'approved' },
  { label: 'Rejected', icon: XCircle, value: 'rejected' },
];

const EVENTS_PER_PAGE = 6;

const HostDashboard = () => {
  const { toast } = useToast();
  const { t } = useI18n();
  const fmt = useFormat();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery] = useDebounce(searchQuery, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const eventsPerPage = EVENTS_PER_PAGE;
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventCategory | null>(
    null,
  );

  // Same query (and cache entry) as the "My events" page: no request when switching pages.
  const { data, isPending, isError, error } = useEventsList('host', {
    page: currentPage,
    perPage: EVENTS_PER_PAGE,
    type: timeFilterOf(activeFilter),
  });
  const events = data?.events ?? [];
  const totalPages = data?.totalPages ?? 0;
  const totalItems = data?.totalItems ?? 0;

  const deleteEvent = useDeleteEvent();
  const deleting = deleteEvent.isPending;
  const downloadReport = useDownloadEventReport();
  const downloadingReportPdf = downloadReport.isPending
    ? downloadReport.variables?.eventId
    : null;

  const downloadingReport = (eventId: string) => {
    downloadReport.mutate(
      { eventId, filename: `Invoice-${eventId}.pdf` },
      {
        onSuccess: () =>
          toast({
            title: t('hostDashboard.invoiceDownloaded', 'Invoice downloaded'),
            description: t('hostDashboard.invoiceDownloadedDesc', 'The invoice has been successfully downloaded.'),
            className: 'bg-green-500 text-white',
          }),
        onError: (err) =>
          toast({
            title: t('events.errorTitle', 'Error'),
            description: err?.message || t('hostDashboard.invoiceDownloadFailed', 'Failed to download invoice'),
            variant: 'destructive',
          }),
      },
    );
  };

  // تصفية الأحداث
  const currentEvents = events?.filter((event) => {
    const matchesSearch = event.title
      .toLowerCase()
      .includes(debouncedQuery.toLowerCase());
    const matchesFilter =
      activeFilter === 'all' ||
      (activeFilter === 'upcoming' && event.status === 'upcoming') ||
      (activeFilter === 'past' && event.status === 'past') ||
      (activeFilter === 'pending' && event.status === 'pending') ||
      (activeFilter === 'approved' && event.status === 'approved') ||
      (activeFilter === 'rejected' && event.status === 'rejected');

    return matchesSearch && matchesFilter;
  });

  // إعادة تعيين الصفحة إلى 1 عند تغيير الفلتر
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter]);

  // تغيير الصفحة
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  // إحصائيات الأحداث
  const stats = {
    totalEvents: events?.length || 0,
    upcomingEvents:
      events?.filter((e) => new Date(e.date) > new Date()).length || 0,
    pendingEvents: events?.filter((e) => e.status === 'pending').length || 0,
  };

  const handleCardClick = (event: EventCategory) => {
    setSelectedEvent(event);
  };

  const handleDelete = () => {
    if (!selectedEvent?._id) return;
    // The hook removes the card from the cached lists, which also closes its dialog.
    deleteEvent.mutate(selectedEvent._id, {
      onSuccess: (data) => {
        toast({
          title: t('hostDashboard.eventDeleted', 'Event Deleted'),
          description: data?.message || '',
          className: 'bg-blue-600 text-white border-0',
        });
        setSelectedEvent(null);
      },
      onError: (err) => {
        toast({
          title: t('events.errorTitle', 'Error'),
          description: err?.message || t('events.unexpectedError', 'An unexpected error occurred.'),
          variant: 'destructive',
        });
      },
    });
  };

  if (isPending) {
    return <DashboardPageSkeleton variant='overview' />;
  }
  if (isError) {
    return (
      <div className='p-6'>
        <ErrorState
          title={t('events.loadError', 'Could not load events')}
          error={error}
        />
      </div>
    );
  }

  return (
    <motion.div
      initial='hidden'
      animate='visible'
      variants={containerVariants}
      className='p-4 md:p-6 space-y-6 max-w-7xl mx-auto'
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <Card className='bg-gradient-to-r from-purple-800 to-pink-700 text-white shadow-xl'>
          <div className='p-6'>
            <motion.h2 className='text-2xl md:text-3xl font-bold mb-2'>
              {t('hostDashboard.welcomeBack', 'Welcome back, Host!')}
            </motion.h2>
            <p className='opacity-90 text-purple-100'>
              {t('hostDashboard.whatsHappening', "Here's what's happening with your events today.")}
            </p>
          </div>
        </Card>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'
        variants={containerVariants}
      >
        {[
          {
            title: t('hostDashboard.totalEvents', 'Total Events'),
            value: stats.totalEvents,
            icon: Ticket,
            trend: '+12%',
          },
          {
            title: t('hostDashboard.upcoming', 'Upcoming'),
            value: stats.upcomingEvents,
            icon: Calendar,
            trend: '+2',
          },
          {
            title: t('hostDashboard.pending', 'Pending'),
            value: stats.pendingEvents,
            icon: PendingIcon,
            trend: '+3',
          },
          {
            title: t('hostDashboard.totalRevenue', 'Total Revenue'),
            icon: DollarSign,
            trend: '+15%',
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            variants={itemVariants}
          >
            <Card className='hover:shadow-lg transition-shadow h-full'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  {stat.title}
                </CardTitle>
                <stat.icon className='h-5 w-5 text-primary' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold'>{stat.value}</div>
                <p className='text-xs text-muted-foreground'>
                  {t('hostDashboard.trendFromLastMonth', '{trend} from last month', { trend: stat.trend })}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Controls */}
      <motion.div
        className='flex flex-col lg:flex-row gap-4 items-stretch my-15'
        variants={itemVariants}
      >
        {/* Search Input */}
        <div className='relative flex-1 max-w-full'>
          <div className='absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none'>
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

        {/* Filters Tabs */}
        <div className='flex-1 overflow-x-auto'>
          <Tabs
            value={activeFilter}
            onValueChange={(val) => {
              setActiveFilter(val);
              setCurrentPage(1);
            }}
            className='w-full'
          >
            <TabsList className='bg-transparent gap-1 p-1 flex-wrap justify-start w-full'>
              {filterLabels.map(({ label, icon: Icon, value }) => (
                <TabsTrigger
                  value={value}
                  key={value}
                  className='data-[state=active]:bg-primary data-[state=active]:text-white rounded-full px-3 py-1 text-xs md:text-sm md:px-4 md:py-2 transition-all whitespace-nowrap'
                >
                  <div className='flex items-center gap-1 md:gap-2'>
                    <Icon className='h-3 w-3 md:h-4 md:w-4' />
                    {t(`hostDashboard.filter_${value}`, label)}
                  </div>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Calendar Popover */}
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
              <span>{t('hostDashboard.selectDate', 'Select Date')}</span>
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

        {/* Create Event */}
        <Button className='bg-gradient-to-r from-purple-800 to-pink-700'>
          <Plus className='text-white'></Plus>
          <Link href='/create'>{t('hostDashboard.createEvents', 'Create Events')}</Link>
        </Button>
      </motion.div>

      {/* Events Grid */}
      {currentEvents?.length > 0 ? (
        <>
          <motion.div
            className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6'
            variants={containerVariants}
          >
            <AnimatePresence>
              {currentEvents?.map((event) => (
                <motion.div
                  key={event._id}
                  variants={itemVariants}
                  whileHover='hover'
                  className='relative group'
                >
                  <Card className='bg-gradient-to-r from-purple-800 to-pink-700 hover:shadow-lg transition-shadow'>
                    <CardHeader className='pb-3'>
                      <div className='flex justify-between items-start'>
                        <CardTitle className='text-lg font-bold'>
                          {event.title}
                        </CardTitle>
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            event.status === 'approved'
                              ? 'bg-green-100 dark:bg-green-500/15 text-green-800 dark:text-green-300'
                              : event.status === 'pending'
                                ? 'bg-yellow-100 dark:bg-yellow-500/15 text-yellow-800 dark:text-yellow-300'
                                : 'bg-red-100 dark:bg-red-500/15 text-red-800 dark:text-red-300'
                          }`}
                        >
                          {event.status}
                        </span>
                      </div>
                    </CardHeader>

                    <CardContent className='space-y-2'>
                      {/* التاريخ والموقع */}
                      <div className='flex items-center gap-2 text-sm text-white'>
                        <Calendar className='h-4 w-4' />
                        <span>{fmt.date(event.date)}</span>
                        <span>{event.time}</span>
                      </div>
                      <div className='flex items-center gap-2 text-sm text-white'>
                        <MapPin className='h-4 w-4' />
                        <span>{event.location}</span>
                      </div>

                      {/* الإجراءات */}
                      <div className='pt-4 flex gap-2 flex-wrap'>
                        <Button
                          className='bg-primary border-none hover:bg-primary'
                          variant='outline'
                          size='sm'
                          asChild
                        >
                          <Link href={`/host/events/${event._id}`}>
                            <Eye className='h-4 w-4 me-2' />
                            {t('hostDashboard.view', 'View')}
                          </Link>
                        </Button>

                        <Button
                          variant='outline'
                          size='sm'
                          asChild
                        >
                          <Link href={`/host/events/${event._id}/edit`}>
                            <Edit className='h-4 w-4 me-2' />
                            {t('hostDashboard.edit', 'Edit')}
                          </Link>
                        </Button>

                        {/* Download Invoice Button - Only for approved paid events */}
                        {event.status === 'approved' && (
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => downloadingReport(event._id)}
                            disabled={downloadingReportPdf === event._id}
                          >
                            {downloadingReportPdf === event._id ? (
                              t('hostDashboard.downloading', 'Downloading...')
                            ) : (
                              <>
                                <Download className='h-4 w-4 me-2' />
                                {t('hostDashboard.report', 'Report')}
                              </>
                            )}
                          </Button>
                        )}

                        {/* Delete Button */}
                        <Dialog
                          onOpenChange={(isOpen) =>
                            !isOpen && setSelectedEvent(null)
                          }
                        >
                          <DialogTrigger asChild>
                            <Button
                              size='sm'
                              variant='destructive'
                              onClick={() => setSelectedEvent(event)}
                            >
                              <Delete className='h-4 w-4 me-2' />
                              {t('hostDashboard.delete', 'Delete')}
                            </Button>
                          </DialogTrigger>

                          <DialogContent className='max-w-md'>
                            <DialogTitle className='text-red-600 dark:text-red-400'>
                              {t('hostDashboard.confirmDeletion', 'Confirm deletion')}
                            </DialogTitle>
                            <DialogDescription className='text-muted-foreground'>
                              {t('hostDashboard.confirmDeleteEvent', 'Are you sure you want to delete the event')}{' '}
                              <strong> {selectedEvent?.title}</strong> ?
                              <br />
                              <span className='text-sm text-red-500'>
                                {t('hostDashboard.cannotBeUndone', 'This action cannot be undone once executed ⚠️')}
                              </span>
                            </DialogDescription>

                            <div className='flex justify-end space-x-2 mt-4'>
                              <DialogClose asChild>
                                <Button variant='outline'>{t('hostDashboard.cancel', 'Cancel')}</Button>
                              </DialogClose>
                              <Button
                                variant='destructive'
                                onClick={handleDelete}
                                disabled={deleting}
                              >
                                {deleting
                                  ? t('hostDashboard.deleting', 'Deleting...')
                                  : t('hostDashboard.confirmDeletion', 'Confirm deletion')}
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {/* Pagination */}
          {totalItems >= eventsPerPage && (
            <div className='flex justify-center mt-6'>
              <div className='flex items-center gap-1'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => paginate(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className='rtl:-scale-x-100 h-4 w-4' />
                </Button>

                {Array.from({ length: Math.min(5, totalPages) }).map(
                  (_, index) => {
                    const pageNumber =
                      totalPages <= 5
                        ? index + 1
                        : currentPage <= 3
                          ? index + 1
                          : currentPage >= totalPages - 2
                            ? totalPages - 4 + index
                            : currentPage - 2 + index;

                    return (
                      <Button
                        key={pageNumber}
                        variant={
                          currentPage === pageNumber ? 'default' : 'outline'
                        }
                        size='sm'
                        onClick={() => paginate(pageNumber)}
                      >
                        {pageNumber}
                      </Button>
                    );
                  },
                )}

                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <span className='px-2'>...</span>
                )}

                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => paginate(totalPages)}
                  >
                    {totalPages}
                  </Button>
                )}

                <Button
                  variant='outline'
                  size='sm'
                  onClick={() =>
                    paginate(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className='rtl:-scale-x-100 h-4 w-4' />
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <motion.div
          className='text-center py-12 space-y-4'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className='text-xl font-bold'>{t('events.notFound', 'No events found')}</div>
          <p className='text-muted-foreground'>
            {searchQuery
              ? t('hostDashboard.tryDifferentSearch', 'Try a different search term')
              : t('hostDashboard.createFirstEvent', 'Create your first event to get started')}
          </p>
          <Button asChild>
            <Link href='/host/events/create'>{t('hostDashboard.createNewEvent', 'Create New Event')}</Link>
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
};

export default HostDashboard;
