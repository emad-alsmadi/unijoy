'use client';
import { useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { SubmitHandler } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { EventCategory } from '@/types';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CalendarIcon, MapPin, Tag, Type as TitleIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useDropzone } from 'react-dropzone';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAllCategories } from '@/features/categories/hooks';
import { useAllHalls } from '@/features/halls/hooks';
import { eventUpdateSchema } from '@/lib/validation/eventSchema';
import { useEvent, useUpdateEvent } from '@/features/events/hooks';
import type { EventScope, EventUpdateInput } from '@/features/events/types';
import { DashboardPageSkeleton } from '@/components/skeletons';
import NotFound from '@/components/ui/NotFound';
import ErrorState from '@/components/ui/ErrorState';
import { ImageUploadComponent } from '@/components/ui/ImageUploadComponent';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';

/**
 * Edit page of an event: loads it (prefetched by the page on the server) and shows the form.
 * `scope` picks the endpoint: a host edits its own events, an admin any event.
 */
export default function EventEditForm({
  scope,
  eventId,
}: {
  scope: Extract<EventScope, 'host' | 'admin'>;
  eventId: string;
}) {
  const { t } = useI18n();
  const { data: event, isPending, fetchStatus, isError, error, refetch } = useEvent(
    scope,
    eventId,
  );

  if (isError)
    return (
      <div className='p-6'>
        <ErrorState
          title={t('events.detailsLoadError', 'Could not load event details')}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  if (isPending && fetchStatus !== 'idle')
    return <DashboardPageSkeleton variant='form' stats={false} />;
  if (!event) return <NotFound message={t('events.eventNotFound', 'Event not found')} />;

  // keyed by id: a different event remounts the form with its own default values
  return (
    <EventForm
      key={eventId}
      initialEvent={event}
      eventId={eventId}
    />
  );
}

function EventForm({
  initialEvent,
  eventId,
}: {
  initialEvent: EventCategory;
  eventId: string;
}) {
  const { toast } = useToast();
  const { t } = useI18n();
  const { dateFnsLocale } = useFormat();
  const updateEvent = useUpdateEvent();
  const loading = updateEvent.isPending;
  const { data: categories = [] } = useAllCategories();
  const { data: halls = [] } = useAllHalls();
  const [openStartDate, setOpenStartDate] = useState(false);
  const [openEndDate, setOpenEndDate] = useState(false);

  type FormValues = z.infer<typeof eventUpdateSchema>;
  const form = useForm<FormValues>({
    resolver: zodResolver(eventUpdateSchema),
    defaultValues: {
      title: (initialEvent as any)?.title || '',
      description: (initialEvent as any)?.description || '',
      time: (initialEvent as any)?.time || '',
      date: (initialEvent as any)?.date
        ? new Date((initialEvent as any)?.date)
        : new Date(),
      startDate: (initialEvent as any)?.startDate
        ? new Date((initialEvent as any)?.startDate)
        : new Date(),
      endDate: (initialEvent as any)?.endDate
        ? new Date((initialEvent as any)?.endDate)
        : new Date(),
      price: (initialEvent as any)?.price ?? 0,
      location: (initialEvent as any)?.location || '',
      category: (initialEvent as any)?.category?._id
        ? String((initialEvent as any)?.category?._id)
        : '',
      hall: (initialEvent as any)?.hall?._id
        ? String((initialEvent as any)?.hall?._id)
        : '',
      capacity: (initialEvent as any)?.capacity ?? 1,
      image: (initialEvent as any)?.image || undefined,
    },
  });

  const { isSubmitting } = form.formState;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        form.setValue('image', acceptedFiles[0]);
      }
    },
    accept: { 'image/*': [] },
    multiple: false,
  });

  /** Form values -> request body: FormData when a new image is attached, JSON otherwise. */
  const toInput = (values: FormValues): FormData | EventUpdateInput => {
    const image = (values as any).image;
    if (image instanceof File) {
      const fd = new FormData();
      fd.append('title', values.title || '');
      fd.append('description', values.description as any);
      fd.append('date', (values as any).date?.toISOString() || '');
      fd.append('startDate', (values as any).startDate?.toISOString() || '');
      fd.append('endDate', (values as any).endDate?.toISOString() || '');
      fd.append('location', (values as any).location || '');
      fd.append('capacity', String((values as any).capacity || ''));
      fd.append('time', (values as any).time || '');
      // category / hall are already id strings in the form state
      fd.append('category', String((values as any).category || ''));
      fd.append('hall', String((values as any).hall || ''));
      fd.append('price', String((values as any).price ?? 0));
      fd.append('image', image);
      return fd;
    }
    return {
      ...values,
      date: (values as any).date?.toISOString(),
      startDate: (values as any).startDate?.toISOString(),
      endDate: (values as any).endDate?.toISOString(),
    } as EventUpdateInput;
  };

  const onSubmit: SubmitHandler<FormValues> = (values) => {
    updateEvent.mutate(
      { eventId, input: toInput(values) },
      {
        onSuccess: () =>
          toast({
            title: t('eventEditForm.updated', 'Updated'),
            description: t('eventEditForm.updatedSuccess', 'Event updated successfully'),
            className: 'bg-green-600 text-white border-0',
          }),
        onError: (err) =>
          toast({
            title: t('events.errorTitle', 'Error'),
            description: err?.message || t('eventEditForm.somethingWrong', 'Something went wrong'),
            variant: 'destructive',
          }),
      },
    );
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-muted via-primary/10 to-card p-4 md:p-8'>
      <div className='mx-auto max-w-6xl'>
        <div className='text-center mb-6'>
          <h1 className='text-2xl md:text-3xl font-bold text-primary'>
            {t('eventEditForm.editEvent', 'Edit Event')}
          </h1>
          <p className='text-muted-foreground mt-1'>
            {t('eventEditForm.updatePreview', 'Update details and preview changes instantly')}
          </p>
        </div>
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
          <motion.div
            layout
            className='lg:col-span-2 rounded-2xl border border-border bg-card/60 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-5 md:p-6'
          >
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className='space-y-6'
              >
                <div>
                  <h2 className='text-sm font-semibold uppercase tracking-wide text-primary mb-3'>
                    {t('eventEditForm.eventDetails', 'Event Details')}
                  </h2>
                  <div className='grid md:grid-cols-2 gap-4'>
                    <div>
                      <label className='text-xs font-medium text-foreground'>
                        {t('eventEditForm.title', 'Title')}
                      </label>
                      <div className='relative mt-1'>
                        <TitleIcon className='absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400' />
                        <Input
                          {...form.register('title')}
                          placeholder={t('eventEditForm.eventTitle', 'Event Title')}
                          className='ps-9 rounded-xl border-border focus:ring-2 focus:ring-primary/30'
                        />
                      </div>
                    </div>
                    <div>
                      <label className='text-xs font-medium text-foreground'>
                        {t('eventEditForm.location', 'Location')}
                      </label>
                      <div className='relative mt-1'>
                        <MapPin className='absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400' />
                        <Input
                          {...form.register('location')}
                          placeholder={t('eventEditForm.location', 'Location')}
                          className='ps-9 rounded-xl border-border focus:ring-2 focus:ring-primary/30'
                        />
                      </div>
                    </div>
                    <div>
                      <FormField
                        control={form.control}
                        name={'date' as any}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className='text-foreground'>
                              {t('eventEditForm.date', 'Date')}
                            </FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant='outline'
                                    className={cn(
                                      'ps-3 w-full text-start font-normal bg-card border border-border hover:bg-muted/60 rounded-md py-2 px-4 text-foreground',
                                      !field.value && 'text-muted-foreground',
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value as any, 'PPP', { locale: dateFnsLocale })
                                    ) : (
                                      <span>{t('eventEditForm.pickDate', 'Pick a date')}</span>
                                    )}
                                    <CalendarIcon className='ms-auto h-4 w-4 text-slate-400' />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className='w-auto p-0 bg-card border border-border'>
                                <Calendar
                                  mode='single'
                                  selected={field.value as any}
                                  onSelect={field.onChange as any}
                                  initialFocus
                                  className='bg-card'
                                  classNames={{
                                    day_selected:
                                      'bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white',
                                  }}
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div>
                      <label className='text-xs font-medium text-foreground'>
                        {t('eventEditForm.time', 'Time')}
                      </label>
                      <Input
                        type='time'
                        {...form.register('time')}
                        className='rounded-xl border-border'
                      />
                    </div>
                    <div>
                      <label className='text-xs font-medium text-foreground'>
                        {t('events.price', 'Price')}
                      </label>
                      <div className='relative mt-1'>
                        <Tag className='absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400' />
                        <Input
                          type='number'
                          step='1'
                          {...form.register('price', { valueAsNumber: true })}
                          className='ps-9 rounded-xl border-border'
                        />
                      </div>
                    </div>
                    <div>
                      <label className='text-xs font-medium text-foreground'>
                        {t('eventEditForm.capacity', 'Capacity')}
                      </label>
                      <Input
                        type='number'
                        {...form.register('capacity', { valueAsNumber: true })}
                        className='rounded-xl border-border'
                      />
                    </div>
                  </div>
                </div>
                <div className='grid md:grid-cols-2 gap-4'>
                  <FormField
                    name={'startDate' as any}
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-foreground'>
                          {t('eventEditForm.startDate', 'Start Date')}
                        </FormLabel>
                        <Popover
                          open={openStartDate}
                          onOpenChange={setOpenStartDate}
                        >
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant='outline'
                                className={cn(
                                  'ps-3 w-full text-start font-normal bg-card border border-border hover:bg-muted/60 rounded-md py-2 px-4 text-foreground',
                                  !field.value && 'text-muted-foreground',
                                )}
                              >
                                {field.value ? (
                                  format(field.value as any, 'PPP', { locale: dateFnsLocale })
                                ) : (
                                  <span>{t('eventEditForm.pickDate', 'Pick a date')}</span>
                                )}
                                <CalendarIcon className='ms-auto h-4 w-4 text-slate-400' />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className='w-auto p-0 bg-card border border-border'>
                            <Calendar
                              mode='single'
                              selected={field.value as any}
                              onSelect={(val) => {
                                field.onChange(val as any);
                                setOpenStartDate(false);
                              }}
                              initialFocus
                              className='bg-card'
                              classNames={{
                                day_selected:
                                  'bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white',
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name={'endDate' as any}
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-foreground'>
                          {t('eventEditForm.endDate', 'End Date')}
                        </FormLabel>
                        <Popover
                          open={openEndDate}
                          onOpenChange={setOpenEndDate}
                        >
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant='outline'
                                className={cn(
                                  'ps-3 w-full text-start font-normal bg-card border border-border hover:bg-muted/60 rounded-md py-2 px-4 text-foreground',
                                  !field.value && 'text-muted-foreground',
                                )}
                              >
                                {field.value ? (
                                  format(field.value as any, 'PPP', { locale: dateFnsLocale })
                                ) : (
                                  <span>{t('eventEditForm.pickDate', 'Pick a date')}</span>
                                )}
                                <CalendarIcon className='ms-auto h-4 w-4 text-slate-400' />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className='w-auto p-0 bg-card border border-border'>
                            <Calendar
                              mode='single'
                              selected={field.value as any}
                              onSelect={(val) => {
                                field.onChange(val as any);
                                setOpenEndDate(false);
                              }}
                              initialFocus
                              className='bg-card'
                              classNames={{
                                day_selected:
                                  'bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white',
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className='grid md:grid-cols-2 gap-4'>
                  <FormField
                    name={'category' as any}
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-foreground'>
                          {t('eventEditForm.category', 'Category')}
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value ?? ''}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue placeholder={t('eventEditForm.selectCategory', 'Select a category')} />
                          </SelectTrigger>
                          <SelectContent>
                            {categories?.map((cat) => (
                              <SelectItem
                                key={String(cat._id)}
                                value={String(cat._id)}
                              >
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name={'hall' as any}
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-foreground'>{t('eventEditForm.hall', 'Hall')}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value ?? ''}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue placeholder={t('eventEditForm.selectHall', 'Select a hall')} />
                          </SelectTrigger>
                          <SelectContent>
                            {halls?.map((h) => (
                              <SelectItem
                                key={String(h._id)}
                                value={String(h._id)}
                              >
                                {h.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div>
                  <h2 className='text-sm font-semibold uppercase tracking-wide text-primary mb-3'>
                    {t('eventEditForm.description', 'Description')}
                  </h2>
                  <Textarea
                    rows={4}
                    {...form.register('description')}
                    placeholder={t('eventEditForm.descriptionPlaceholder', 'Write a short event description')}
                    className='rounded-xl border-border focus:ring-2 focus:ring-primary/30'
                  />
                </div>
                <div>
                  <FormLabel className='text-foreground'>{t('eventEditForm.eventImage', 'Event Image')}</FormLabel>
                  <div {...getRootProps()}>
                    <motion.div
                      whileHover={{ scale: 1.01 }}
                      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                        isDragActive
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-border'
                      }`}
                    >
                      <input {...getInputProps()} />
                      <CalendarIcon
                        className={`mx-auto h-10 w-10 mb-3 ${
                          isDragActive ? 'text-primary' : 'text-slate-400'
                        }`}
                      />
                      <p
                        className={`${
                          isDragActive ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      >
                        {isDragActive
                          ? t('eventEditForm.dropHere', 'Drop the image here')
                          : t('eventEditForm.dragDrop', 'Drag & drop an image or click to select')}
                      </p>
                      <p className='text-sm text-muted-foreground mt-2'>
                        {t('eventEditForm.imageConstraints', 'PNG, JPG (Max 5MB)')}
                      </p>
                    </motion.div>
                  </div>
                  <FormMessage />
                </div>
                <div className='pt-2'>
                  <Button
                    disabled={loading || isSubmitting}
                    className='w-full rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] hover:opacity-95'
                  >
                    {loading || isSubmitting
                      ? t('eventEditForm.saving', 'Saving...')
                      : t('eventEditForm.saveChanges', 'Save Changes')}
                  </Button>
                </div>
              </form>
            </Form>
          </motion.div>
          <motion.div
            layout
            className='lg:col-span-1 rounded-2xl border border-border bg-card/60 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-5 md:p-6'
          >
            <h2 className='text-sm font-semibold uppercase tracking-wide text-primary mb-3'>
              {t('eventEditForm.livePreview', 'Live Preview')}
            </h2>
            <div className='rounded-xl bg-card/70 border border-border p-4'>
              <p className='text-xs text-muted-foreground'>{t('eventEditForm.title', 'Title')}</p>
              <p className='text-base font-semibold text-foreground'>
                {(form.watch('title') as any) || t('eventEditForm.eventTitle', 'Event Title')}
              </p>
              <div className='mt-3 grid grid-cols-2 gap-3 text-sm'>
                <div>
                  <p className='text-xs text-muted-foreground'>{t('eventEditForm.date', 'Date')}</p>
                  <p className='font-medium text-foreground'>
                    {(() => {
                      const d = form.watch('date') as any;
                      if (!d) return '-';
                      return typeof d === 'string' ? d : format(d, 'PPP', { locale: dateFnsLocale });
                    })()}
                  </p>
                </div>
                <div>
                  <p className='text-xs text-muted-foreground'>{t('eventEditForm.time', 'Time')}</p>
                  <p className='font-medium text-foreground'>
                    {(form.watch('time') as any) || '-'}
                  </p>
                </div>
              </div>
              <div className='mt-3 grid grid-cols-2 gap-3 text-sm'>
                <div>
                  <p className='text-xs text-muted-foreground'>{t('eventEditForm.location', 'Location')}</p>
                  <p className='font-medium text-foreground'>
                    {(form.watch('location') as any) || '-'}
                  </p>
                </div>
                <div>
                  <p className='text-xs text-muted-foreground'>{t('eventEditForm.capacity', 'Capacity')}</p>
                  <p className='font-medium text-foreground'>
                    {(form.watch('capacity') as any) || '-'}
                  </p>
                </div>
              </div>

              <div className='mt-5'>
                <p className='text-xs text-muted-foreground'>{t('eventEditForm.category', 'Category')}</p>
                <p className='font-medium text-foreground'>
                  {(form.watch('category') as any) || '-'}
                </p>
              </div>
              <div className='mt-5'>
                <p className='text-xs text-muted-foreground'>{t('eventEditForm.hall', 'Hall')}</p>
                <p className='font-medium text-foreground'>
                  {(form.watch('hall') as any) || '-'}
                </p>
              </div>
              <div className='mt-3'>
                <p className='text-xs text-muted-foreground'>{t('events.price', 'Price')}</p>
                <p className='font-medium text-foreground'>
                  {(form.watch('price') as any) ?? 0}
                </p>
              </div>
              <div className='mt-3'>
                <p className='text-xs text-muted-foreground'>{t('eventEditForm.description', 'Description')}</p>
                <p className='text-foreground text-sm leading-relaxed line-clamp-5'>
                  {(form.watch('description') as any) || '—'}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
