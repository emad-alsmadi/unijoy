'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Building2, Check, Lock, Mail } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { HostCategory } from '@/types';
import { fetchCategories } from '@/lib/api/hostCategories';
import { post } from '@/lib/api/base';
import { strongPasswordSchema } from '@/lib/validation/passwordSchema';
import { cn } from '@/lib/utils';
import {
  Form,
  FormControl,
  FormDescription,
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
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AuthHeading,
  FormAlert,
  IconInput,
  PasswordInput,
  SubmitButton,
  authInputCls,
} from '@/components/auth/AuthUI';
import { AccountTypeSwitch } from '@/components/auth/AccountTypeSwitch';

const hostSchema = z.object({
  name: z.string().trim().min(3, 'Name must contain at least 3 characters').max(50),
  email: z.string().email('Invalid email address'),
  password: strongPasswordSchema,
  hostCategory: z.string().min(1, 'Please select a host category'),
  profileInfo: z
    .string()
    .trim()
    .min(6, 'Profile info must contain at least 6 characters')
    .max(500, 'Profile info must be at most 500 characters'),
});
type HostValues = z.infer<typeof hostSchema>;

const STEP_FIELDS: (keyof HostValues)[][] = [
  ['hostCategory', 'name', 'profileInfo'],
  ['email', 'password'],
];

