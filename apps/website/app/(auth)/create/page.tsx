'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarIcon, MapPin, Users, Tag } from 'lucide-react';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { ImageUploadComponent } from '@/components/ui/ImageUploadComponent';

import { HallType, HostCategory } from '@/types';
import { useRouter } from 'next/navigation';
import { fetchCategories } from '@/lib/api/hostCategories';
import { fetchHalls } from '@/lib/api/halls';
import { API_BASE_URL } from '@/lib/api/base';
import { eventSchema } from '@/lib/validation/eventSchema';
import { useI18n } from '@/context/I18nContext';
import { useFormat } from '@/hooks/useFormat';
import { FormPageSkeleton } from '@/components/skeletons';

const CreateEventPage = () => {
  const { t } = useI18n();
  const { dateFnsLocale } = useFormat();
  const { toast } = useToast();
  const { token, userRole } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<HostCategory[]>();

  const [halls, setHalls] = useState<HallType[]>([]);
  const [openStartDate, setOpenStartDate] = useState(false);
  const [openEndDate, setOpenEndDate] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof eventSchema>>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      description: '',
      hall: '',
      time: '',
      date: new Date(),
      startDate: new Date(),
      endDate: new Date(),
      price: 0,
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (values: z.infer<typeof eventSchema>) => {
    try {
      setLoading(true);
      const formData = new FormData();

      // Add all form fields
      formData.append('title', values.title);
      formData.append('description', values.description);
      formData.append('date', values.date?.toISOString());
      formData.append('startDate', values.startDate?.toISOString());
      formData.append('endDate', values.endDate?.toISOString());
      formData.append('location', values.location);
      formData.append('hall', values.hall ? String(values.hall) : '');
      formData.append('capacity', String(values.capacity));
      formData.append('time', values.time);
      formData.append('category', values.category || '');
      formData.append('price', String(values.price ?? 0));

      // Add image if it's a File
      if (values.image instanceof File) {
        formData.append('image', values.image);
      }

      const response = await fetch(`${API_BASE_URL}/host/events`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      toast({
        title: t('createEvent.success', 'Success'),
        description: data.message || t('createEvent.eventCreatedSuccessfully', 'Event created successfully'),
        className: 'bg-green-500 text-white',
      });

      router.push(`/${userRole}/events`);
    } catch (err: any) {
      toast({
        title: t('common.error', 'Error'),
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHalls(setLoading).then((data) => {
      if (data && Array.isArray(data.halls)) setHalls(data.halls);
      else setHalls([]);
    });
    fetchCategories(setLoading).then((data) => {
      if (data && Array.isArray(data.categories))
        setCategories(data.categories);
      else setCategories([]);
    });
  }, []);


  useEffect(() => {
  }, [form.formState.errors]);

  if (loading) {
    return <FormPageSkeleton />;
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-muted via-primary/10 to-card relative overflow-hidden p-4'>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 0.3, scale: 1 }}
        transition={{ duration: 1.8, ease: 'easeOut' }}
        className="pointer-events-none absolute top-0 start-0 w-full h-full bg-[url('/grid-pattern.svg')] bg-repeat"
      />

      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className='mx-auto max-w-6xl'
        >
          <div className='text-center mb-6'>
            <div className='inline-flex p-4 bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] rounded-full mb-4'>
              <CalendarIcon className='h-8 w-8 text-white' />
            </div>
            <h1 className='text-3xl font-bold text-primary mb-1'>
              {t('createEvent.createNewEvent', 'Create New Event')}
            </h1>
            <p className='text-muted-foreground'>
              {t('createEvent.fillInTheDetailsTo', 'Fill in the details to organize your amazing event')}
            </p>
          </div>

          <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
            <motion.div
              whileHover={{ scale: 1.002 }}
              className='lg:col-span-2 bg-card/70 backdrop-blur-xl rounded-2xl border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)] overflow-hidden'
            >
              <div className='p-6'>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className='space-y-6'
                  >
                    {/* Title & Description */}
                    <div className='grid md:grid-cols-2 gap-6'>
                      {['title', 'description'].map((field, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.5 + index * 0.1 }}
                        >
                          <FormField
                            control={form.control}
                            name={field as keyof typeof form.watch}
                            render={({ field: formField }) => (
                              <FormItem>
                                <FormLabel className='text-foreground'>
                                  {field === 'title'
                                    ? t('common.eventTitle', 'Event Title')
                                    : t('common.description', 'Description')}
                                </FormLabel>
                                <FormControl>
                                  {field === 'title' ? (
                                    <Input
                                      placeholder={t('createEvent.enterEventTitle', 'Enter event title')}
                                      {...formField}
                                      className='rounded-xl border-border text-foreground placeholder-muted-foreground'
                                    />
                                  ) : (
                                    <Textarea
                                      placeholder={t('createEvent.describeYourEvent', 'Describe your event')}
                                      {...formField}
                                      className='rounded-xl border-border text-foreground placeholder-muted-foreground min-h-[120px]'
                                    />
                                  )}
                                </FormControl>
                                <FormMessage className='text-red-500' />
                              </FormItem>
                            )}
                          />
                        </motion.div>
                      ))}
                    </div>
                    {/* Dates Section */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.7 }}
                      className='grid md:grid-cols-3 gap-6'
                    >
                      {['startDate', 'endDate'].map((dateField, index) => {
                        const isStart = dateField === 'startDate';
                        const open = isStart ? openStartDate : openEndDate;
                        const setOpen = isStart
                          ? setOpenStartDate
                          : setOpenEndDate;

                        return (
                          <FormField
                            key={index}
                            control={form.control}
                            name={dateField as 'startDate' | 'endDate'}
                            render={({ field }) => (
                              <FormItem className='flex flex-col'>
                                <FormLabel className='text-foreground'>
                                  {isStart ? t('createEvent.startDate', 'Start Date') : t('createEvent.endDate', 'End Date')}
                                </FormLabel>
                                <Popover
                                  open={open}
                                  onOpenChange={setOpen}
                                >
                                  <PopoverTrigger asChild>
                                    <FormControl>
                                      <motion.div whileHover={{ scale: 1.01 }}>
                                        <div
                                          tabIndex={0}
                                          className={cn(
                                            'ps-3 text-start font-normal bg-card border border-border hover:bg-muted/60 rounded-md py-2 px-4 cursor-pointer flex items-center gap-2 text-foreground',
                                            !field.value && 'text-muted-foreground',
                                          )}
                                          onClick={() => setOpen(true)}
                                        >
                                          {field.value ? (
                                            format(field.value, 'PPP', { locale: dateFnsLocale })
                                          ) : (
                                            <span>{t('common.pickDate', 'Pick a date')}</span>
                                          )}
                                          <CalendarIcon className='ms-auto h-4 w-4 text-slate-400' />
                                        </div>
                                      </motion.div>
                                    </FormControl>
                                  </PopoverTrigger>
                                  <PopoverContent className='w-auto p-0 bg-card border border-border'>
                                    <Calendar
                                      mode='single'
                                      selected={field.value}
                                      onSelect={(val) => {
                                        field.onChange(val);
                                        setOpen(false);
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
                                <FormMessage className='text-red-500' />
                              </FormItem>
                            )}
                          />
                        );
                      })}
                      <motion.div>
                        <FormField
                          control={form.control}
                          name='time'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className='text-foreground'>
                                {t('common.time', 'Time')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type='time'
                                  {...field}
                                  onChange={(e) => {
                                    // الحصول على القيمة بشكل صحيح
                                    const timeValue = e.target.value;
                                    field.onChange(timeValue);
                                  }}
                                  className='rounded-xl border-border text-foreground placeholder-muted-foreground'
                                />
                              </FormControl>
                              <FormMessage className='text-red-500' />
                            </FormItem>
                          )}
                        />
                      </motion.div>
                    </motion.div>
                    {/* Location & Capacity */}
                    <div className='grid md:grid-cols-3 gap-6'>
                      {['location', 'capacity'].map((fieldName, index) => (
                        <FormField
                          key={index}
                          control={form.control}
                          name={fieldName as 'location' | 'capacity'}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className='text-foreground'>
                                {fieldName === 'location'
                                  ? t('common.location', 'Location')
                                  : t('common.capacity', 'Capacity')}
                              </FormLabel>
                              <FormControl>
                                <div className='relative'>
                                  <Input
                                    type={
                                      fieldName === 'capacity'
                                        ? 'number'
                                        : 'text'
                                    }
                                    placeholder={
                                      fieldName === 'location'
                                        ? t('createEvent.enterEventLocation', 'Enter event location')
                                        : t('createEvent.enterMaxAttendees', 'Enter max attendees')
                                    }
                                    value={field.value ?? ''}
                                    onChange={(e) => {
                                      if (fieldName === 'capacity') {
                                        // تحويل القيمة لرقم لحقل capacity فقط
                                        const value = e.target.value;
                                        field.onChange(
                                          value === '' ? '' : Number(value),
                                        );
                                      } else {
                                        // ترك القيمة كما هي للحقول الأخرى
                                        field.onChange(e.target.value);
                                      }
                                    }}
                                    className='rounded-xl border-border text-foreground placeholder-muted-foreground ps-10'
                                  />
                                  {fieldName === 'location' ? (
                                    <MapPin className='absolute start-3 top-3 h-4 w-4 text-slate-400' />
                                  ) : (
                                    <Users className='absolute start-3 top-3 h-4 w-4 text-slate-400' />
                                  )}
                                </div>
                              </FormControl>
                              <FormMessage className='text-red-500' />
                            </FormItem>
                          )}
                        />
                      ))}
                      <FormField
                        control={form.control}
                        name='date'
                        render={({ field }) => (
                          <FormItem className='flex flex-col'>
                            <FormLabel className='text-foreground'>
                              {t('createEvent.eventDate', 'Event Date')}
                            </FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant='outline'
                                    className={cn(
                                      'ps-3 text-start font-normal bg-card border border-border hover:bg-muted/60 rounded-md py-2 px-4 text-foreground',
                                      !field.value && 'text-muted-foreground',
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value, 'PPP', { locale: dateFnsLocale })
                                    ) : (
                                      <span>{t('common.pickDate', 'Pick a date')}</span>
                                    )}
                                    <CalendarIcon className='ms-auto h-4 w-4 text-slate-400' />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className='w-auto p-0 bg-card border border-border'>
                                <Calendar
                                  mode='single'
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  initialFocus
                                  className='bg-card'
                                  classNames={{
                                    day_selected:
                                      'bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white',
                                  }}
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage className='text-red-500' />
                          </FormItem>
                        )}
                      />
                    </div>
                    {/* Hall & Time */}
                    <div className='grid md:grid-cols-3 gap-6'>
                      {/* category*/}
                      <motion.div>
                        <FormField
                          control={form.control}
                          name='category'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className='text-foreground font-medium'>
                                {t('createEvent.categoryType', 'Category Type')}
                              </FormLabel>

                              <Select
                                onValueChange={(value) =>
                                  form.setValue('category', value)
                                }
                              >
                                <SelectTrigger className=''>
                                  <SelectValue placeholder={t('createEvent.selectCategory', 'Select Category')} />
                                </SelectTrigger>
                                <SelectContent>
                                  {categories?.map(
                                    (categorie: HostCategory) => (
                                      <SelectItem
                                        {...field}
                                        key={categorie._id}
                                        value={categorie._id || ''}
                                      >
                                        {categorie.name}
                                      </SelectItem>
                                    ),
                                  )}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </motion.div>
                      {/* hall*/}
                      <motion.div>
                        <FormField
                          control={form.control}
                          name='hall'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className='text-foreground font-medium'>
                                {t('createEvent.hallType', 'Hall Type')}
                              </FormLabel>

                              <Select
                                onValueChange={(value) =>
                                  form.setValue('hall', value)
                                }
                              >
                                <SelectTrigger className=''>
                                  <SelectValue placeholder={t('createEvent.selectHall', 'Select Hall')} />
                                </SelectTrigger>
                                <SelectContent>
                                  {halls?.map((hall: HallType) => (
                                    <SelectItem
                                      {...field}
                                      key={hall._id}
                                      value={hall._id || ''}
                                    >
                                      {hall.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage className='text-red-500' />
                            </FormItem>
                          )}
                        />
                      </motion.div>
                      {/* Price */}
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.9 }}
                      >
                        <FormField
                          control={form.control}
                          name='price'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className='text-foreground'>
                                {t('createEvent.ticketPriceOptional', 'Ticket Price (Optional)')}
                              </FormLabel>
                              <FormControl>
                                <div className='relative'>
                                  <Input
                                    type='number'
                                    placeholder={t('createEvent.enterTicketPrice', 'Enter ticket price')}
                                    {...field}
                                    onChange={(e) =>
                                      field.onChange(parseInt(e.target.value))
                                    }
                                    className='rounded-xl border-border text-foreground placeholder-muted-foreground ps-10'
                                  />
                                  <Tag className='absolute start-3 top-3 h-4 w-4 text-slate-400' />
                                </div>
                              </FormControl>
                              <FormMessage className='text-red-500' />
                            </FormItem>
                          )}
                        />
                      </motion.div>
                    </div>
                    {/* Event Image */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.4 }}
                    >
                      <FormField
                        control={form.control}
                        name='image'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className='text-foreground'>
                              {t('common.eventImage', 'Event Image')}
                            </FormLabel>
                            <FormControl>
                              <ImageUploadComponent
                                value={field.value}
                                onChange={field.onChange}
                                className='w-full'
                              />
                            </FormControl>
                            <FormMessage className='text-red-500' />
                          </FormItem>
                        )}
                      />
                    </motion.div>

                    {/* Submit Button */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1 }}
                      className='pt-4'
                    >
                      <Button
                        type='submit'
                        disabled={isSubmitting || loading}
                        className='w-full py-3 bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium rounded-xl shadow-lg transition-all flex items-center justify-center gap-2'
                      >
                        {isSubmitting || loading ? (
                          <>
                            <span className='h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin' />
                            <span>{t('createEvent.creating', 'Creating...')}</span>
                          </>
                        ) : (
                          <span>{t('createEvent.createEvent', 'Create Event')}</span>
                        )}
                      </Button>
                    </motion.div>
                  </form>
                </Form>
              </div>
            </motion.div>

            <motion.div className='lg:col-span-1 bg-card/70 backdrop-blur-xl rounded-2xl border border-border shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-6'>
              <h2 className='text-sm font-semibold uppercase tracking-wide text-primary mb-3'>
                {t('common.livePreview', 'Live Preview')}
              </h2>
              <div className='rounded-xl bg-card border border-border p-4'>
                <p className='text-xs text-muted-foreground'>{t('common.title', 'Title')}</p>
                <p className='text-base font-semibold text-foreground'>
                  {form.watch('title') || t('common.eventTitle', 'Event Title')}
                </p>
                <div className='mt-3 grid grid-cols-2 gap-3 text-sm'>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.date', 'Date')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('date')
                        ? format(form.watch('date'), 'PPP', { locale: dateFnsLocale })
                        : '-'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.time', 'Time')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('time') || '-'}
                    </p>
                  </div>
                </div>
                <div className='mt-3 grid grid-cols-2 gap-3 text-sm'>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.location', 'Location')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('location') || '-'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.capacity', 'Capacity')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('capacity') || '-'}
                    </p>
                  </div>
                </div>
                <div className='mt-3 grid grid-cols-2 gap-3 text-sm'>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.category', 'Category')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('category') || '-'}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>{t('common.hall', 'Hall')}</p>
                    <p className='font-medium text-foreground'>
                      {form.watch('hall') || '-'}
                    </p>
                  </div>
                </div>
                <div className='mt-3'>
                  <p className='text-xs text-muted-foreground'>{t('common.price', 'Price')}</p>
                  <p className='font-medium text-foreground'>
                    {form.watch('price') ?? 0}
                  </p>
                </div>
                <div className='mt-3'>
                  <p className='text-xs text-muted-foreground'>{t('common.description', 'Description')}</p>
                  <p className='text-foreground text-sm leading-relaxed line-clamp-5'>
                    {form.watch('description') || '—'}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default CreateEventPage;
