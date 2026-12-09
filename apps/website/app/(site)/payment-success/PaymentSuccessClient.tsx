'use client';

import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useConfirmPayment } from '@/features/registrations/hooks';
import { useI18n } from '@/context/I18nContext';

export default function PaymentSuccessClient() {
  const { t } = useI18n();
  const { token } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const sessionId = searchParams.get('session_id');
  const eventId = searchParams.get('eventId');

  // Refreshes "my events" and the registered badges once the booking is confirmed.
  const confirmPayment = useConfirmPayment();
  // Confirm once: Strict Mode and changing toast/router identities re-run the effect.
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    const fail = (msg: string) =>
      toast({
        title: t('payment.paymentSucceeded', 'Payment succeeded'),
        description: msg,
        className: 'bg-red-600 text-white border-0',
      });

    if (!eventId || !sessionId) {
      fail(t('payment.missingPaymentSessionOrEvent', 'Missing payment session or event ID.'));
      return;
    }

    // The server verifies this Stripe session directly with Stripe.
    confirmPayment.mutate(
      { eventId, sessionId },
      {
        onSuccess: (data) => {
          toast({
            title: t('payment.paymentSuccessfully', 'Payment successfully'),
            description:
              data?.message ||
              t('payment.yourPaymentWasSuccessfulAnd', '✅ Your payment was successful, and you have been registered for the event!'),
            className: 'bg-green-500 text-white',
          });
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

  return (
    <div className='min-h-screen flex items-center justify-center flex-col text-center p-4'>
      <h1 className='text-3xl font-bold mb-4 text-green-600 dark:text-green-400'>{t('payment.paymentSuccessful', 'Payment Successful')}</h1>
    </div>
  );
}
