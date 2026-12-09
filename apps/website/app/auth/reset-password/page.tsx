'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Mail, MailCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AuthHeading, IconInput, SubmitButton } from '@/components/auth/AuthUI';

export default function ResetPasswordPage() {
  const { toast } = useToast();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (response.ok) {
        toast({
          title: t('resetPassword.successTitle', 'Success'),
          description: data.message || t('resetPassword.thankYou', 'Thank you for Login'),
        });
        setSentTo(email);
      } else {
        throw Error(data?.message);
      }
    } catch (error: unknown) {
      toast({
        title: t('resetPassword.failedTitle', 'Failed'),
        description:
          (error as { message?: string })?.message ||
          t('events.unexpectedError', 'An unexpected error occurred.'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
        <AuthHeading
          icon={MailCheck}
          tone='success'
          title={t('ui.auth.checkInbox', 'Check your inbox')}
          subtitle={t('ui.auth.resetSentTo', 'If an account exists for {email}, a reset link is on its way.', { email: sentTo })}
        />
        <div className='grid gap-2'>
          <Button asChild className='h-11 rounded-xl'>
            <Link href='/auth/login'>{t('ui.auth.backToLogin', 'Back to sign in')}</Link>
          </Button>
          <Button
            variant='ghost'
            className='h-11 rounded-xl'
            onClick={() => handleReset()}
            disabled={loading}
          >
            {t('ui.auth.resend', 'Resend the email')}
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <AuthHeading
        icon={KeyRound}
        title={t('resetPassword.title', 'Reset your password')}
        subtitle={t('resetPassword.subtitle', "We'll send a reset link to your email")}
      />
      <form onSubmit={handleReset} className='space-y-5' noValidate>
        <div className='grid gap-2'>
          <Label htmlFor='reset-email'>{t('auth.email', 'Email')}</Label>
          <IconInput
            id='reset-email'
            icon={Mail}
            type='email'
            inputMode='email'
            autoComplete='email'
            autoFocus
            placeholder={t('resetPassword.enterEmail', 'Enter your email')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <SubmitButton
          loading={loading}
          disabled={!email}
          loadingText={t('resetPassword.sending', 'Sending...')}
        >
          {t('resetPassword.sendEmail', 'Send Reset Email')}
        </SubmitButton>
      </form>
      <Link
        href='/auth/login'
        className='mt-6 inline-flex w-full items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground'
      >
        <ArrowLeft className='size-4 rtl:rotate-180' />
        {t('ui.auth.backToLogin', 'Back to sign in')}
      </Link>
    </>
  );
}
