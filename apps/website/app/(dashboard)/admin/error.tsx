'use client';

import RouteError from '@/components/errors/RouteError';
import { useOptionalI18n } from '@/context/I18nContext';

/** Catches errors in admin pages; the dashboard sidebar and header stay usable. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const i18n = useOptionalI18n();
  return (
    <RouteError
      error={error}
      reset={reset}
      name='admin'
      variant='page'
      className='min-h-[70vh] p-6'
      homeHref='/admin/dashboard'
      homeLabel={i18n?.t('errorBoundary.backToDashboard', 'Back to dashboard')}
    />
  );
}
