'use client';

import Link from 'next/link';
import { Hourglass } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { StatusScreen } from '@/components/shared/StatusScreen';

/** Shown to a host right after sign-up, until an admin approves the account. */
export default function HostPendingPage() {
  const { t } = useI18n();
  const steps = [
    t('ui.status.pendingStep1', 'Your request has been received'),
    t('ui.status.pendingStep2', 'An administrator reviews your organisation'),
    t('ui.status.pendingStep3', 'You can sign in and publish events once approved'),
  ];
  return (
    <StatusScreen
      icon={Hourglass}
      tone='warning'
      title={t('ui.status.pendingTitle', 'Your account is under review')}
      description={t('pending.pleaseWaitUntilYourAccount', 'Please wait until your account is approved.')}
      actions={
        <Button asChild variant='outline' className='h-11 rounded-full px-6'>
          <Link href='/'>{t('common.backToHome', 'Back to home')}</Link>
        </Button>
      }
    >
      <ol className='mx-auto mt-10 max-w-sm space-y-3 text-start'>
        {steps.map((s, i) => (
          <li key={s} className='flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm shadow-xs'>
            <span
              className={
                i === 0
                  ? 'flex size-7 shrink-0 items-center justify-center rounded-full bg-success text-xs font-semibold text-success-foreground'
                  : 'flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground'
              }
            >
              {i + 1}
            </span>
            <span className={i === 0 ? 'text-foreground' : 'text-muted-foreground'}>{s}</span>
          </li>
        ))}
      </ol>
    </StatusScreen>
  );
}
