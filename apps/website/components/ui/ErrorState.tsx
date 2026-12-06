'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/I18nContext';

type Props = {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  homeHref?: string;
};

function getStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const errObj = err as Record<string, unknown>;
  const status = errObj.status ?? errObj.statusCode;
  return typeof status === 'number' ? status : undefined;
}

function getMessage(err: unknown): string | undefined {
  if (!err) return undefined;
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && 'message' in err && typeof (err as Record<string, unknown>).message === 'string') return String((err as Record<string, unknown>).message);
  return undefined;
}

export default function ErrorState({
  error,
  title = 'Something went wrong',
  onRetry,
  homeHref = '/',
}: Props) {
  const { t } = useI18n();
  const status = getStatus(error);
  const message = getMessage(error);

  let subtitle = message || 'Please try again.';

  if (status === 0) subtitle = 'Network error. Please check your connection and try again.';
  if (status === 401) subtitle = 'Your session is not valid. Please log in again.';
  if (status === 403) subtitle = 'You do not have permission to access this page.';
  if (status === 404) subtitle = 'The requested resource was not found.';
  if (typeof status === 'number' && status >= 500)
    subtitle = 'Server error. Please try again in a moment.';

  return (
    <div className='w-full rounded-2xl border border-border bg-card p-6 shadow-sm'>
      <div className='flex items-start justify-between gap-4'>
        <div>
          <h2 className='text-lg font-semibold text-foreground'>{title}</h2>
          <p className='mt-1 text-sm text-muted-foreground'>{subtitle}</p>
        </div>
        {typeof status === 'number' && status > 0 ? (
          <div className='text-xs font-medium text-muted-foreground'>HTTP {status}</div>
        ) : null}
      </div>
      <div className='mt-5 flex flex-wrap gap-3'>
        {onRetry ? <Button onClick={onRetry}>{t('common.retry', 'Retry')}</Button> : null}
        <Button variant='outline' asChild>
          <Link href={homeHref}>{t('common.back', 'Back')}</Link>
        </Button>
        {status === 401 ? (
          <Button asChild>
            <Link href='/auth/login'>{t('common.login', 'Login')}</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
