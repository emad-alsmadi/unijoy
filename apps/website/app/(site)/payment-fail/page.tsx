'use client';

import { useI18n } from '@/context/I18nContext';const FailPage = () => {
  const { t } = useI18n();
  return (
    <div className='text-center p-10'>
      <h1 className='text-2xl font-bold text-red-600 dark:text-red-400'>{t('payment.paymentFailed', 'Payment Failed')}</h1>
      <p className='mt-4'>{t('payment.thereWasAProblemProcessing', 'There was a problem processing your payment.')}</p>
    </div>
  );
};

export default FailPage;
