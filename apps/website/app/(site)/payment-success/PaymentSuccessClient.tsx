'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AlertTriangle, BadgeCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useConfirmPayment } from '@/features/registrations/hooks';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { StatusScreen } from '@/components/shared/StatusScreen';

type Phase = 'confirming' | 'success' | 'error';

export default function PaymentSuccessClient() {
  const { t } = useI18n();
  const { token } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [phase, setPhase] = useState<Phase>('confirming');
  const [message, setMessage] = useState<string | null>(null);

  const sessionId = searchParams.get('session_id');
  const eventId = searchParams.get('eventId');

  // Refreshes "my events" and the registered badges once the booking is confirmed.
  const confirmPayment = useConfirmPayment();
  // Confirm once: Strict Mode and changing toast/router identities re-run the effect.
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    const fail = (msg: string) => {
      setPhase('error');
      setMessage(msg);
      toast({ title: t('payment.paymentSucceeded', 'Payment succeeded'), description: msg, variant: 'destructive' });
    };

    if (!eventId || !sessionId) {
      fail(t('payment.missingPaymentSessionOrEvent', 'Missing payment session or event ID.'));
      return;
    }

    // The server verifies this Stripe session directly with Stripe.
    confirmPayment.mutate(
      { eventId, sessionId },
      {
        onSuccess: (data) => {
          const msg =
            data?.message ||
            t('payment.yourPaymentWasSuccessfulAnd', '✅ Your payment was successful, and you have been registered for the event!');
          setPhase('success');
          setMessage(msg);
          toast({ title: t('payment.paymentSuccessfully', 'Payment successfully'), description: msg });
          setTimeout(() => router.push('/'), 1500);
        },
        onError: (error) =>
          fail(
            error?.message ||
              t('payment.paymentSucceededButRegistrationFailed', 'Payment succeeded, but registration failed. Please contact support.'),
          ),
      },
    );
  }, [sessionId, eventId, token, toast, router, t, confirmPayment]);

  if (phase === 'success') {
    return (
      <StatusScreen
        icon={BadgeCheck}
        tone='success'
        title={t('payment.paymentSuccessful', 'Payment Successful')}
        description={message}
        actions={
          <Button asChild className='h-11 rounded-full px-6'>
            <Link href='/user/events'>{t('ui.myEvents', 'My events')}</Link>
          </Button>
        }
      />
    );
  }

  if (phase === 'error') {
    return (
      <StatusScreen
        icon={AlertTriangle}
        tone='warning'
        title={t('ui.status.paymentNeedsAttention', 'We could not confirm your booking')}
        description={message}
        actions={
          <>
            <Button asChild className='h-11 rounded-full px-6'>
              <Link href='/contact'>{t('links.contact', 'Contact')}</Link>
            </Button>
            <Button asChild variant='outline' className='h-11 rounded-full px-6'>
              <Link href='/user/events'>{t('ui.myEvents', 'My events')}</Link>
            </Button>
          </>
        }
      />
    );
  }

  return (
    <StatusScreen
      icon={Loader2}
      busy
      title={t('ui.status.confirmingPayment', 'Confirming your booking…')}
      description={t('ui.status.confirmingPaymentDesc', 'Your payment went through. We are registering you for the event — this takes a few seconds.')}
    />
  );
}
