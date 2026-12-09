'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, LogIn, Mail } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { apiLogin } from '@/lib/api/api';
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
  const { token, login } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: z.infer<typeof loginFormSchema>) => {
    setError(null);
    try {
      await apiLogin(values, {
        token,
        login: (role: string, tk: string, userId: string) =>
          login(role as 'user' | 'host' | 'admin', tk, userId),
        toast,
        push: router.push,
      });
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message ||
        t('events.unexpectedError', 'An unexpected error occurred.');
      setError(message);
      toast({
        title: t('events.errorTitle', 'Error'),
        description: message,
        variant: 'destructive',
      });
    }
  };

  const submitting = form.formState.isSubmitting;

  return (
    <>
      <AuthHeading
        icon={LogIn}
        title={t('auth.welcomeBack', 'Welcome back')}
        subtitle={t('auth.signInToContinue', 'Sign in to continue exploring events')}
      />

      <FormAlert message={error} />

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
