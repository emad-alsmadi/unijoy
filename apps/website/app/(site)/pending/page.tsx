'use client';

import { useI18n } from '@/context/I18nContext';// app/host/pending/page.tsx

export default function HostPendingPage() {
  const { t } = useI18n();
  return (
    <div className='min-h-screen flex items-center justify-center bg-muted'>
      <div className='bg-card p-6 rounded-lg shadow-lg text-center'>
        <h1 className='text-2xl font-semibold mb-2 text-foreground'>
          {t('pending.thankYouForLoggingIn', 'Thank you for logging in')}
        </h1>
        <p className='text-muted-foreground'>
          {t('pending.pleaseWaitUntilYourAccount', 'Please wait until your account is approved.')}
        </p>
      </div>
    </div>
  );
}
