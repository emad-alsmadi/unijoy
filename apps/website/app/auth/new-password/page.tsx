'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Link2Off, Lock, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { post } from '@/lib/api/base';
import { messageKey, useI18n } from '@/context/I18nContext';
import { strongPasswordSchema } from '@/lib/validation/passwordSchema';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthHeading, PasswordInput, SubmitButton } from '@/components/auth/AuthUI';

function NewPasswordForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useI18n();
  // The reset token comes from the emailed link: /auth/new-password?token=...
  const resetToken = useSearchParams().get('token') || '';

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) {
      return toast({
        title: t('newPassword.invalidLink', 'Invalid Link'),
        description: t('newPassword.noToken', 'No token provided.'),
        variant: 'destructive',
      });
    }

    const parsed = strongPasswordSchema.safeParse(password);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid password';
      setError(t(`validation.${messageKey(msg)}`, msg));
      return;
    }
    setError('');

    setLoading(true);
    try {
      const data = await post<{ message?: string }>('/auth/new-password', {
        password,
        token: resetToken,
      });
      toast({ title: t('resetPassword.successTitle', 'Success'), description: data?.message });
      router.push('/auth/login');
    } catch (err: unknown) {
      toast({
        title: t('events.errorTitle', 'Error'),
        description: (err as { message?: string })?.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!resetToken) {
    return (
      <>
        <AuthHeading
          icon={Link2Off}
          tone='neutral'
          title={t('newPassword.invalidLink', 'Invalid Link')}
          subtitle={t('newPassword.noToken', 'No token provided.')}
        />
        <Button asChild className='h-11 w-full rounded-xl'>
          <Link href='/auth/reset-password'>{t('ui.auth.requestNewLink', 'Request a new link')}</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        icon={ShieldCheck}
        title={t('ui.auth.newPasswordTitle', 'Set a new password')}
        subtitle={t('newPassword.subtitle', 'Choose a strong password to secure your account')}
      />
      <form onSubmit={handleSubmit} className='space-y-5' noValidate>
        <div className='grid gap-2'>
          <Label htmlFor='new-password'>{t('auth.password', 'Password')}</Label>
          <PasswordInput
            id='new-password'
            icon={Lock}
            autoComplete='new-password'
            autoFocus
            placeholder={t('newPassword.enterPassword', 'Enter new password')}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby='new-password-rules'
          />
          {error && <p className='text-sm text-destructive'>{error}</p>}
          <p id='new-password-rules' className='text-xs text-muted-foreground'>
            {t(
              'newPassword.rules',
              'At least 8 characters, including an uppercase letter, a number and a special character.',
            )}
          </p>
        </div>
        <SubmitButton
          loading={loading}
          disabled={password.length < 8}
          loadingText={t('newPassword.submitting', 'Submitting...')}
        >
          {t('newPassword.setNewPassword', 'Set New Password')}
        </SubmitButton>
      </form>
    </>
  );
}

// useSearchParams() requires a Suspense boundary in the App Router.
export default function NewPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className='space-y-4'>
          <Skeleton className='size-12 rounded-2xl' />
          <Skeleton className='h-8 w-2/3' />
          <Skeleton className='h-4 w-full' />
          <Skeleton className='mt-6 h-11 w-full rounded-xl' />
          <Skeleton className='h-11 w-full rounded-xl' />
        </div>
      }
    >
      <NewPasswordForm />
    </Suspense>
  );
}
