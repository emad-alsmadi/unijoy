'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2, MailCheck, MailWarning, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthHeading, FormAlert, IconInput, SubmitButton } from '@/components/auth/AuthUI';
import { useI18n } from '@/context/I18nContext';
import { useResendVerification, useVerifyEmail } from '@/features/auth/hooks';

type State = 'verifying' | 'verified' | 'failed' | 'sent';

/**
 * /auth/verify-email
 *  ?token=...           -> link from the email: confirm the address
 *  ?sent=1&email=...    -> right after sign-up: "check your inbox" (+ resend)
 */
function VerifyEmail() {
  const params = useSearchParams();
  const { t } = useI18n();
  const token = params.get('token') || '';
  const [state, setState] = useState<State>(token ? 'verifying' : 'sent');
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState(params.get('email') || '');
  const [resent, setResent] = useState<string | null>(null);
  const started = useRef(false);
  const confirmEmail = useVerifyEmail();
  const resendLink = useResendVerification();
  const resending = resendLink.isPending;

  useEffect(() => {
    // Links work once: never send the token twice (React dev mode runs effects twice).
    if (!token || started.current) return;
    started.current = true;
    confirmEmail.mutate(token, {
      onSuccess: () => setState('verified'),
      onError: (err) => {
        setError(err?.message || t('verifyEmail.invalidLink', 'This verification link is invalid or has expired.'));
        setState('failed');
      },
    });
  }, [token, t, confirmEmail]);

  const resend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    resendLink.mutate(email.trim(), {
      onSuccess: (res) => setResent(res.message),
      onError: (err) => setError(err?.message || t('events.unexpectedError', 'An unexpected error occurred.')),
    });
  };

  if (state === 'verifying') {
    return (
      <div className='flex flex-col items-center gap-3 py-8 text-center' aria-busy='true'>
        <Loader2 className='h-8 w-8 animate-spin text-primary' aria-hidden />
        <p className='text-muted-foreground'>{t('verifyEmail.verifying', 'Confirming your email address…')}</p>
      </div>
    );
  }

  if (state === 'verified') {
    return (
      <>
        <AuthHeading
          icon={MailCheck}
          tone='success'
          title={t('verifyEmail.verifiedTitle', 'Email confirmed')}
          subtitle={t('verifyEmail.verifiedSubtitle', 'Your email address is confirmed. You can sign in now.')}
        />
        <Button asChild className='w-full'>
          <Link href='/auth/login'>{t('verifyEmail.goToLogin', 'Go to sign in')}</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      {state === 'sent' ? (
        <AuthHeading
          icon={Mail}
          title={t('verifyEmail.checkInboxTitle', 'Check your inbox')}
          subtitle={t(
            'verifyEmail.checkInboxSubtitle',
            'We sent you a link to confirm your email address. It is valid for 24 hours. Check your spam folder too.',
          )}
        />
      ) : (
        <AuthHeading
          icon={MailWarning}
          tone='neutral'
          title={t('verifyEmail.failedTitle', 'Link not valid')}
          subtitle={t('verifyEmail.failedSubtitle', 'Request a new verification link below.')}
        />
      )}

      <FormAlert message={error} />

      {resent ? (
        <p role='status' className='rounded-lg bg-primary/10 p-3 text-center text-sm text-foreground'>
          {resent}
        </p>
      ) : (
        <form onSubmit={resend} className='space-y-4' noValidate>
          <label htmlFor='verify-email' className='sr-only'>
            {t('auth.email', 'Email')}
          </label>
          <IconInput
            id='verify-email'
            icon={Mail}
            type='email'
            autoComplete='email'
            dir='ltr'
            placeholder={t('auth.emailPlaceholder', 'your@email.com')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <SubmitButton
            loading={resending}
            loadingText={t('verifyEmail.sending', 'Sending…')}
            disabled={!email.trim()}
          >
            {t('verifyEmail.resend', 'Send a new link')}
          </SubmitButton>
        </form>
      )}

      <p className='mt-6 text-center text-sm text-muted-foreground'>
        <Link href='/auth/login' className='font-medium text-primary hover:underline'>
          {t('verifyEmail.backToLogin', 'Back to sign in')}
        </Link>
      </p>
    </>
  );
}

// useSearchParams() requires a Suspense boundary in the App Router.
export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
