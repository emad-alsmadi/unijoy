'use client';

import RouteError from '@/components/errors/RouteError';
import { useOptionalI18n } from '@/context/I18nContext';

/** Catches errors in host pages; the dashboard sidebar and header stay usable. */
export default function HostError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const i18n = useOptionalI18n();
  return (
    <RouteError
      error={error}
      reset={reset}
      name='host'
      variant='page'
      className='min-h-[70vh]'
      homeHref='/host/dashboard'
      homeLabel={i18n?.t('errorBoundary.backToDashboard', 'Back to dashboard')}
    />
  );
}
