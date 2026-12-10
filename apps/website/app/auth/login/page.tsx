'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, LogIn, Mail } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/context/I18nContext';
import { useLogin, useResendVerification } from '@/features/auth/hooks';
import { HOME_BY_ROLE } from '@/features/auth/types';
import { ApiError } from '@/lib/errors';
import { loginFormSchema } from '@/lib/validation/loginSchema';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AuthDivider,
  AuthHeading,
  FormAlert,
  IconInput,
  PasswordInput,
  SubmitButton,
} from '@/components/auth/AuthUI';
import { Button } from '@/components/ui/button';

const Login = () => {
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  // Starts the session on success (and clears the cache of any previous account).
  const signIn = useLogin();
  const resendLink = useResendVerification();
  const resending = resendLink.isPending;

  const resend = () => {
    if (!unverifiedEmail) return;
    resendLink.mutate(unverifiedEmail, {
      onSuccess: (res) => setResendStatus(res.message),
      onError: (err) =>
        setResendStatus(err?.message || t('events.unexpectedError', 'An unexpected error occurred.')),
    });
  };

  const form = useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: z.infer<typeof loginFormSchema>) => {
    setError(null);
    setUnverifiedEmail(null);
    signIn.mutate(values, {
      onSuccess: (data) => {
        toast({
          title: 'Login Successful',
          description: data.message || ' Thank you for Login',
          className: 'bg-green-600 text-white border-0',
        });
        setTimeout(() => router.push(HOME_BY_ROLE[data.role] ?? '/'), 500);
      },
      onError: (err) => {
        // Correct password, but the email address is not confirmed yet.
        if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
          setUnverifiedEmail(values.email);
          setResendStatus(null);
          return;
        }
        const message = err?.message || t('events.unexpectedError', 'An unexpected error occurred.');
        setError(message);
        toast({
          title: t('events.errorTitle', 'Error'),
          description: message,
          variant: 'destructive',
        });
      },
    });
  };

  const submitting = signIn.isPending;

  return (
    <>
      <AuthHeading
        icon={LogIn}
        title={t('auth.welcomeBack', 'Welcome back')}
        subtitle={t('auth.signInToContinue', 'Sign in to continue exploring events')}
      />

      <FormAlert message={error} />

      {unverifiedEmail && (
        <div
          role='alert'
          className='mb-5 rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
        >
          <p className='font-semibold'>{t('verifyEmail.loginBlockedTitle', 'Confirm your email first')}</p>
          <p className='mt-1'>
            {t(
              'verifyEmail.loginBlockedDesc',
              'We sent a confirmation link to {email}. Open it, then sign in again.',
              { email: unverifiedEmail },
            )}
          </p>
          {resendStatus ? (
            <p role='status' className='mt-2'>
              {resendStatus}
            </p>
          ) : (
            <Button type='button' variant='outline' size='sm' className='mt-3' disabled={resending} onClick={resend}>
              {resending ? t('verifyEmail.sending', 'Sending…') : t('verifyEmail.resend', 'Send a new link')}
            </Button>
          )}
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5' noValidate>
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
                    placeholder={t('auth.emailPlaceholder', 'your@email.com')}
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
                <div className='flex items-center justify-between gap-2'>
                  <FormLabel>{t('auth.password', 'Password')}</FormLabel>
                  <Link
                    href='/auth/reset-password'
                    className='text-sm font-medium text-primary underline-offset-4 hover:underline'
                  >
                    {t('auth.forgotPassword', 'Forgot your password?')}
                  </Link>
                </div>
                <FormControl>
                  <PasswordInput
                    icon={Lock}
                    autoComplete='current-password'
                    placeholder='••••••••'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <SubmitButton loading={submitting} loadingText={t('auth.signingIn', 'Signing in...')}>
            {t('auth.signIn', 'Sign In')}
          </SubmitButton>
        </form>
      </Form>

      <AuthDivider>{t('auth.noAccount', "Don't have an account?")}</AuthDivider>

      <div className='grid gap-2 sm:grid-cols-2'>
        <Button asChild variant='outline' className='h-11 rounded-xl'>
          <Link href='/auth/signup/user'>{t('ui.auth.asStudent', 'Join as a student')}</Link>
        </Button>
        <Button asChild variant='outline' className='h-11 rounded-xl'>
          <Link href='/auth/signup/host'>{t('ui.auth.asHost', 'Join as a host')}</Link>
        </Button>
      </div>
    </>
  );
};

export default Login;
