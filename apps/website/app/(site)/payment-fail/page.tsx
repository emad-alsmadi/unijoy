'use client';

import Link from 'next/link';
import { CreditCard } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { StatusScreen } from '@/components/shared/StatusScreen';

const FailPage = () => {
  const { t } = useI18n();
  return (
    <StatusScreen
      icon={CreditCard}
      tone='destructive'
      title={t('payment.paymentFailed', 'Payment Failed')}
      description={
        <>
          {t('payment.thereWasAProblemProcessing', 'There was a problem processing your payment.')}{' '}
          {t('ui.status.notCharged', 'You have not been registered for the event.')}
        </>
      }
      actions={
        <>
          <Button asChild className='h-11 rounded-full px-6'>
            <Link href='/events'>{t('ui.status.backToEvents', 'Back to events')}</Link>
          </Button>
          <Button asChild variant='outline' className='h-11 rounded-full px-6'>
            <Link href='/contact'>{t('links.contact', 'Contact')}</Link>
          </Button>
        </>
      }
    />
  );
};

export default FailPage;
