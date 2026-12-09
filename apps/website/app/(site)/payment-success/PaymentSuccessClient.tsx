'use client';

import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { API_BASE_URL } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';

export default function PaymentSuccessClient() {
  const { t } = useI18n();
  const { token } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const sessionId = searchParams.get('session_id');
  const eventId = searchParams.get('eventId');

  useEffect(() => {
    const confirmPayment = async () => {
      if (!eventId || !sessionId) {
        toast({
          title: t('payment.paymentSucceeded', 'Payment succeeded'),
          description: t('payment.missingPaymentSessionOrEvent', 'Missing payment session or event ID.'),
          className: 'bg-red-600 text-white border-0',
        });
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/users/me/events/${eventId}/confirm`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            // The server verifies this Stripe session directly with Stripe.
            body: JSON.stringify({ sessionId }),
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || 'Failed to confirm registration');
        }

        toast({
          title: t('payment.paymentSuccessfully', 'Payment successfully'),
          description:
            data.message ||
            t('payment.yourPaymentWasSuccessfulAnd', '✅ Your payment was successful, and you have been registered for the event!'),
          className: 'bg-green-500 text-white',
        });

        setTimeout(() => {
          router.push('/');
        }, 1500);
      } catch (error: any) {
        toast({
          title: t('payment.paymentSucceeded', 'Payment succeeded'),
          description:
            error?.message ||
            t('payment.paymentSucceededButRegistrationFailed', 'Payment succeeded, but registration failed. Please contact support.'),
          className: 'bg-red-600 text-white border-0',
        });
      }
    };

    if (token) {
      confirmPayment();
    }
  }, [sessionId, eventId, token, toast, router]);

  return (
    <div className='min-h-screen flex items-center justify-center flex-col text-center p-4'>
      <h1 className='text-3xl font-bold mb-4 text-green-600 dark:text-green-400'>{t('payment.paymentSuccessful', 'Payment Successful')}</h1>
    </div>
  );
}