const HostRegisterForm = () => {
  const { toast } = useToast();
  const router = useRouter();
  const { setUserId } = useAuth();
  const { t } = useI18n();

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categories, setCategories] = useState<HostCategory[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<HostValues>({
    resolver: zodResolver(hostSchema),
    defaultValues: { name: '', email: '', password: '', hostCategory: '', profileInfo: '' },
  });

  useEffect(() => {
    fetchCategories(setLoadingCategories).then((data) => setCategories(data.categories || []));
  }, []);

  const steps = [
    { title: t('ui.auth.stepOrganisation', 'Organisation') },
    { title: t('ui.auth.stepAccount', 'Account') },
  ];

  const next = async () => {
    const ok = await form.trigger(STEP_FIELDS[0]);
    if (ok) setStep(1);
  };

  const onSubmit = async (values: HostValues) => {
    setError(null);
    try {
      const data = await post<{ message?: string; userId: string }>(`/auth/signup`, {
        ...values,
        role: 'host',
      });
      if (data) {
        toast({
          title: t('signup.successTitle', '🎉 Registration Successful!'),
          description: data.message,
        });
        setUserId(data.userId);
        // Hosts confirm their email first; an admin then reviews the request.
        router.push(`/auth/verify-email?sent=1&email=${encodeURIComponent(values.email)}`);
      }
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        t('events.unexpectedError', 'An unexpected error occurred.');
      setError(msg);
      toast({ title: t('signup.failedTitle', 'Registration Failed'), description: msg, variant: 'destructive' });
    }
  };

  // If the server rejects a step-1 field, jump back so the message is visible.
  const onInvalid = (errors: Partial<Record<keyof HostValues, unknown>>) => {
    if (STEP_FIELDS[0].some((f) => errors[f])) setStep(0);
  };

  const profileLen = form.watch('profileInfo')?.length ?? 0;

  return (
    <>
      <AccountTypeSwitch current='host' />
      <AuthHeading
        icon={Building2}
        title={t('hostSignup.title', 'Host Registration')}
        subtitle={t('hostSignup.subtitle', 'For universities, companies, and certified institutions')}
      />

      {/* Stepper */}
      <ol className='mb-8 flex items-center gap-3' aria-label={t('ui.auth.progress', 'Progress')}>
        {steps.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s.title} className='flex flex-1 items-center gap-3'>
              <span
                aria-current={current ? 'step' : undefined}
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                  done && 'bg-primary text-primary-foreground',
                  current && 'bg-primary/10 text-primary ring-2 ring-primary',
                  !done && !current && 'bg-muted text-muted-foreground',
                )}
              >
                {done ? <Check className='size-4' /> : i + 1}
              </span>
              <span className={cn('text-sm font-medium', current ? 'text-foreground' : 'text-muted-foreground')}>
                {s.title}
              </span>
              {i < steps.length - 1 && (
                <span className='h-px flex-1 bg-border'>
                  <span
                    className='block h-px bg-primary transition-all duration-500'
                    style={{ width: step > i ? '100%' : '0%' }}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <FormAlert message={error} />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className='space-y-5' noValidate>
          <AnimatePresence mode='wait' initial={false}>
            {step === 0 ? (
              <motion.div
                key='step-0'
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2 }}
                className='space-y-5'
              >
                <div className='grid gap-5 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='hostCategory'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('hostSignup.hostCategories', 'Host Categories')}</FormLabel>
                        {loadingCategories ? (
                          <Skeleton className='h-11 w-full rounded-xl' />
                        ) : (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className={cn(authInputCls, 'w-full data-[size=default]:h-11')}>
                                <SelectValue placeholder={t('hostSignup.selectCategory', 'Select category')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categories.map((c) => (
                                <SelectItem key={c._id} value={String(c._id)}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='name'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('hostSignup.companyName', 'Company Name')}</FormLabel>
                        <FormControl>
                          <IconInput
                            icon={Building2}
                            autoComplete='organization'
                            placeholder={t('hostSignup.facultyPlaceholder', 'Engineering Faculty')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name='profileInfo'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('hostSignup.profileInfo', 'Profile Info')}</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={4}
                          maxLength={500}
                          placeholder={t('ui.auth.profileInfoPlaceholder', 'Tell students who you are and what kind of events you organise.')}
                          className='min-h-28 resize-none rounded-xl bg-background px-3.5 py-3 text-[15px] shadow-xs'
                          {...field}
                        />
                      </FormControl>
                      <div className='flex items-start justify-between gap-3'>
                        <FormMessage />
                        <FormDescription className='ms-auto text-xs tabular-nums'>
                          {profileLen}/500
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
                <Button type='button' onClick={next} className='h-11 w-full rounded-xl text-[15px] font-semibold'>
                  {t('common.continue', 'Continue')}
                  <ArrowRight className='rtl:rotate-180' />
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key='step-1'
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2 }}
                className='space-y-5'
              >
                <FormField
                  control={form.control}
                  name='email'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('auth.email', 'Email')}</FormLabel>
                      <FormControl>
                        <IconInput
                          icon={Mail}
                          type='email'
                          inputMode='email'
                          autoComplete='email'
                          autoFocus
                          placeholder={t('hostSignup.enterYourEmail', 'Enter your email')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='password'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('auth.password', 'Password')}</FormLabel>
                      <FormControl>
                        <PasswordInput
                          icon={Lock}
                          autoComplete='new-password'
                          placeholder={t('hostSignup.enterYourPassword', 'Enter your password')}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className='text-xs'>
                        {t('newPassword.rules', 'At least 8 characters, including an uppercase letter, a number and a special character.')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className='flex gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setStep(0)}
                    className='h-11 rounded-xl px-4'
                  >
                    <ArrowLeft className='rtl:rotate-180' />
                    {t('common.back', 'Back')}
                  </Button>
                  <SubmitButton loading={form.formState.isSubmitting} className='flex-1'>
                    {t('hostSignup.completeRegistration', 'Complete Registration')}
                  </SubmitButton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </Form>

      <p className='mt-6 text-center text-sm text-muted-foreground'>
        {t('signup.alreadyHaveAccount', 'Already have an account?')}{' '}
        <Link href='/auth/login' className='font-semibold text-primary underline-offset-4 hover:underline'>
          {t('signup.signInHere', 'Sign in here')}
        </Link>
      </p>
    </>
  );
};

export default HostRegisterForm;
