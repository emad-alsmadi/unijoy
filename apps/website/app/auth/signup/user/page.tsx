'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, Lock, Mail, User } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/context/I18nContext';
import { useSignup } from '@/features/auth/hooks';
import { strongPasswordSchema } from '@/lib/validation/passwordSchema';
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
  AuthHeading,
  FormAlert,
  IconInput,
  PasswordInput,
  SubmitButton,
} from '@/components/auth/AuthUI';
import { AccountTypeSwitch } from '@/components/auth/AccountTypeSwitch';

const studentSchema = z.object({
  name: z.string().trim().min(3, 'Name must contain at least 3 characters').max(50),
  email: z.string().email('Invalid email address'),
  password: strongPasswordSchema,
});

const UserRegisterForm = () => {
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const register = useSignup();

  const form = useForm<z.infer<typeof studentSchema>>({
    resolver: zodResolver(studentSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = (values: z.infer<typeof studentSchema>) => {
    setError(null);
    register.mutate(
      { ...values, role: 'user' },
      {
        onSuccess: (data) => {
          toast({
            title: t('signup.successTitle', '🎉 Registration Successful!'),
            description: data?.message,
          });
          // The account must be confirmed from the emailed link before signing in.
          router.push(`/auth/verify-email?sent=1&email=${encodeURIComponent(values.email)}`);
        },
        onError: (err) => {
          const msg = err?.message || t('events.unexpectedError', 'An unexpected error occurred.');
          setError(msg);
          toast({
            title: t('signup.failedTitle', 'Registration Failed'),
            description: msg,
            variant: 'destructive',
          });
        },
      },
    );
  };

  return (
    <>
      <AccountTypeSwitch current='user' />
      <AuthHeading
        icon={GraduationCap}
        title={t('signup.userTitle', 'Student Registration')}
        subtitle={t('signup.joinCommunity', 'Join our academic community')}
      />

      <FormAlert message={error} />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5' noValidate>
          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('signup.name', 'Name')}</FormLabel>
                <FormControl>
                  <IconInput
                    icon={User}
                    autoComplete='name'
                    autoFocus
                    placeholder={t('signup.enterName', 'Enter your Name')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('signup.universityEmail', 'University Email')}</FormLabel>
                <FormControl>
                  <IconInput
                    icon={Mail}
                    type='email'
                    inputMode='email'
                    autoComplete='email'
                    placeholder={t('signup.universityEmailPlaceholder', 'student@university.edu')}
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
                    placeholder='••••••••'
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

          <SubmitButton
            loading={register.isPending}
            loadingText={t('signup.processing', 'Processing...')}
          >
            {t('signup.createAccount', 'Create Account')}
          </SubmitButton>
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

export default UserRegisterForm;
