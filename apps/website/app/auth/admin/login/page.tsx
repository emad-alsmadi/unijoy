'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/context/I18nContext';
import { useAuth } from '@/context/AuthContext';
import { post } from '@/lib/api/base';
import type { LoginResponse } from '@/lib/api/auth';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AuthHeading,
  FormAlert,
  IconInput,
  PasswordInput,
  SubmitButton,
} from '@/components/auth/AuthUI';

const formSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const LoginAdmin = () => {
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useI18n();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setError(null);
    try {
      const data = await post<LoginResponse>('/auth/login', values);

      // This page is for admins only: do not start a session for other roles.
      if (data.role !== 'admin') {
        const msg = t('adminLogin.notAdmin', 'This account is not an administrator account.');
        setError(msg);
        toast({ variant: 'destructive', title: t('adminLogin.failedTitle', 'Failed!'), description: msg });
        return;
      }

      login('admin', data.token, data.userId);
      toast({
        title: t('adminLogin.successTitle', 'Login Successful'),
        description: t('adminLogin.successDesc', 'You have been logged in successfully'),
        duration: 3000,
      });
      router.push('/admin/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        t('adminLogin.invalidCreds', 'Invalid email or password');
      setError(msg);
      toast({
        title: t('adminLogin.loginFailedTitle', 'Login Failed'),
        description: msg,
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <AuthHeading
        icon={ShieldCheck}
        tone='neutral'
        title={t('adminLogin.welcome', 'Welcome, Admin')}
        subtitle={t('adminLogin.signInToManage', 'Sign in to manage the platform')}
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
                    autoComplete='username'
                    autoFocus
                    placeholder={t('adminLogin.emailPlaceholder', 'admin@email.com')}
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
                    {t('adminLogin.forgotPassword', 'Forgot password?')}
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
          <SubmitButton
            loading={form.formState.isSubmitting}
            loadingText={t('auth.signingIn', 'Signing in...')}
          >
            {t('auth.signIn', 'Sign In')}
          </SubmitButton>
        </form>
      </Form>

      <p className='mt-6 text-center text-xs text-muted-foreground sm:text-start'>
        {t('ui.auth.adminNotice', 'Only administrator accounts can sign in here. Activity is logged.')}
      </p>
    </>
  );
};

export default LoginAdmin;
